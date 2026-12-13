from django.contrib import admin
from django.urls import path

from shop import api, blobs

admin.site.site_header = 'PrintDesign boshqaruvi'

urlpatterns = [
    path('boshqaruv/', admin.site.urls),
    path('api/state', api.state),
    path('api/version', api.version),
    path('tg/webhook', api.telegram_webhook),
    path('media/<str:key>', blobs.serve),
    path('api/<path:action>', api.action),
]
