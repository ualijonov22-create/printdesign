/* Umumiy qism: saqlash, til, rejim, shapka, yordamchi funksiyalar */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => Math.round(n).toLocaleString('ru-RU') + ' ' + T('so\'m', 'сум');
const locale = () => LANG === 'en' ? 'en-GB' : 'ru-RU';
const L = pair => T(pair[0], pair[1]);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const qs = new URLSearchParams(location.search);
const hash = s => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7).toString(36); // faqat demo uchun

const store = {
  get(k, d) { if (SERVER_KEYS.test(k)) return STATE[k] ?? d; try { const v = JSON.parse(localStorage.getItem('pd_' + k)); return v ?? d; } catch (e) { return d; } },
  set(k, v) {
    if (SERVER_KEYS.test(k)) throw new Error('server key: ' + k);
    try { localStorage.setItem('pd_' + k, JSON.stringify(v)); return true; }
    catch (e) { toast(T('Brauzer xotirasi to\'ldi. Eski dizaynlarni o\'chiring.', 'Память браузера заполнена. Удалите старые дизайны.')); return false; }
  },
  del(k) { localStorage.removeItem('pd_' + k); }
};

const me = () => store.get('users', []).find(u => u.id === store.get('session'));
const orders = () => store.get('orders', []);
let toastTimer;
function toast(text) {
  $('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = text;
  document.body.append(el);
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.remove(), 3500);
}
function modal(html) {
  const d = document.createElement('dialog');
  d.innerHTML = html + `<p style="margin:14px 0 0"><button class="btn line sm" data-close>${T('Yopish','Закрыть')}</button></p>`;
  document.body.append(d);
  d.addEventListener('click', e => { if (e.target.closest('[data-close]')) d.close(); });
  d.addEventListener('close', () => d.remove());
  d.showModal();
  return d;
}
function download(name, href) { const a = document.createElement('a'); a.href = href; a.download = name; document.body.append(a); a.click(); a.remove(); }
const downloadText = (name, text, type) => download(name, URL.createObjectURL(new Blob([text], {type})));
const statusTag = s => `<span class="tag ${s === 'done' ? 'good' : s === 'problem' || s === 'cancel' ? 'bad' : s === 'await' ? 'warn' : ''}">${statusName(s)}</span>`;
const when = t => new Date(t).toLocaleDateString(locale()) + ' ' + new Date(t).toLocaleTimeString(locale(), {hour: '2-digit', minute: '2-digit'});
const emptyBox = (text, href, cta) => `<div class="empty"><p>${text}</p>${href ? `<a class="btn" href="${href}">${cta}</a>` : ''}</div>`;

/* savatcha */
const cart = () => store.get('cart', []);
function addToCart(item) { if (store.set('cart', [...cart(), {key: uid(), ...item}])) { updateBadge(); toast(T('Savatchaga qo\'shildi', 'Добавлено в корзину')); } }
function updateBadge() { const b = $('#cartCount'); if (b) b.textContent = cart().reduce((s, i) => s + i.qty, 0); }

/* narx: mahsulot + chop (zona soni va maydoni), ulgurji chegirma */
function unitPrice(pid, zoneKeys) {
  const p = product(pid);
  const print = (zoneKeys.length ? zoneKeys : []).reduce((s, k) => { const z = p.zones[k]; return s + (z ? rules().zoneFee + z.cm[0] * z.cm[1] * rules().cm2 : 0); }, 0);
  return Math.round((p.price + print) / 100) * 100;
}
const bulkRate = qty => (qty >= 100 ? rules().bulk100 : qty >= 50 ? rules().bulk50 : qty >= 10 ? rules().bulk10 : 0) / 100;

/* har bir rolning o'z menyusi */
const ROLE_NAME = {user: ['Foydalanuvchi','Пользователь'], brand: ['Brend','Бренд'], print: ['Bosmaxona','Типография'], admin: ['Administrator','Администратор']};
const ROLE_MENU = {
  user: [['home','home','Bosh oynam','Моя главная'],['dashboard','chart','Dashboard','Дашборд'],['designs','palette','Dizaynlarim','Мои дизайны'],['orders','box','Buyurtmalarim','Мои заказы'],['favorites','heart','Sevimlilar','Избранное'],['messages','chat','Xabarlar','Сообщения'],['profile','gear','Sozlamalar','Настройки']],
  brand: [['home','home','Brend bosh oynasi','Главная бренда'],['brand','chart','Brend dashboardi','Дашборд бренда'],['collections','folder','Kolleksiyalar','Коллекции'],['bulk','calc','Ulgurji buyurtma','Оптовый заказ'],['designs','palette','Dizaynlarim','Мои дизайны'],['orders','box','Buyurtmalarim','Мои заказы'],['messages','chat','Xabarlar','Сообщения'],['profile','gear','Sozlamalar','Настройки']],
  print: [['home','home','Bosmaxona bosh oynasi','Главная типографии'],['printshop','chart','Dashboard','Дашборд'],['production','factory','Ishlab chiqarish','Производство'],['calendar','calendar','Muddatlar taqvimi','Календарь сроков'],['reviews','star','Sharhlar','Отзывы'],['messages','chat','Xabarlar','Сообщения'],['profile','gear','Sozlamalar','Настройки']],
  admin: [['home','home','Boshqaruv markazi','Центр управления'],['admin','tools','Admin panel','Админ-панель'],['production','factory','Buyurtmalar oqimi','Поток заказов'],['reviews','star','Sharhlar','Отзывы'],['messages','chat','Xabarlar','Сообщения'],['profile','gear','Sozlamalar','Настройки']]
};
const menuFor = user => user.staff ? ROLE_MENU[user.role].filter(m => user.staff.perms.includes('order') || !['bulk','orders','messages','brand'].includes(m[0])) : ROLE_MENU[user.role];
const fileName = () => (location.pathname.split('/').pop() || 'index.html').replace('.html', '');

/* sahifa: ruxsatni tekshirish va chizish */
function page(opts, render) {
  const user = me(); let root = $('#app');
  chrome_(opts.active);
  if (opts.roles && (!user || !opts.roles.includes(user.role))) {
    root.innerHTML = `<div class="empty"><h1>${T('Ruxsat yo\'q','Нет доступа')}</h1><p>${user ? T('Bu sahifa sizning rolingiz uchun emas.','Эта страница не для вашей роли.') : T('Davom etish uchun tizimga kiring.','Войдите, чтобы продолжить.')}</p><a class="btn" href="auth.html?next=${encodeURIComponent(location.pathname.split('/').pop())}">${T('Kirish','Войти')}</a></div>`;
    return;
  }
  const here = fileName();
  if (user && [...ROLE_MENU[user.role].map(m => m[0]), 'order'].includes(here)) {
    root.innerHTML = `<div class="shell role-${user.role}"><aside class="rail"><div class="who">${avatar(user)}<div><b>${esc(user.name)}</b><span>${L(ROLE_NAME[user.role])}</span></div></div>
      <nav>${menuFor(user).map(([h, i, u, r]) => `<a href="${h}.html" ${h === here ? 'aria-current="page"' : ''}>${icon(i)}${T(u, r)}</a>`).join('')}</nav></aside><div id="content"></div></div>`;
    root = $('#content');
  }
  render(root, user);
}
const avatar = u => u.avatar ? `<img class="ava" src="${u.avatar}" alt="">` : `<span class="ava">${esc(u.name[0])}</span>`;

function chrome_(active) {
  const user = me();
  document.documentElement.lang = LANG;
  const links = [['catalog', T('Katalog','Каталог')], ['constructor', T('Konstruktor','Конструктор')], ['library', T('Shablonlar','Шаблоны')], ['ideas', T('G\'oyalar','Идеи')], ['gallery', T('Galereya','Галерея')], ['reviews', T('Sharhlar','Отзывы')], ['help', T('Yordam','Помощь')]];
  if (user) links.unshift(['home', T('Kabinet','Кабинет')]);
  const unread = store.get('notes', []).filter(n => n.at > store.get('readAt', 0)).length;
  document.body.insertAdjacentHTML('afterbegin', `<header class="top"><div class="wrap">
    <button class="icon-btn burger" aria-label="${T('Menyu','Меню')}" aria-expanded="false">☰</button>
    <a class="logo" href="index.html"><i></i><span>PrintDesign</span></a>
    <nav class="nav">${links.map(([h, n]) => `<a href="${h}.html" ${h === active || h === fileName() ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav>
    <form class="search" action="catalog.html" role="search"><input name="q" type="search" placeholder="${T('Mahsulot qidirish','Поиск товара')}" aria-label="${T('Mahsulot qidirish','Поиск товара')}"></form>
    <div class="tools">
      <a class="btn amber cta" href="constructor.html?new=1">${icon('brush')}<span>${T('Dizayn yaratish','Создать дизайн')}</span></a>
      <select id="lang" class="icon-btn" aria-label="${T('Tilni almashtirish','Сменить язык')}">${[['uz','UZ'],['ru','RU'],['en','EN']].map(([v,n]) => `<option value="${v}" ${v === LANG ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <button class="icon-btn" id="theme" aria-label="${T('Yorug\' yoki qorong\'i rejim','Светлая или тёмная тема')}">${icon('theme')}</button>
      ${user ? `<button class="icon-btn" id="bell" aria-label="${T('Bildirishnomalar','Уведомления')}">${icon('bell')}${unread ? ` <span class="badge">${unread}</span>` : ''}</button>` : ''}
      <a class="icon-btn" href="cart.html" aria-label="${T('Savatcha','Корзина')}">${icon('cart')} <span class="badge" id="cartCount"></span></a>
      ${user ? `<a href="profile.html" title="${esc(user.name)}">${avatar(user)}</a>` : `<a class="btn sm" href="auth.html">${T('Kirish','Войти')}</a>`}
    </div></div></header>`);
  const col = (title, items) => `<div><b>${title}</b>${items.map(([h, n]) => `<a href="${h}">${n}</a>`).join('')}</div>`;
  document.body.insertAdjacentHTML('beforeend', `<footer class="foot"><div class="wrap">
    <div><a class="logo" href="index.html"><i></i>PrintDesign</a><p>${T('O\'z dizayningizni yarating va buyurtma bering.','Создайте свой дизайн и закажите печать.')}</p></div>
    ${col(T('Xarid','Покупки'), [['catalog.html', T('Katalog','Каталог')], ['constructor.html', T('Dizayn yaratish','Создать дизайн')], ['cart.html', T('Savatcha','Корзина')]])}
    ${col(T('Ilhom','Вдохновение'), [['ideas.html', T('G\'oyalar','Идеи')], ['gallery.html', T('Galereya','Галерея')], ['store.html', T('Brend do\'koni','Магазин бренда')]])}
    ${col(T('Yordam','Помощь'), [['help.html', T('Savol-javob','Вопросы и ответы')], ['reviews.html', T('Sharhlar','Отзывы')], ['auth.html?tab=register', T('Hamkor bo\'lish','Стать партнёром')]])}
    <small>© 2026 PrintDesign. ${T('Kurs ishi: namunaviy ma\'lumotlar bilan.','Курсовая работа: демонстрационные данные.')}</small></div></footer>`);
  if (!['index', 'constructor', 'auth', 'checkout'].includes(fileName())) document.body.insertAdjacentHTML('beforeend', `<a class="btn amber fab" href="constructor.html">${icon('brush')} ${T('Dizayn yaratish','Создать дизайн')}</a>`);
  updateBadge();
  $('#lang').onchange = e => { localStorage.setItem('pd_lang', e.target.value); location.reload(); };
  $('#theme').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  $('#bell') && ($('#bell').onclick = () => {
    store.set('readAt', Date.now()); $('#bell .badge')?.remove();
    modal(`<h2>${T('Bildirishnomalar','Уведомления')}</h2>${store.get('notes', []).slice(0, 10).map(n => `<p>${esc(n.text)}<br><span class="muted small">${when(n.at)}</span></p>`).join('') || `<p class="muted">${T('Hozircha yo\'q.','Пока нет.')}</p>`}`);
  });
  $('.burger').onclick = e => e.currentTarget.setAttribute('aria-expanded', $('.nav').classList.toggle('open'));
}
function setTheme(t) { document.documentElement.dataset.theme = t; localStorage.setItem('pd_theme', t); }
