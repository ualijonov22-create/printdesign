"""Katta rasmlarni alohida saqlaydi: holat (state) yengil bo'ladi, rasm brauzerda keshlanadi."""
import base64
import binascii
import hashlib
import hmac
import re

from django.conf import settings
from django.http import Http404, HttpResponse

from .models import Blob

REF = re.compile(r'^(?:https?://[^/]+)?/media/([0-9a-f]{40})$')
STORED = ('data:image/png;', 'data:image/jpeg;', 'data:font/')


def put(data_url):
    """data: manzilni bazaga yozib, /media/... manzilini qaytaradi. Kalitni tashqaridan topib bo'lmaydi."""
    key = hmac.new(settings.SECRET_KEY.encode(), data_url.encode(), hashlib.sha256).hexdigest()[:40]
    Blob.objects.get_or_create(pk=key, defaults={'data': data_url})
    return f'/media/{key}'


def ref(value):
    """Mavjud /media/ manzili bo'lsa, uni nisbiy ko'rinishda qaytaradi."""
    match = REF.match(value)
    if match and Blob.objects.filter(pk=match[1]).exists():
        return f'/media/{match[1]}'
    return None


def externalize(node):
    if isinstance(node, str):
        return put(node) if node.startswith(STORED) else node
    if isinstance(node, list):
        return [externalize(item) for item in node]
    if isinstance(node, dict):
        return {key: externalize(value) for key, value in node.items()}
    return node


def serve(request, key):
    blob = Blob.objects.filter(pk=key).first()
    if not blob:
        raise Http404
    head, _, body = blob.data.partition(',')
    try:
        content = base64.b64decode(body)
    except (binascii.Error, ValueError):
        raise Http404
    response = HttpResponse(content, content_type=head[5:].split(';')[0])
    response['Cache-Control'] = 'private, max-age=31536000, immutable'
    response['X-Content-Type-Options'] = 'nosniff'
    return response
