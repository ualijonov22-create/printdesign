"""Kechikkan buyurtma va tugallanmagan dizayn eslatmalari. Sayt ishlatilganda soatiga bir marta tekshiriladi."""
import time
from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from . import catalog
from .models import Design, Order, Setting, User


def run(notify):
    now = timezone.now()
    products = catalog.products()
    for order in Order.objects.filter(status__in=['sent', 'making', 'qc'], reminded=False).select_related('printer'):
        days = max((products.get(item['pid'], {}).get('days', 3) for item in order.items), default=3)
        # muddat to'lov tasdiqlangan paytdan hisoblanadi
        started = next((h['at'] for h in order.history if h['s'] == 'paid'), order.created.timestamp() * 1000)
        if now.timestamp() * 1000 > started + days * 86_400_000:
            for person in [order.printer, *User.objects.filter(role='admin')]:
                notify(person, f'{order.code}: ishlab chiqarish muddati kechikmoqda')
            Order.objects.filter(pk=order.pk).update(reminded=True)
    for design in Design.objects.filter(reminded=False, updated__lt=now - timedelta(days=3)).select_related('owner'):
        if not design.owner.orders.filter(created__gt=design.updated).exists():
            notify(design.owner, f'"{design.name}" dizayningiz buyurtma kutmoqda')
        Design.objects.filter(pk=design.pk).update(reminded=True)


def maybe_run(notify):
    row = Setting.objects.filter(pk='reminded_at').first()
    if row and time.time() - row.value < 3600:
        return
    with transaction.atomic():
        Setting.objects.update_or_create(pk='reminded_at', defaults={'value': int(time.time())})
        run(notify)
