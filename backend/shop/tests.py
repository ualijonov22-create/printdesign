import json

from django.test import TestCase, override_settings

from . import telegram
from .models import Blob, Order, Review, TelegramChat, User

PNG = 'data:image/png;base64,iVBORw0KGgo='


@override_settings(DEBUG=True, DEMO=True, TELEGRAM_BOT_TOKEN='')
class ApiTests(TestCase):
    def make(self, phone, role, **extra):
        return User.objects.create_user(username=phone, phone=phone, email=f'{phone[1:]}@t.uz',
                                        password='secret123x', name=role, role=role, **extra)

    def setUp(self):
        self.user = self.make('+998900000001', 'user')
        self.other = self.make('+998900000002', 'user')
        self.shop = self.make('+998900000003', 'print')
        self.boss = self.make('+998900000004', 'admin')

    def post(self, action, **body):
        return self.client.post(f'/api/{action}', json.dumps(body), content_type='application/json')

    def order(self, **change):
        item = {'pid': 'tshirt', 'color': 'white', 'size': 'M', 'qty': 10, 'price': 1,
                'sides': {'front': [{'type': 'i-text', 'text': 'Salom'}]}, 'previews': {'front': PNG}, **change}
        return self.post('orders/create', items=[item], delivery='courier', address='Chilonzor 1', pay='Click')

    def paid(self):
        """Buyurtma berib, to'lovini tasdiqlatadi."""
        self.client.force_login(self.user)
        code = self.order().json()['id']
        self.post('orders/pay', id=code, receipt=PNG)
        self.client.force_login(self.boss)
        self.assertEqual(self.post('orders/payment', id=code, ok=True).status_code, 200)
        return code

    def test_order_waits_until_admin_confirms_payment(self):
        self.client.force_login(self.user)
        code = self.order().json()['id']
        self.assertEqual(Order.objects.get().status, 'await')
        self.assertIsNone(Order.objects.get().printer)
        self.assertEqual(self.post('orders/payment', id=code, ok=True).status_code, 403)
        self.assertEqual(self.post('orders/pay', id=code).status_code, 400)
        self.assertEqual(self.post('orders/pay', id=code, receipt=PNG).status_code, 200)
        self.client.force_login(self.shop)
        self.assertEqual(self.client.get('/api/state').json()['orders'], [])
        self.client.force_login(self.boss)
        self.post('orders/payment', id=code, ok=False, note='Summa kam')
        self.assertEqual((Order.objects.get().status, Order.objects.get().receipt), ('await', ''))
        self.post('orders/payment', id=code, ok=True)
        self.assertEqual((Order.objects.get().status, Order.objects.get().printer), ('sent', self.shop))
        self.client.force_login(self.shop)
        self.assertNotIn('receipt', self.client.get('/api/state').json()['orders'][0])

    def test_customer_fixes_problem_design(self):
        code = self.paid()
        self.client.force_login(self.shop)
        self.post('orders/status', id=code, status='problem', note='Matn mayda')
        self.client.force_login(self.user)
        self.assertEqual(self.post('orders/status', id=code, status='sent').status_code, 409)
        new = {'front': [{'type': 'i-text', 'text': 'Katta'}]}
        self.assertEqual(self.post('orders/fix', id=code, item=0, sides={**new, 'back': new['front']},
                                   previews={}).json()['error'], 'new_zone')
        self.assertEqual(self.post('orders/fix', id=code, item=0, sides=new, previews={'front': PNG}).status_code, 200)
        order = Order.objects.get()
        self.assertEqual((order.status, order.items[0]['sides']['front'][0]['text']), ('sent', 'Katta'))

    def test_quantity_per_size_shares_bulk_discount(self):
        self.client.force_login(self.user)
        self.assertEqual(self.order(sizes={'S': 4, 'M': 6, 'L': 0}, qty=1).status_code, 200)
        order = Order.objects.get()
        self.assertEqual((order.items[0]['qty'], order.items[0]['size'], order.total), (10, 'S×4, M×6', 885600))
        self.assertEqual(self.order(sizes={'XXXXL': 3}).status_code, 400)

    def test_images_are_stored_apart_from_state(self):
        self.client.force_login(self.user)
        self.order()
        url = Order.objects.get().items[0]['previews']['front']
        self.assertTrue(url.startswith('/media/'))
        response = self.client.get(url)
        self.assertEqual((response.status_code, response['Content-Type']), (200, 'image/png'))
        self.assertEqual(Blob.objects.count(), 1)
        self.assertEqual(self.order(previews={'front': url}).status_code, 200)
        self.assertEqual(self.order(previews={'front': '/media/' + '0' * 40}).status_code, 400)

    def test_deleting_account_keeps_order_history(self):
        code = self.paid()
        self.client.force_login(self.user)
        self.assertEqual(self.post('profile/delete').json()['error'], 'has_active_orders')
        Order.objects.update(status='done')
        self.assertEqual(self.post('profile/delete').status_code, 200)
        self.user.refresh_from_db()
        self.assertEqual((self.user.is_active, self.user.email, Order.objects.get().code), (False, '', code))

    def test_brand_staff_work_within_permissions(self):
        brand = self.make('+998900000009', 'brand')
        self.client.force_login(brand)
        body = dict(name='Dizayner', phone='+998900000010', perms=['design'], **{'pass': 'Parol12345'})
        self.assertEqual(self.post('team/add', **body).status_code, 200)
        worker = User.objects.get(phone='+998900000010')
        self.client.force_login(worker)
        design = dict(pid='tshirt', color='white', size='M', name='A', sides={'front': []}, previews={})
        self.assertEqual(self.post('designs/save', **design).status_code, 200)
        self.assertEqual(brand.designs.count(), 1)
        self.assertEqual(self.order().status_code, 403)
        self.assertEqual(self.post('team/add', **body).status_code, 403)
        state = self.client.get('/api/state').json()
        self.assertEqual(state['session'], str(brand.id))
        self.client.force_login(brand)
        self.post('team/update', id=worker.id, perms=['order'])
        self.client.force_login(User.objects.get(pk=worker.pk))
        self.assertEqual(self.order().status_code, 200)
        self.assertEqual(Order.objects.get().owner, brand)

    def test_complaint_and_review_photo(self):
        code = self.paid()
        Order.objects.update(status='done')
        self.client.force_login(self.user)
        self.assertEqual(self.post('complaints/create', order=code, text="Rang o'chdi").status_code, 200)
        self.assertEqual(self.post('complaints/create', order=code, text='Yana').status_code, 409)
        self.assertEqual(self.post('reviews/create', order=code, stars=4, photo=PNG).status_code, 200)
        self.assertTrue(Review.objects.get().photo.startswith('/media/'))
        self.client.force_login(self.boss)
        ident = self.client.get('/api/state').json()['complaints'][0]['id']
        self.assertEqual(self.post('complaints/resolve', id=ident, answer='Qayta chop etamiz').status_code, 200)

    def test_admin_content_is_checked(self):
        self.client.force_login(self.boss)
        good = {'stickers': [{'id': 's1', 'name': 'Logo', 'cat': 'text', 'src': PNG}], 'templates': [], 'fonts': []}
        self.assertEqual(self.post('admin/setting', key='content', value=good).status_code, 200)
        bad = {**good, 'fonts': [{'name': 'x', 'src': 'data:font/woff2;base64,PHNjcmlwdD4='}]}
        self.assertEqual(self.post('admin/setting', key='content', value=bad).json()['error'], 'bad_font')

    def test_printer_is_chosen_by_method_and_region(self):
        other = self.make('+998900000005', 'print', profile={'methods': 'DTF', 'region': 'Buxoro'})
        self.shop.profile = {'methods': 'Kashta'}
        self.shop.save()
        self.paid()
        self.assertEqual(Order.objects.get().printer, other)

    @override_settings(DEBUG=False, TELEGRAM_BOT_TOKEN='1:test', TELEGRAM_BOT_USERNAME='demo_bot')
    def test_code_goes_through_telegram(self):
        phone = '+998907776655'
        self.assertEqual(self.post('auth/code', phone=phone, purpose='register').json()['need_telegram'], 'demo_bot')
        sent = []
        original, telegram.send = telegram.send, lambda chat, text, **extra: sent.append((chat, text))
        try:
            chat = {'id': 77, 'type': 'private'}
            telegram.handle_update({'message': {'chat': chat, 'from': {'id': 77}, 'contact': {
                'user_id': 88, 'phone_number': phone}}})
            self.assertFalse(TelegramChat.objects.exists())
            telegram.handle_update({'message': {'chat': chat, 'from': {'id': 77}, 'contact': {
                'user_id': 77, 'phone_number': phone[1:]}}})
            answer = self.post('auth/code', phone=phone, purpose='register').json()
        finally:
            telegram.send = original
        self.assertEqual(answer['via'], 'telegram')
        self.assertNotIn('demo_code', answer)
        self.assertIn('tasdiqlash kodi', sent[-1][1])
        self.assertEqual(self.client.post('/tg/webhook', '{}', content_type='application/json').status_code, 403)

    @override_settings(DEMO=False)
    def test_demo_login_is_off_on_server(self):
        self.assertEqual(self.post('auth/demo', role='admin').status_code, 403)

    def test_register_needs_sms_code(self):
        phone = '+998901234567'
        code = self.post('auth/code', phone=phone, purpose='register').json()['demo_code']
        body = dict(phone=phone, role='user', name='Ali', email='ali@t.uz', **{'pass': 'Parol12345'})
        self.assertEqual(self.post('auth/register', code='000000', **body).json()['error'], 'bad_code')
        self.assertFalse(User.objects.filter(phone=phone).exists())
        self.assertIsNotNone(self.post('auth/register', code=code, **body).json()['state']['session'])

    def test_admin_role_cannot_be_self_registered(self):
        response = self.post('auth/register', phone='+998901234568', role='admin', name='x', email='x@t.uz',
                             code='1', **{'pass': 'Parol12345'})
        self.assertEqual(response.status_code, 400)

    def test_login_locks_after_five_failures(self):
        for _ in range(5):
            result = self.post('auth/login', login=self.user.phone, **{'pass': 'wrong'}).json()
        self.assertEqual(result['error'], 'locked')
        self.assertEqual(self.post('auth/login', login=self.user.phone, **{'pass': 'secret123x'}).json()['error'], 'locked')

    def test_server_computes_price(self):
        self.client.force_login(self.user)
        self.assertEqual(self.order().status_code, 200)
        # (65000 + 10000 + 30*40*15) * 10 * 0.92 + 30000
        self.assertEqual(Order.objects.get().total, 885600)

    def test_bad_design_data_is_rejected(self):
        self.client.force_login(self.user)
        self.assertEqual(self.order(previews={'front': 'x" onerror="alert(1)'}).status_code, 400)
        self.assertEqual(self.order(sides={'front': [{'type': 'image', 'src': 'https://evil.test/a.png'}]}).status_code, 400)
        self.assertEqual(self.order(qty=-5).status_code, 400)

    def test_orders_are_private_and_status_follows_roles(self):
        code = self.paid()
        self.client.force_login(self.user)
        self.assertEqual(self.post('orders/status', id=code, status='making').status_code, 409)
        self.client.force_login(self.other)
        self.assertEqual(self.client.get('/api/state').json()['orders'], [])
        self.assertEqual(self.post('orders/status', id=code, status='cancel').status_code, 404)
        self.assertEqual(self.post('chat/send', order=code, text='hi').status_code, 404)
        self.client.force_login(self.shop)
        for status in ('making', 'qc'):
            self.assertEqual(self.post('orders/status', id=code, status=status).status_code, 200)
        self.assertEqual(self.post('orders/status', id=code, status='shipped').status_code, 400)
        self.post('orders/status', id=code, status='shipped', note='UZ123')
        self.post('orders/status', id=code, status='done')
        self.client.force_login(self.user)
        self.assertEqual(self.post('reviews/create', order=code, stars=5, text="Zo'r").status_code, 200)
        self.assertEqual(self.post('reviews/create', order=code, stars=5).status_code, 409)
        self.assertEqual(Review.objects.count(), 1)

    def test_admin_actions_are_admin_only(self):
        self.client.force_login(self.user)
        self.assertEqual(self.post('admin/user', id=self.other.id, role='admin').status_code, 403)
        self.client.force_login(self.boss)
        self.assertEqual(self.post('admin/user', id=self.other.id, blocked=True).status_code, 200)
        self.other.refresh_from_db()
        self.assertFalse(self.other.is_active)

    def test_state_hides_private_fields(self):
        self.client.force_login(self.user)
        state = self.client.get('/api/state').json()
        others = [u for u in state['users'] if u['id'] != str(self.user.id)]
        self.assertTrue(all('phone' not in u and 'email' not in u for u in others))
        self.assertEqual(state['log'], [])

    def test_csrf_is_enforced(self):
        from django.test import Client
        client = Client(enforce_csrf_checks=True)
        response = client.post('/api/auth/logout', '{}', content_type='application/json')
        self.assertEqual(response.status_code, 403)
