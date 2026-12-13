# PrintDesign — onlayn kiyim va aksessuar print konstruktori

Kurs ishi. Frontend: HTML, CSS, JavaScript (Fabric.js, Three.js). Backend: Django. Baza: PostgreSQL.

## Kompyuterda ishga tushirish (Windows)
1. Python 3.10+ o'rnating (python.org, "Add python.exe to PATH" belgisi bilan).
2. ZIP'ni to'liq ajrating va `start.bat` ni bosing. Birinchi safar internet kerak.
3. http://127.0.0.1:8000 ochiladi. Qora oynani yopmang.

Demo hisoblar (faqat sinov rejimida), parol `demo1234`:
`user@demo.uz`, `brend@demo.uz`, `bosma@demo.uz`, `admin@demo.uz`

## Buyurtma yo'li
1. Mijoz dizayn yaratib buyurtma beradi: holat "To'lov kutilmoqda".
2. Ko'rsatilgan kartaga o'tkazib, chek rasmini yuboradi.
3. Admin (Admin panel → To'lovlar) pul tushganini tekshirib tasdiqlaydi.
4. Buyurtma mos bosmaxonaga boradi.

Haqiqiy karta rekvizitini admin paneldan kiriting. Demo karta namuna, unga pul o'tkazilmaydi.

## Telegram bot
1. Telegramda @BotFather → `/newbot`. Token va bot nomini oling.
2. `backend/.env.example` ni `backend/.env` deb nusxalab, ikkalasini yozing.
3. `start.bat` ni qayta ishga tushiring, keyin alohida `bot.bat` ni bosing.
4. Foydalanuvchi botda "Raqamimni ulashish" tugmasini bosadi. Shundan keyin kod va xabarlar Telegramga keladi.

Kompyuter va internetdagi sayt uchun **alohida bot** oching.

## Internetga joylash
`DEPLOY.md` faylini o'qing: GitHub → Supabase → Render.

## Tuzilishi
- `frontend/` — sahifalar; `backend/shop/` — `models.py`, `api.py`, `state.py`, `telegram.py`, `tests.py`
- `tools/export_catalog.js` — kodda mahsulot yoki narx o'zgarsa: `node tools/export_catalog.js`
- Testlar: `cd backend && python manage.py test shop`
