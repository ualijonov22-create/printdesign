@echo off
chcp 65001 >nul
cd /d "%~dp0backend"
where py >nul 2>nul && (set PY=py) || (set PY=python)
if not exist .venv\Scripts\python.exe (
  echo Birinchi ishga tushirish: kutubxonalar o'natiladi, internet kerak...
  %PY% -m venv .venv || goto :error
)
.venv\Scripts\python.exe -m pip install -q -r requirements.txt || goto :error
.venv\Scripts\python.exe manage.py migrate || goto :error
.venv\Scripts\python.exe manage.py seed
start "" http://127.0.0.1:8000
.venv\Scripts\python.exe manage.py runserver
goto :eof
:error
echo.
echo Xatolik yuz berdi. Python 3.10+ o'natilganini tekshiring (python.org, "Add to PATH" belgisi bilan).
pause
