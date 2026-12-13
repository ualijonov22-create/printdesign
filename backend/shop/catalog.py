"""Mahsulotlar va narx. Brauzerga ishonilmaydi: narx shu yerda qayta hisoblanadi.

catalog.json frontend/assets/js dan `node tools/export_catalog.js` bilan yaratiladi.
"""
import json
from pathlib import Path

from .models import Setting

DATA = json.loads((Path(__file__).parent / 'catalog.json').read_text(encoding='utf-8'))
COLORS = set(DATA['colors'])
DEFAULT_RULES = {'zoneFee': 10000, 'cm2': 15, 'bulk10': 8, 'bulk50': 15, 'bulk100': 20, 'commission': 15,
                 'promos': {'PRINT10': 10}}
SHIPPING = {'courier': 30000, 'post': 20000, 'pickup': 0}


def setting(key, default):
    row = Setting.objects.filter(pk=key).first()
    return row.value if row else default


def rules():
    return {**DEFAULT_RULES, **setting('rules', {})}


def products():
    """Asosiy katalog + admin qo'shganlari + admin o'zgartirishlari."""
    result = {p['id']: dict(p) for p in DATA['products']}
    for custom in setting('custom_products', []):
        base = result.get(custom['base'])
        if base:
            result[custom['id']] = {**base, 'price': custom['price'], 'name': custom['name']}
    for pid, props in setting('overrides', {}).items():
        if pid in result:
            result[pid].update(props)
    return result


def unit_price(product, zones, price_rules):
    total = product['price']
    for key in zones:
        width, height = product['zones'][key]
        total += price_rules['zoneFee'] + width * height * price_rules['cm2']
    return int(total / 100 + .5) * 100


def bulk_rate(qty, price_rules):
    for limit in (100, 50, 10):
        if qty >= limit:
            return price_rules[f'bulk{limit}'] / 100
    return 0
