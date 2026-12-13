"""Internetdagi sayt uchun webhook o'rnatadi (Render ishga tushganda)."""
import os

from django.conf import settings
from django.core.management.base import BaseCommand

from shop import telegram


class Command(BaseCommand):
    def handle(self, *args, **options):
        url = os.environ.get('SITE_URL') or os.environ.get('RENDER_EXTERNAL_URL')
        if not (telegram.enabled() and url) or settings.DEBUG:
            return self.stdout.write("Telegram webhook o'tkazib yuborildi (token yoki manzil yo'q).")
        result = telegram.call('setWebhook', {'url': url.rstrip('/') + '/tg/webhook',
                                              'secret_token': telegram.webhook_secret(),
                                              'allowed_updates': ['message']})
        self.stdout.write('Telegram webhook ' + ("o'rnatildi." if result and result.get('ok') else 'ornatilmadi.'))
