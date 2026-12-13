"""Telegram bot: raqamni ulash, tasdiqlash kodi va bildirishnomalar."""
import hashlib
import hmac
import json
import logging
import threading
import urllib.request

from django.conf import settings
from django.db import transaction

from .models import TelegramChat

logger = logging.getLogger(__name__)


def enabled():
    return bool(settings.TELEGRAM_BOT_TOKEN)


def webhook_secret():
    return hmac.new(settings.SECRET_KEY.encode(), b'telegram-webhook', hashlib.sha256).hexdigest()


def call(method, payload, timeout=8):
    request = urllib.request.Request(
        f'https://api.telegram.org/bot{settings.TELEGRAM_BOT_TOKEN}/{method}',
        data=json.dumps(payload).encode(), headers={'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return json.load(response)
    except (OSError, ValueError) as error:
        # xato matnida token chiqib ketmasligi uchun faqat turini yozamiz
        logger.warning('Telegram %s bajarilmadi: %s', method, type(error).__name__)
        return None


def chat_for(phone):
    return TelegramChat.objects.filter(pk=phone).first()


def send(chat_id, text, **extra):
    """Javobni kutdirmaydi; tranzaksiya muvaffaqiyatli tugagach yuboradi."""
    if enabled():
        payload = {'chat_id': chat_id, 'text': text, **extra}
        transaction.on_commit(lambda: threading.Thread(target=call, args=('sendMessage', payload), daemon=True).start())


def notify(user, text):
    if user and 'tg' in user.profile.get('channels', ['site', 'tg']):
        chat = chat_for(user.phone)
        if chat:
            send(chat.chat_id, f'PrintDesign\n{text}')


def handle_update(update):
    message = update.get('message') or {}
    chat, sender = message.get('chat') or {}, message.get('from') or {}
    if chat.get('type') != 'private':
        return
    contact = message.get('contact')
    if contact:
        # faqat o'z raqami: boshqa odamning kontaktini yuborib bo'lmaydi
        if contact.get('user_id') != sender.get('id'):
            return send(chat['id'], "Faqat o'zingizning raqamingizni tugma orqali yuboring.")
        phone = '+' + ''.join(c for c in str(contact.get('phone_number', '')) if c.isdigit())
        if len(phone) != 13 or not phone.startswith('+998'):
            return send(chat['id'], 'Faqat +998 raqamlari qabul qilinadi.')
        TelegramChat.objects.filter(chat_id=chat['id']).delete()
        TelegramChat.objects.update_or_create(pk=phone, defaults={'chat_id': chat['id']})
        return send(chat['id'], f"Raqam ulandi: {phone}. Endi saytga qaytib, davom eting.",
                    reply_markup={'remove_keyboard': True})
    send(chat['id'], "Assalomu alaykum! Tasdiqlash kodi va buyurtma xabarlarini olish uchun raqamingizni ulashing.",
         reply_markup={'keyboard': [[{'text': 'Raqamimni ulashish', 'request_contact': True}]],
                       'resize_keyboard': True, 'one_time_keyboard': True})
