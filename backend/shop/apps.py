from django.apps import AppConfig
from django.db import connections
from django.db.models.signals import post_migrate


def lock_tables(sender, using, **kwargs):
    """Supabase jadvallarni ochiq API orqali ko'rsatmasligi uchun RLS yoqiladi.
    Django jadval egasi bo'lgani uchun unga ta'sir qilmaydi."""
    connection = connections[using]
    if connection.vendor != 'postgresql':
        return
    with connection.cursor() as cursor:
        cursor.execute("SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tableowner = current_user")
        for (table,) in cursor.fetchall():
            cursor.execute(f'ALTER TABLE public.{connection.ops.quote_name(table)} ENABLE ROW LEVEL SECURITY')


class ShopConfig(AppConfig):
    name = 'shop'
    default_auto_field = 'django.db.models.BigAutoField'

    def ready(self):
        post_migrate.connect(lock_tables, sender=self)
