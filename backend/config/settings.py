"""PrintDesign sozlamalari. Maxfiy qiymatlar .env faylidan o'qiladi."""
import os
from pathlib import Path

import dj_database_url
from django.core.management.utils import get_random_secret_key

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR.parent / 'frontend'

env_file = BASE_DIR / '.env'
if env_file.exists():
    for line in env_file.read_text(encoding='utf-8').splitlines():
        if '=' in line and not line.lstrip().startswith('#'):
            key, value = line.split('=', 1)
            os.environ.setdefault(key.strip(), value.strip())

# Render serverida xavfsiz rejim, kompyuterda qulay rejim
ON_SERVER = bool(os.environ.get('RENDER'))
DEBUG = os.environ.get('DEBUG', '0' if ON_SERVER else '1') == '1'
DEMO = os.environ.get('DEMO', '1' if DEBUG else '0') == '1'  # demo hisoblarga bir bosishda kirish
TELEGRAM_BOT_TOKEN = os.environ.get('TELEGRAM_BOT_TOKEN', '')
TELEGRAM_BOT_USERNAME = os.environ.get('TELEGRAM_BOT_USERNAME', '').lstrip('@')
PAYMENT_CARD = os.environ.get('PAYMENT_CARD', '')
PAYMENT_HOLDER = os.environ.get('PAYMENT_HOLDER', '')


def _secret_key():
    """Kalit berilmasa, bir marta tasodifiy kalit yaratib faylda saqlaydi."""
    if os.environ.get('SECRET_KEY'):
        return os.environ['SECRET_KEY']
    if ON_SERVER:
        raise RuntimeError('Serverda SECRET_KEY berilishi shart.')
    path = BASE_DIR / '.secret_key'
    if not path.exists():
        path.write_text(get_random_secret_key(), encoding='utf-8')
    return path.read_text(encoding='utf-8')


SECRET_KEY = _secret_key()
ALLOWED_HOSTS = os.environ.get('ALLOWED_HOSTS', 'localhost,127.0.0.1').split(',')
if os.environ.get('RENDER_EXTERNAL_HOSTNAME'):
    ALLOWED_HOSTS.append(os.environ['RENDER_EXTERNAL_HOSTNAME'])
CSRF_TRUSTED_ORIGINS = [f'https://{host}' for host in ALLOWED_HOSTS if host not in ('localhost', '127.0.0.1', '*')]
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')

INSTALLED_APPS = [
    'django.contrib.admin', 'django.contrib.auth', 'django.contrib.contenttypes',
    'django.contrib.sessions', 'django.contrib.messages', 'django.contrib.staticfiles', 'shop',
]
MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]
ROOT_URLCONF = 'config.urls'
WSGI_APPLICATION = 'config.wsgi.application'
TEMPLATES = [{
    'BACKEND': 'django.template.backends.django.DjangoTemplates', 'APP_DIRS': True, 'DIRS': [],
    'OPTIONS': {'context_processors': [
        'django.template.context_processors.request',
        'django.contrib.auth.context_processors.auth',
        'django.contrib.messages.context_processors.messages',
    ]},
}]

# DATABASE_URL (Supabase) yoki POSTGRES_DB berilsa PostgreSQL, aks holda SQLite.
if os.environ.get('DATABASE_URL'):
    url = os.environ['DATABASE_URL']
    DATABASES = {'default': dj_database_url.parse(url, conn_max_age=60, conn_health_checks=True,
                                                  ssl_require='supabase' in url)}
elif os.environ.get('POSTGRES_DB'):
    DATABASES = {'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': os.environ['POSTGRES_DB'],
        'USER': os.environ.get('POSTGRES_USER', 'postgres'),
        'PASSWORD': os.environ.get('POSTGRES_PASSWORD', ''),
        'HOST': os.environ.get('POSTGRES_HOST', 'localhost'),
        'PORT': os.environ.get('POSTGRES_PORT', '5432'),
    }}
else:
    DATABASES = {'default': {'ENGINE': 'django.db.backends.sqlite3', 'NAME': BASE_DIR / 'db.sqlite3'}}

AUTH_USER_MODEL = 'shop.User'
AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
]
LANGUAGE_CODE = 'uz'
TIME_ZONE = 'Asia/Tashkent'
USE_TZ = True
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
# frontend papkasi sayt ildizidan beriladi (/, /catalog.html, /assets/...)
WHITENOISE_ROOT = FRONTEND_DIR
WHITENOISE_INDEX_FILE = True
WHITENOISE_AUTOREFRESH = DEBUG
WHITENOISE_USE_FINDERS = DEBUG

DATA_UPLOAD_MAX_MEMORY_SIZE = 30 * 1024 * 1024
X_FRAME_OPTIONS = 'DENY'
SESSION_COOKIE_SECURE = CSRF_COOKIE_SECURE = not DEBUG
