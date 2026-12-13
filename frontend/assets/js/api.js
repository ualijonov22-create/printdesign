/* Server bilan aloqa. Serverdagi ma'lumot STATE ichida keshlanadi, store.get shundan o'qiydi. */
let STATE = {};
const SERVER_KEYS = /^(session|users|orders|designs|reviews|voted|chat|notes|log|collections|rules|custom_products|overrides|favs|liked|team|channels|events|complaints|payment|content|addr_\d+)$/;

const ERRORS = {
  login_required: ['Avval tizimga kiring','Сначала войдите'], forbidden: ['Bu amalga ruxsat yo\'q','Нет прав на это действие'],
  not_found: ['Topilmadi','Не найдено'], bad_phone: ['Telefon +998XXXXXXXXX ko\'rinishida bo\'lsin','Телефон в формате +998XXXXXXXXX'],
  phone_taken: ['Bu raqam ro\'yxatdan o\'tgan.','Этот номер уже зарегистрирован.'], phone_unknown: ['Bunday raqam topilmadi.','Номер не найден.'],
  email_taken: ['Bu email band yoki noto\'g\'ri','Этот email занят или неверен'], too_often: ['Biroz kutib, qayta urining','Подождите немного и повторите'],
  weak_password: ['Parol oddiy. 8+ belgi, harf va raqam kiriting.','Пароль слишком простой. 8+ символов, буквы и цифры.'],
  bad_code: ['Kod noto\'g\'ri','Неверный код'], code_expired: ['Kod muddati tugadi','Код истёк'],
  wrong_password: ['Joriy parol xato','Неверный текущий пароль'], bad_image: ['Rasm juda katta yoki noto\'g\'ri','Изображение слишком большое или неверное'],
  design_too_big: ['Dizayn juda katta. Rasmlarni kamaytiring.','Дизайн слишком большой. Уменьшите изображения.'],
  bad_qty: ['Miqdor minimal sondan kam','Количество меньше минимального'], empty_design: ['Avval dizayn qo\'shing','Сначала добавьте дизайн'],
  bad_status: ['Buyurtma holati allaqachon o\'zgargan','Статус заказа уже изменился'], already_reviewed: ['Sharh allaqachon qoldirilgan','Отзыв уже оставлен'],
  network: ['Server bilan aloqa yo\'q','Нет связи с сервером'],
  no_sms: ['Tasdiqlash xizmati hali sozlanmagan','Сервис подтверждения ещё не настроен'],
  has_active_orders: ['Avval faol buyurtmalar yakunlanishi kerak','Сначала завершите активные заказы'],
  empty_receipt: ['To\'lov cheki rasmini yuklang','Загрузите фото чека об оплате'],
  new_zone: ['Yangi tomonga chop qo\'shib bo\'lmaydi (narx o\'zgaradi)','Нельзя добавить новую сторону печати (изменится цена)'],
  already_complained: ['Shikoyat allaqachon ko\'rib chiqilmoqda','Жалоба уже на рассмотрении'],
  bad_font: ['Shrift fayli noto\'g\'ri (WOFF2, WOFF, TTF, OTF; 1.4 MB gacha)','Неверный файл шрифта (WOFF2, WOFF, TTF, OTF; до 1,4 МБ)'],
  too_many: ['Chegara to\'ldi','Достигнут лимит'], bad_request: ['So\'rov noto\'g\'ri','Неверный запрос']
};
const errorText = code => T(...(ERRORS[code] || ERRORS.bad_request));
const csrf = () => (document.cookie.match(/csrftoken=([^;]+)/) || [])[1] || '';

/* amalni bajaradi; muvaffaqiyatda javobni, xatoda null qaytaradi */
async function api(action, body = {}, {quiet = false} = {}) {
  let res, data;
  try {
    res = await fetch('/api/' + action, {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json', 'X-CSRFToken': csrf()}, body: JSON.stringify(body)});
    data = await res.json();
  } catch (e) { toast(errorText('network')); return null; }
  if (data.state) { STATE = data.state; applyOverrides(); }
  if (data.error) { if (!quiet) toast(errorText(data.error)); return quiet ? data : null; }
  return data;
}
async function refresh() {
  const res = await fetch('/api/state', {credentials: 'same-origin'});
  if (!res.ok) throw new Error(res.status);
  STATE = await res.json(); applyOverrides();
}
/* boshqa qurilmadagi o'zgarishlar: faqat versiya o'zgarsa, to'liq holat qayta yuklanadi */
function live(keys, redraw) {
  const snap = () => JSON.stringify(keys.map(k => STATE[k]));
  let last = snap();
  setInterval(async () => {
    const busy = document.querySelector('dialog') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (document.hidden || busy) return;
    try {
      const {v} = await (await fetch('/api/version', {credentials: 'same-origin'})).json();
      if (v !== STATE.v) await refresh();
    } catch (e) { return; }
    const now = snap(); if (now !== last) { last = now; redraw(); }
  }, 5000);
}
/* rasm faylini kichraytirib, data: ko'rinishida qaytaradi */
async function shrink(file, max = 1200) {
  const url = URL.createObjectURL(file), img = await loadImage(url);
  URL.revokeObjectURL(url);
  if (!img) { toast(T('Faylni ochib bo\'lmadi','Не удалось открыть файл')); return null; }
  const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .85);
}
const readDataURL = file => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); });
async function boot(name) {
  try { await refresh(); }
  catch (e) {
    document.getElementById('app').innerHTML = `<div class="empty"><h1>${T('Server ishga tushmagan','Сервер не запущен')}</h1><p>${T('Sayt Django server orqali ochiladi. Loyiha papkasidagi start.bat faylini ishga tushiring va http://127.0.0.1:8000 manzilini oching.','Сайт открывается через сервер Django. Запустите start.bat и откройте http://127.0.0.1:8000.')}</p></div>`;
    return;
  }
  await loadFonts();
  PAGES[name]();
}
