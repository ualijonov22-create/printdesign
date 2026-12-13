"""Namunaviy hisoblar, bosmaxona va sharhlar. Faqat DEBUG rejimida."""
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from shop.models import Collection, Review, Setting, User

USERS = [
    ('+998901112233', 'user@demo.uz', 'Aziza Karimova', 'user', True),
    ('+998902223344', 'brend@demo.uz', 'Chinor Brand', 'brand', True),
    ('+998903334455', 'bosma@demo.uz', 'Rangin Bosmaxona', 'print', True),
    ('+998904445566', 'admin@demo.uz', 'Administrator', 'admin', True),
    ('+998905556677', 'sam@demo.uz', 'Samarqand Print', 'print', False),
]
REVIEWS = [
    ('tshirt', 5, "Rang chiqishi juda tiniq, yuvgandan keyin ham o'zgarmadi.", 'Malika'),
    ('hoodie', 5, "Mato qalin, o'lcham jadvalga mos keldi.", 'Jasur'),
    ('mug', 4, 'Krujka chiroyli, yetkazish bir kun kechikdi.', 'Dilnoza'),
    ('bag', 5, 'Tadbir uchun buyurtma qildik, hammaga yoqdi.', 'Chinor Brand'),
    ('cap', 3, "Kashta yaxshi, lekin rangi ekrandagidan to'qroq.", 'Kamola'),
]


class Command(BaseCommand):
    help = "Namunaviy ma'lumot qo'shadi (parol: demo1234)"

    def handle(self, *args, **options):
        if not settings.DEMO:
            raise CommandError('Demo hisoblar faqat DEMO=1 rejimida yaratiladi.')
        for phone, email, name, role, approved in USERS:
            if not User.objects.filter(phone=phone).exists():
                User.objects.create_user(username=phone, phone=phone, email=email, password='demo1234',
                                         name=name, role=role, approved=approved)
        printer = User.objects.get(phone='+998903334455')
        if not Review.objects.exists():
            for pid, stars, text, who in REVIEWS:
                Review.objects.create(pid=pid, stars=stars, text=text, who=who, demo=True, printer=printer)
        brand = User.objects.get(phone='+998902223344')
        if not brand.collections.exists():
            Collection.objects.create(owner=brand, name="Navro'z 2027", pids=['oversize', 'bag', 'mug'])
        Setting.objects.get_or_create(pk='payment', defaults={'value': {
            'card': '8600 0000 0000 0000', 'holder': 'NAMUNA KARTA', 'note': "Bu namuna: pul o'tkazmang."}})
        self.stdout.write("Namunaviy ma'lumot tayyor.")
