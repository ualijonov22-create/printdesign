"""ADMIN_PHONE va ADMIN_PASSWORD o'zgaruvchilaridan administrator yaratadi (bir marta)."""
import os

from django.core.management.base import BaseCommand, CommandError

from shop.models import User
from shop.validators import PHONE


class Command(BaseCommand):
    def handle(self, *args, **options):
        phone, password = os.environ.get('ADMIN_PHONE', ''), os.environ.get('ADMIN_PASSWORD', '')
        if not (phone and password):
            return self.stdout.write("ADMIN_PHONE/ADMIN_PASSWORD berilmagan, administrator yaratilmadi.")
        if not PHONE.match(phone) or len(password) < 10:
            raise CommandError("ADMIN_PHONE +998XXXXXXXXX bo'lsin, ADMIN_PASSWORD kamida 10 belgi.")
        if User.objects.filter(phone=phone).exists():
            return self.stdout.write('Administrator mavjud.')
        User.objects.create_superuser(username=phone, phone=phone, password=password,
                                      email=os.environ.get('ADMIN_EMAIL', ''), name='Administrator')
        self.stdout.write('Administrator yaratildi.')
