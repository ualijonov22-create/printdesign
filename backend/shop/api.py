"""API: GET /api/state va POST /api/<amal>. Har amal yangi holatni qaytaradi."""
import json
import logging
import base64
import secrets
import time
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import authenticate, login, logout, update_session_auth_hash
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.db.models import Avg, Count, Q
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt, ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST

from . import blobs, catalog, reminders, telegram, validators as v
from .models import (Collection, Complaint, Design, Log, LoginLock, Message, Notification, Order, Review,
                     Setting, SmsCode, TelegramChat, User)
from .state import build, revision, visible_orders

logger = logging.getLogger(__name__)
ACTIONS = {}
CUSTOMERS = ('user', 'brand')
FINISHED = ('done', 'cancel', 'return')


def api(name, roles=None, public=False, perm=None, owner_only=False):
    """perm: brend xodimiga kerakli ruxsat. owner_only: xodimga umuman mumkin emas."""
    def register(function):
        ACTIONS[name] = (function, roles, public, perm, owner_only)
        return function
    return register


@require_GET
@ensure_csrf_cookie
def state(request):
    reminders.maybe_run(notify)
    return JsonResponse(build(request))


@require_GET
def version(request):
    reminders.maybe_run(notify)
    return JsonResponse({'v': revision()})


@csrf_exempt
@require_POST
def telegram_webhook(request):
    given = request.headers.get('X-Telegram-Bot-Api-Secret-Token', '')
    if not (telegram.enabled() and secrets.compare_digest(given.encode(), telegram.webhook_secret().encode())):
        return JsonResponse({'error': 'forbidden'}, status=403)
    try:
        with transaction.atomic():
            telegram.handle_update(json.loads(request.body))
    except (ValueError, KeyError, TypeError, AttributeError):
        logger.warning('bad telegram update', exc_info=True)
    return JsonResponse({})


@require_POST
def action(request, action):
    if action not in ACTIONS:
        return JsonResponse({'error': 'not_found'}, status=404)
    function, roles, public, perm, owner_only = ACTIONS[action]
    user = request.user
    try:
        if not public:
            v.require(user.is_authenticated, 'login_required', 401)
            v.require(not roles or user.role in roles, 'forbidden', 403)
            if user.employer:
                v.require(user.employer.is_active and not owner_only and (not perm or perm in user.perms),
                          'forbidden', 403)
        data = json.loads(request.body or '{}')
        v.require(isinstance(data, dict))
        with transaction.atomic():
            extra = function(request, data) or {}
            if 'error' not in extra:
                Setting.objects.update_or_create(pk='rev', defaults={'value': str(time.time_ns())})
    except v.Invalid as error:
        return JsonResponse({'error': str(error)}, status=error.status)
    except (ValueError, KeyError, TypeError, AttributeError, User.DoesNotExist, Review.DoesNotExist):
        logger.warning('bad request for %s', action, exc_info=True)
        return JsonResponse({'error': 'bad_request'}, status=400)
    return JsonResponse({'state': build(request), **extra})


# ---------- yordamchilar ----------
def log(user, message):
    Log.objects.create(who=user.name, text=message[:200])


def notify(user, message):
    if user and user.is_active:
        Notification.objects.create(user=user, text=message[:200])
        telegram.notify(user, message[:200])


def notify_admins(message):
    for person in User.objects.filter(role='admin'):
        notify(person, message)


def find_order(user, code):
    try:
        number = int(str(code).removeprefix('PD-')) - 1000
    except ValueError:
        raise v.Invalid('not_found', 404)
    order = visible_orders(user).select_for_update().filter(pk=number).first()
    v.require(order, 'not_found', 404)
    return order


def set_status(order, status, actor):
    order.status = status
    order.history = [*order.history, {'s': status, 'at': int(timezone.now().timestamp() * 1000)}]
    order.save()
    log(actor, f'{order.code} → {order.get_status_display()}')
    message = f'{order.code}: {order.get_status_display()}'
    notify(order.owner, message)
    if order.printer and order.printer != actor:
        notify(order.printer, message)


def pick_printer(items, region='', exclude=None):
    """Chop usuli mos, reytingi past bo'lmagan, shu hududdagi va eng kam yuklangan bosmaxona."""
    products = catalog.products()
    needed = {products[i['pid']]['method'].lower() for i in items if i['pid'] in products}
    active = Count('jobs', filter=Q(jobs__status__in=['sent', 'making', 'qc']))
    printers = list(User.objects.filter(role='print', approved=True, is_active=True)
                    .exclude(pk=exclude).annotate(load=active))
    ratings = {r['printer']: r for r in Review.objects.filter(demo=False).values('printer')
               .annotate(avg=Avg('stars'), n=Count('id'))}

    def score(printer):
        methods = str(printer.profile.get('methods', '')).lower()
        rating = ratings.get(printer.pk)
        return (bool(methods) and not all(m in methods for m in needed),
                bool(rating and rating['n'] >= 3 and rating['avg'] < 3.5),
                printer.profile.get('region', '') != region,
                printer.load, printer.pk)
    return min(printers, key=score, default=None)


def check_password(password, user=None):
    v.require(isinstance(password, str) and any(c.isalpha() for c in password)
              and any(c.isdigit() for c in password), 'weak_password')
    try:
        validate_password(password, user)
    except ValidationError:
        raise v.Invalid('weak_password')


def check_code(phone, code):
    row = SmsCode.objects.filter(pk=phone).first()
    v.require(row and row.expires > timezone.now() and row.attempts < 5, 'code_expired')
    if not secrets.compare_digest(row.code, str(code)):
        # tranzaksiya bekor bo'lsa ham urinish sanalishi uchun xato qaytarilmaydi
        row.attempts += 1
        row.save()
        return False
    row.delete()
    return True


# ---------- kirish va ro'yxatdan o'tish ----------
@api('auth/code', public=True)
def send_code(request, data):
    phone, purpose = v.text(data, 'phone'), v.text(data, 'purpose')
    v.require(v.PHONE.match(phone), 'bad_phone')
    exists = User.objects.filter(phone=phone).exists()
    v.require(not (purpose == 'register' and exists), 'phone_taken')
    v.require(not (purpose == 'reset' and not exists), 'phone_unknown')
    chat = telegram.chat_for(phone) if telegram.enabled() else None
    if not chat and not settings.DEBUG:
        v.require(telegram.enabled(), 'no_sms', 503)
        return {'need_telegram': settings.TELEGRAM_BOT_USERNAME}
    old = SmsCode.objects.filter(pk=phone).first()
    v.require(not old or old.expires - timedelta(seconds=90) < timezone.now(), 'too_often', 429)
    code = f'{secrets.randbelow(900000) + 100000}'
    SmsCode.objects.update_or_create(pk=phone, defaults={
        'code': code, 'attempts': 0, 'expires': timezone.now() + timedelta(minutes=2)})
    if chat:
        telegram.send(chat.chat_id, f'PrintDesign tasdiqlash kodi: {code}. Uni hech kimga bermang.')
        return {'via': 'telegram'}
    print(f'[KOD] {phone}: {code}')
    return {'demo_code': code}


@api('auth/register', public=True)
def register_user(request, data):
    phone, role = v.text(data, 'phone'), v.text(data, 'role')
    v.require(role in ('user', 'brand', 'print') and v.PHONE.match(phone), 'bad_request')
    email = v.text(data, 'email', 80, True).lower()
    v.require('@' in email and not User.objects.filter(email__iexact=email).exists(), 'email_taken')
    check_password(data.get('pass'))
    name = v.text(data, 'company' if role == 'print' else 'name', 80, True)
    if not check_code(phone, data.get('code', '')):
        return {'error': 'bad_code'}
    keys = ('brand', 'about', 'social', 'stir', 'address', 'methods', 'capacity')
    try:
        user = User.objects.create_user(
            username=phone, phone=phone, email=email, password=data['pass'], name=name, role=role,
            approved=role != 'print', profile={k: v.text(data, k, 200) for k in keys if data.get(k)})
    except IntegrityError:
        raise v.Invalid('phone_taken')
    login(request, user)
    if role == 'print':
        notify_admins(f'Yangi bosmaxona arizasi: {name}')


@api('auth/reset', public=True)
def reset_password(request, data):
    phone = v.text(data, 'phone')
    check_password(data.get('pass'))
    if not check_code(phone, data.get('code', '')):
        return {'error': 'bad_code'}
    user = User.objects.get(phone=phone)
    user.set_password(data['pass'])
    user.save()


@api('auth/login', public=True)
def log_in(request, data):
    name = v.text(data, 'login', 80, True).lower()
    user = User.objects.filter(Q(phone=name) | Q(email__iexact=name)).first()
    key = user.phone if user else name
    lock, _ = LoginLock.objects.get_or_create(pk=key)
    if lock.until and lock.until > timezone.now():
        return {'error': 'locked'}
    if user and not (user.is_active and user.account.is_active):
        return {'error': 'blocked'}
    found = user and authenticate(request, username=user.username, password=str(data.get('pass', '')))
    if not found:
        lock.fails += 1
        if lock.fails >= 5:
            lock.fails, lock.until = 0, timezone.now() + timedelta(minutes=15)
        lock.save()
        return {'error': 'locked' if lock.until and lock.until > timezone.now() else 'wrong', 'left': 5 - lock.fails}
    lock.delete()
    login(request, found)


DEMO = {'user': '+998901112233', 'brand': '+998902223344', 'print': '+998903334455', 'admin': '+998904445566'}


@api('auth/demo', public=True)
def demo_login(request, data):
    """Bir bosishli demo kirish. Faqat DEMO rejimida ishlaydi."""
    v.require(settings.DEMO, 'forbidden', 403)
    user = User.objects.filter(phone=DEMO.get(data.get('role')), is_active=True).first()
    v.require(user, 'no_demo', 404)
    login(request, user)


@api('auth/logout', public=True)
def log_out(request, data):
    logout(request)


# ---------- profil ----------
PROFILE_KEYS = ('city', 'bio', 'brand', 'about', 'social', 'stir', 'address', 'methods', 'capacity', 'hours', 'pickup',
                'region')


@api('profile/update')
def profile_update(request, data):
    user = request.user
    if 'name' in data:
        user.name = v.text(data, 'name', 80, True)
    if 'email' in data:
        email = v.text(data, 'email', 80, True).lower()
        v.require(not User.objects.filter(email__iexact=email).exclude(pk=user.pk).exists(), 'email_taken')
        user.email = email
    if 'avatar' in data:
        user.avatar = v.image(data['avatar'], 200_000)
    user.profile = {**user.profile, **{k: v.text(data, k, 300) for k in PROFILE_KEYS if k in data}}
    user.save()


@api('profile/password')
def profile_password(request, data):
    user = request.user
    v.require(user.check_password(str(data.get('old', ''))), 'wrong_password')
    check_password(data.get('pass'), user)
    user.set_password(data['pass'])
    user.save()
    update_session_auth_hash(request, user)


@api('profile/list')
def profile_list(request, data):
    """favs, liked, addresses, channels, events ro'yxatlari."""
    key, value = data.get('key'), data.get('value')
    v.require(key in ('favs', 'liked', 'addresses', 'channels', 'events'))
    v.require(isinstance(value, list) and len(value) <= 100)
    v.require(all(isinstance(x, str) and len(x) <= 200 for x in value))
    person = request.user.account if key == 'addresses' else request.user
    person.profile = {**person.profile, key: value}
    person.save()


def retire(user):
    """Hisobni o'chiradi: shaxsiy ma'lumot tozalanadi, buyurtma tarixi saqlanib qoladi."""
    TelegramChat.objects.filter(pk=user.phone).delete()
    Notification.objects.filter(user=user).delete()
    user.designs.all().delete()
    user.collections.all().delete()
    Review.objects.filter(order__owner=user).update(who="O'chirilgan foydalanuvchi")
    user.username = user.phone = f'x{user.pk}'
    user.name, user.email, user.avatar, user.profile = "O'chirilgan foydalanuvchi", '', '', {}
    user.is_active, user.approved = False, False
    user.set_unusable_password()
    user.save()


@api('profile/delete', roles=(*CUSTOMERS, 'print'), owner_only=True)
def profile_delete(request, data):
    user = request.user
    busy = Order.objects.filter(Q(owner=user) | Q(printer=user)).exclude(status__in=[*FINISHED, 'await'])
    v.require(not busy.exists(), 'has_active_orders', 409)
    user.orders.filter(status='await').update(status='cancel')
    logout(request)
    for person in user.staff.all():
        retire(person)
    retire(user)


# ---------- brend xodimlari ----------
def clean_perms(value):
    v.require(isinstance(value, list) and set(value) <= {'design', 'order'})
    return value


@api('team/add', roles=('brand',), owner_only=True)
def team_add(request, data):
    phone = v.text(data, 'phone')
    v.require(v.PHONE.match(phone), 'bad_phone')
    v.require(not User.objects.filter(phone=phone).exists(), 'phone_taken')
    v.require(request.user.staff.filter(is_active=True).count() < 20, 'too_many')
    check_password(data.get('pass'))
    User.objects.create_user(username=phone, phone=phone, password=data['pass'], name=v.text(data, 'name', 80, True),
                             role='brand', employer=request.user, perms=clean_perms(data.get('perms')),
                             profile={'job': v.text(data, 'job', 60)})


def staff_member(request, data):
    person = request.user.staff.filter(pk=int(data.get('id')), is_active=True).first()
    v.require(person, 'not_found', 404)
    return person


@api('team/update', roles=('brand',), owner_only=True)
def team_update(request, data):
    person = staff_member(request, data)
    person.perms = clean_perms(data.get('perms'))
    person.save()


@api('team/remove', roles=('brand',), owner_only=True)
def team_remove(request, data):
    person = staff_member(request, data)
    TelegramChat.objects.filter(pk=person.phone).delete()
    person.username = person.phone = f'x{person.pk}'
    person.is_active = False
    person.set_unusable_password()
    person.save()


# ---------- dizayn va buyurtma ----------
def clean_design(data, product):
    zones = product['zones']
    v.require(data.get('color') in catalog.COLORS and data.get('size') in product['sizes'], 'bad_variant')
    return {'color': data['color'], 'size': data['size'],
            'sides': v.sides(data.get('sides'), zones), 'previews': v.previews(data.get('previews'), zones)}


@api('designs/save', roles=CUSTOMERS, perm='design')
def design_save(request, data):
    product = catalog.products().get(data.get('pid'))
    v.require(product, 'bad_product')
    values = {**clean_design(data, product), 'pid': data['pid'],
              'name': v.text(data, 'name', 60, True), 'public': bool(data.get('public'))}
    owner = request.user.account
    design = Design.objects.filter(pk=str(data.get('id') or ''), owner=owner).first()
    if design:
        for key, value in values.items():
            setattr(design, key, value)
        design.reminded = False
        design.save()
    else:
        v.require(owner.designs.count() < 100, 'too_many')
        design = Design.objects.create(id=secrets.token_hex(8), owner=owner, **values)
    return {'id': design.id}


@api('designs/delete', roles=(*CUSTOMERS, 'admin'), perm='design')
def design_delete(request, data):
    query = Design.objects.filter(pk=str(data.get('id')))
    if request.user.role != 'admin':
        query = query.filter(owner=request.user.account)
    v.require(query.exists(), 'not_found', 404)
    query.delete()


@api('designs/unpublish', roles=('admin',))
def design_unpublish(request, data):
    Design.objects.filter(pk=str(data.get('id'))).update(public=False)
    log(request.user, 'Dizayn galereyadan olindi')


def clean_size_counts(item, product):
    """Bir buyurtmada har o'lcham uchun alohida miqdor: {'S': 2, 'M': 3}."""
    counts = item.get('sizes')
    if not counts:
        return None
    v.require(isinstance(counts, dict) and set(counts) <= set(product['sizes']), 'bad_variant')
    counts = {size: int(n) for size, n in counts.items() if int(n) != 0}
    v.require(counts and all(0 < n <= 10000 for n in counts.values()), 'bad_qty')
    return {size: counts[size] for size in product['sizes'] if size in counts}


@api('orders/create', roles=CUSTOMERS, perm='order')
def order_create(request, data):
    items, products, price_rules = data.get('items'), catalog.products(), catalog.rules()
    v.require(isinstance(items, list) and 0 < len(items) <= 30, 'empty_cart')
    delivery = data.get('delivery')
    v.require(delivery in catalog.SHIPPING, 'bad_delivery')
    clean, subtotal, bulk = [], 0, 0
    for item in items:
        product = products.get(item.get('pid'))
        v.require(product and not product.get('hidden'), 'bad_product')
        counts = clean_size_counts(item, product)
        design = clean_design({**item, 'size': next(iter(counts))} if counts else item, product)
        zones = [key for key, objects in design['sides'].items() if objects]
        v.require(zones, 'empty_design')
        qty = sum(counts.values()) if counts else int(item.get('qty'))
        v.require(product['min'] <= qty <= 10000, 'bad_qty')
        if counts:
            design['size'] = ', '.join(f'{size}×{n}' for size, n in counts.items())
        unit = catalog.unit_price(product, zones, price_rules)
        subtotal += unit * qty
        bulk += unit * qty * catalog.bulk_rate(qty, price_rules)
        clean.append({'pid': item['pid'], 'qty': qty, 'price': unit, **design, **({'sizes': counts} if counts else {})})
    promo = v.text(data, 'promo', 20).upper()
    discount = (subtotal - bulk) * price_rules['promos'].get(promo, 0) / 100
    now = int(timezone.now().timestamp() * 1000)
    order = Order.objects.create(
        owner=request.user.account, items=clean,
        total=round(subtotal - bulk - discount) + catalog.SHIPPING[delivery], delivery=delivery,
        region=v.text(data, 'region', 40), address=v.text(data, 'address', 200, True),
        pay=v.text(data, 'pay', 60, True), history=[{'s': s, 'at': now} for s in ('new', 'await')])
    log(request.user, f'{order.code} yaratildi')
    notify(order.owner, f"{order.code}: to'lov kutilmoqda")
    return {'id': order.code}


@api('orders/pay', roles=CUSTOMERS, perm='order')
def order_pay(request, data):
    """Mijoz to'lov chekini yuboradi; administrator tasdiqlagach ishlab chiqarishga o'tadi."""
    order = find_order(request.user, data.get('id'))
    v.require(order.status == 'await', 'bad_status', 409)
    receipt = v.image(data.get('receipt') or '', 2_500_000)
    v.require(receipt, 'empty_receipt')
    order.receipt, order.pay_note = receipt, ''
    order.save()
    log(request.user, f"{order.code}: to'lov cheki yuborildi")
    notify_admins(f"{order.code}: to'lovni tekshiring")


@api('orders/payment', roles=('admin',))
def order_payment(request, data):
    order = find_order(request.user, data.get('id'))
    v.require(order.status == 'await', 'bad_status', 409)
    if not data.get('ok'):
        order.pay_note, order.receipt = v.text(data, 'note', 300, True), ''
        order.save()
        log(request.user, f"{order.code}: to'lov rad etildi")
        return notify(order.owner, f"{order.code}: to'lov tasdiqlanmadi. {order.pay_note}")
    now = int(timezone.now().timestamp() * 1000)
    order.history = [*order.history, {'s': 'paid', 'at': now}, {'s': 'check', 'at': now}]
    order.printer = pick_printer(order.items, order.region)
    set_status(order, 'sent', request.user)
    notify(order.printer, f'Yangi buyurtma: {order.code}')


@api('orders/status', perm='order')
def order_status(request, data):
    user = request.user
    order = find_order(user, data.get('id'))
    status, note = data.get('status'), v.text(data, 'note', 500)
    customer = {'cancel': ('new', 'await', 'paid', 'check', 'sent', 'problem'), 'return': ('done',)}
    printer = {'making': ('sent',), 'qc': ('making',), 'shipped': ('qc',), 'done': ('shipped',),
               'problem': ('sent', 'making')}
    table = {**printer, **customer} if user.role == 'admin' else customer if user.role in CUSTOMERS else printer
    v.require(order.status in table.get(status, ()), 'bad_status', 409)
    if status == 'shipped':
        v.require(note, 'empty_track')
        order.track = note[:40]
    if status == 'problem':
        v.require(note, 'empty_note')
        order.problem = note
    set_status(order, status, user)


@api('orders/fix', roles=CUSTOMERS, perm='order')
def order_fix(request, data):
    """Bosmaxona muammo belgilagan dizaynni mijoz tuzatib, qayta yuboradi."""
    order = find_order(request.user, data.get('id'))
    v.require(order.status == 'problem', 'bad_status', 409)
    index = int(data.get('item'))
    v.require(0 <= index < len(order.items))
    item = order.items[index]
    product = catalog.products().get(item['pid'])
    v.require(product, 'bad_product')
    sides = v.sides(data.get('sides'), product['zones'])
    used = {key for key, objects in sides.items() if objects}
    # narx o'zgarmasligi uchun yangi chop zonasi qo'shib bo'lmaydi
    v.require(used and used <= {key for key, objects in item['sides'].items() if objects}, 'new_zone')
    order.items[index] = {**item, 'sides': sides, 'previews': v.previews(data.get('previews'), product['zones'])}
    order.problem = ''
    set_status(order, 'sent', request.user)


@api('orders/reject', roles=('print',))
def order_reject(request, data):
    order = find_order(request.user, data.get('id'))
    v.require(order.status == 'sent', 'bad_status', 409)
    reason = v.text(data, 'note', 500, True)
    other = pick_printer(order.items, order.region, exclude=request.user.pk)
    v.require(other, 'no_other_printer', 409)
    order.printer = other
    order.save()
    log(request.user, f'{order.code} rad etildi: {reason}')
    notify(other, f'Yangi buyurtma: {order.code}')


@api('orders/move', roles=('admin',))
def order_move(request, data):
    order = find_order(request.user, data.get('id'))
    printer = User.objects.filter(pk=int(data.get('printer')), role='print', approved=True).first()
    v.require(printer, 'bad_printer')
    order.printer = printer
    order.save()
    log(request.user, f'{order.code} → {printer.name}')
    notify(printer, f'Yangi buyurtma: {order.code}')


@api('chat/send', perm='order')
def chat_send(request, data):
    order = find_order(request.user, data.get('order'))
    message, img = v.text(data, 'text', 1000), v.image(data.get('img') or '', 1_500_000)
    v.require(message or img, 'empty_text')
    Message.objects.create(order=order, sender=request.user, text=message, img=img)
    for other in (order.owner, order.printer):
        if other and other != request.user.account:
            notify(other, f'{order.code}: yangi xabar')


# ---------- sharhlar ----------
@api('reviews/create', roles=CUSTOMERS, perm='order')
def review_create(request, data):
    order = find_order(request.user, data.get('order'))
    v.require(order.status == 'done' and order.history[-1]['at'] > (timezone.now() - timedelta(days=14)).timestamp() * 1000,
              'not_delivered', 409)
    v.require(not Review.objects.filter(order=order).exists(), 'already_reviewed', 409)
    stars = int(data.get('stars'))
    v.require(1 <= stars <= 5)
    photo = v.image(data.get('photo') or '', 2_000_000)
    for pid in {item['pid'] for item in order.items}:
        Review.objects.create(order=order, printer=order.printer, pid=pid, stars=stars,
                              text=v.text(data, 'text', 800), who=order.owner.name, photo=photo)


@api('reviews/helpful')
def review_helpful(request, data):
    review = Review.objects.select_for_update().get(pk=int(data.get('id')))
    if request.user.id not in review.voters:
        review.voters = [*review.voters, request.user.id]
        review.save()


@api('reviews/reply', roles=('print',))
def review_reply(request, data):
    updated = Review.objects.filter(pk=int(data.get('id')), printer=request.user, reply='').update(
        reply=v.text(data, 'text', 500, True))
    v.require(updated, 'forbidden', 403)


@api('reviews/delete', roles=('admin',))
def review_delete(request, data):
    Review.objects.filter(pk=int(data.get('id'))).delete()
    log(request.user, "Sharh o'chirildi")


# ---------- shikoyatlar ----------
@api('complaints/create', roles=CUSTOMERS, perm='order')
def complaint_create(request, data):
    order = find_order(request.user, data.get('order'))
    v.require(order.status not in ('await', 'cancel'), 'bad_status', 409)
    v.require(not order.complaints.filter(resolved=False).exists(), 'already_complained', 409)
    Complaint.objects.create(order=order, text=v.text(data, 'text', 800, True))
    notify_admins(f'{order.code}: yangi shikoyat')


@api('complaints/resolve', roles=('admin',))
def complaint_resolve(request, data):
    complaint = Complaint.objects.filter(pk=int(data.get('id')), resolved=False).select_related('order').first()
    v.require(complaint, 'not_found', 404)
    complaint.answer, complaint.resolved = v.text(data, 'answer', 800, True), True
    complaint.save()
    log(request.user, f'{complaint.order.code}: shikoyat yopildi')
    notify(complaint.order.owner, f'{complaint.order.code}: shikoyatingizga javob berildi')


# ---------- brend kolleksiyalari ----------
@api('collections/save', roles=('brand',), perm='design')
def collection_save(request, data):
    pids = data.get('pids', [])
    known = catalog.products()
    v.require(isinstance(pids, list) and all(p in known for p in pids), 'bad_product')
    if data.get('id'):
        updated = Collection.objects.filter(pk=int(data['id']), owner=request.user.account).update(pids=pids)
        v.require(updated, 'not_found', 404)
    else:
        Collection.objects.create(owner=request.user.account, name=v.text(data, 'name', 60, True), pids=pids)


@api('collections/delete', roles=('brand',), perm='design')
def collection_delete(request, data):
    Collection.objects.filter(pk=int(data.get('id')), owner=request.user.account).delete()


# ---------- administrator ----------
@api('admin/user', roles=('admin',))
def admin_user(request, data):
    user = User.objects.get(pk=int(data.get('id')))
    v.require(user != request.user, 'forbidden', 403)
    v.require(not user.username.startswith('x') and not ('role' in data and user.employer), 'forbidden', 403)
    if 'blocked' in data:
        user.is_active = not data['blocked']
    if 'approved' in data:
        user.approved = bool(data['approved'])
        notify(user, 'Bosmaxona tasdiqlandi' if user.approved else 'Bosmaxona rad etildi')
    if 'role' in data:
        v.require(data['role'] in ('user', 'brand', 'print', 'admin'))
        user.role = data['role']
    user.save()
    log(request.user, f"{user.name}: {', '.join(k for k in data if k != 'id')} o'zgartirildi")


FONT_MAGIC = {b'wOF2': 'woff2', b'wOFF': 'woff', b'\x00\x01\x00\x00': 'ttf', b'OTTO': 'otf'}
BUILTIN_STICKERS = 24


def clean_font(src):
    """Fayl haqiqatan shrift ekanini boshidagi baytlardan tekshiradi."""
    v.require(isinstance(src, str) and len(src) <= 2_000_000, 'bad_font')
    if blobs.ref(src):
        return blobs.ref(src)
    body = src.partition(';base64,')[2]
    kind = FONT_MAGIC.get(base64.b64decode(body[:8] or 'AAAA')[:4])
    v.require(body and kind, 'bad_font')
    return blobs.put(f'data:font/{kind};base64,{body}')


def clean_template(item):
    v.require(isinstance(item, dict))
    parts = []
    for part in item.get('items', [])[:8]:
        clean = {'y': min(1.0, max(0.0, float(part['y']))), 'size': min(1.0, max(.05, float(part['size'])))}
        if 'text' in part:
            fill = str(part.get('fill', ''))
            v.require(len(fill) == 7 and fill[0] == '#' and all(c in '0123456789abcdefABCDEF' for c in fill[1:]))
            clean.update(text=v.text(part, 'text', 40, True), fill=fill)
        else:
            clean['sticker'] = int(part['sticker'])
            v.require(0 <= clean['sticker'] < BUILTIN_STICKERS)
        parts.append(clean)
    v.require(parts, 'empty_design')
    return {'id': v.text(item, 'id', 24, True), 'name': v.text(item, 'name', 40, True), 'items': parts}


def clean_content(value):
    v.require(isinstance(value, dict))
    stickers, templates, fonts = (value.get(k, []) for k in ('stickers', 'templates', 'fonts'))
    v.require(len(stickers) <= 60 and len(templates) <= 40 and len(fonts) <= 8, 'too_many')
    return {
        'stickers': [{'id': v.text(s, 'id', 24, True), 'name': v.text(s, 'name', 40, True),
                      'cat': v.text(s, 'cat', 12, True), 'src': v.image(s['src'], 700_000)} for s in stickers],
        'templates': [clean_template(t) for t in templates],
        'fonts': [{'name': ''.join(c for c in v.text(f, 'name', 30, True) if c.isalnum() or c == ' '),
                   'src': clean_font(f['src'])} for f in fonts],
    }


@api('admin/setting', roles=('admin',))
def admin_setting(request, data):
    key, value = data.get('key'), data.get('value')
    if key == 'rules':
        numbers = ('zoneFee', 'cm2', 'bulk10', 'bulk50', 'bulk100', 'commission')
        clean = {k: max(0, int(value[k])) for k in numbers}
        v.require(all(clean[k] <= 90 for k in ('bulk10', 'bulk50', 'bulk100', 'commission')), 'bad_rules')
        clean['promos'] = {str(k)[:20].upper(): min(90, max(0, int(p))) for k, p in value['promos'].items()}
        value = clean
    elif key == 'overrides':
        known = catalog.products()
        v.require(all(pid in known for pid in value), 'bad_product')
        value = {pid: {**({'price': max(1000, int(p['price']))} if 'price' in p else {}),
                       **({'hidden': bool(p['hidden'])} if 'hidden' in p else {})} for pid, p in value.items()}
    elif key == 'custom_products':
        base = {p['id'] for p in catalog.DATA['products']}
        v.require(all(c['base'] in base and c['id'].isalnum() for c in value), 'bad_product')
        value = [{'id': c['id'][:24], 'base': c['base'], 'name': v.text(c, 'name', 60, True),
                  'price': max(1000, int(c['price']))} for c in value]
    elif key == 'payment':
        value = {k: v.text(value, k, 200) for k in ('card', 'holder', 'note')}
    elif key == 'content':
        value = clean_content(value)
    else:
        raise v.Invalid('bad_request')
    Setting.objects.update_or_create(pk=key, defaults={'value': value})
    log(request.user, f'Sozlama o\'zgartirildi: {key}')
