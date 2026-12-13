@echo off
chcp 65001 >nul
cd /d "%~dp0backend"
if not exist .venv\Scripts\python.exe (echo Avval start.bat ni bir marta ishga tushiring. & pause & goto :eof)
.venv\Scripts\python.exe manage.py telegram_bot
pause
