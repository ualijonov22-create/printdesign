"""Brauzerdan kelgan ma'lumotlarni tekshirish."""
import json
import re

from . import blobs

DATA_IMAGE = re.compile(r'^data:image/(png|jpeg);base64,[A-Za-z0-9+/=]+$')
STICKER = re.compile(r"^data:image/svg\+xml;charset=utf-8,[A-Za-z0-9%\-_.!~*'()]+$")
PHONE = re.compile(r'^\+998\d{9}$')


class Invalid(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def require(condition, message='bad_request', status=400):
    if not condition:
        raise Invalid(message, status)


def text(data, key, limit=200, required=False):
    value = data.get(key, '')
    require(isinstance(value, (str, int, float)), f'bad_{key}')
    value = str(value).strip()[:limit]
    require(value or not required, f'empty_{key}')
    return value


def image(value, limit=3_000_000):
    """Yangi rasm (data:) yoki avval yuklangani (/media/...). Natija: saqlanadigan manzil."""
    if value == '':
        return ''
    require(isinstance(value, str) and len(value) <= limit, 'bad_image')
    if DATA_IMAGE.match(value):
        return blobs.put(value)
    found = blobs.ref(value)
    require(found, 'bad_image')
    return found


def previews(value, zones):
    require(isinstance(value, dict) and set(value) <= set(zones), 'bad_previews')
    return {key: image(src) for key, src in value.items()}


def _clean_sources(node, depth=0):
    """Dizayn ichidagi rasmlar: data: yoki o'z serverimiz. Tashqi manzillar taqiqlanadi."""
    require(depth < 8, 'bad_design')
    if isinstance(node, list):
        return [_clean_sources(item, depth + 1) for item in node]
    if not isinstance(node, dict):
        return node
    result = {}
    for key, value in node.items():
        if key in ('src', 'source') and isinstance(value, str):
            if DATA_IMAGE.match(value):
                value = blobs.put(value)
            elif not STICKER.match(value):
                value = blobs.ref(value)
                require(value, 'bad_design_image')
            result[key] = value
        else:
            result[key] = _clean_sources(value, depth + 1)
    return result


def sides(value, zones):
    require(isinstance(value, dict) and set(value) <= set(zones), 'bad_design')
    require(all(isinstance(objects, list) and len(objects) <= 60 for objects in value.values()), 'bad_design')
    require(len(json.dumps(value)) <= 12_000_000, 'design_too_big')
    return {key: _clean_sources(objects) for key, objects in value.items()}
