"""Kompyuterda sinash uchun botni ishga tushiradi (long polling): python manage.py telegram_bot"""
import time

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from shop import telegram


class Command(BaseCommand):
    def add_arguments(self, parser):
        parser.add_argument('--force', action='store_true', help="o'rnatilgan webhookni o'chiradi")

    def handle(self, *args, **options):
        if not telegram.enabled():
            raise CommandError('backend/.env faylida TELEGRAM_BOT_TOKEN yozilmagan.')
        info = telegram.call('getWebhookInfo', {})
        if not info:
            raise CommandError("Telegram bilan aloqa yo'q yoki token xato.")
        if info['result'].get('url') and not options['force']:
            raise CommandError("Bu bot internetdagi saytga ulangan. Sinov uchun alohida bot oching "
                               "yoki --force bilan ishga tushiring (saytdagi bot to'xtaydi).")
        telegram.call('deleteWebhook', {})
        self.stdout.write('Bot ishlayapti. Toxtatish: Ctrl+C')
        offset = 0
        while True:
            updates = telegram.call('getUpdates', {'offset': offset, 'timeout': 25}, timeout=35)
            if not updates:
                time.sleep(3)
                continue
            for update in updates['result']:
                offset = update['update_id'] + 1
                with transaction.atomic():
                    telegram.handle_update(update)
