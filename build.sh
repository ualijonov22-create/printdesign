#!/usr/bin/env bash
# Render har yangi versiyada shu buyruqlarni bajaradi
set -euo pipefail
cd "$(dirname "$0")/backend"
pip install -r requirements.txt
python manage.py collectstatic --noinput
python manage.py migrate --noinput
python manage.py ensure_admin
