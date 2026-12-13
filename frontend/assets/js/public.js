/* Ochiq sahifalar */
const PAGES = {};

const galleryItems = () => [
  ...TEMPLATES.map((t, i) => ({key: 'g' + t.id, name: L(t.n), author: ['Aziza','Chinor Brand','Bekzod','Malika'][i % 4], tpl: t, pid: ['tshirt','hoodie','bag','mug','oversize','kids','sweatshirt','canvas','notebook','apron','longsleeve','cosmetic'][i % 12], color: ['white','amber','white','white','white','sky'][i % 6], likes: 40 + (i * 67) % 190})),
  ...store.get('designs', []).filter(d => d.public).map(d => ({key: d.id, name: d.name, author: d.author, design: d, pid: d.pid, color: d.color, likes: 0}))
];
async function previewsFor(list) {
  const out = {};
  for (const g of list) out[g.key] = g.tpl ? await templatePreview(g.tpl) : g.design.previews[firstSide(g.pid)];
  return out;
}
const productCard = p => {
  const look = lookOf(p.id);
  return `<div class="card product"><a class="shot" href="product.html?id=${p.id}">${mockTag(p.id, look.color, firstSide(p.id), look.art)}</a>
    <a class="name" href="product.html?id=${p.id}"><b>${esc(L(p.n))}</b></a><div class="row between"><span class="muted small">${money(p.price)} ${T('dan','от')}</span><a class="btn amber sm" href="constructor.html?product=${p.id}">${icon('brush')} ${T('Dizayn qilish','Оформить')}</a></div></div>`;
};

PAGES.auth = () => page({}, root => {
  let tab = qs.get('tab') || 'login';
  const next = () => { const n = qs.get('next'); return n && /^[a-z]+\.html$/.test(n) ? n : null; };
  const enter = () => {
    const u = me();
    location.href = next() || 'home.html';
  };
  const draw = () => {
    root.innerHTML = `<div style="max-width:480px;margin:0 auto">
      <div class="row" style="margin-bottom:16px">${[['login','Kirish','Вход'],['register','Ro\'yxatdan o\'tish','Регистрация'],['reset','Parolni tiklash','Сброс пароля']].map(([k,a,b]) => `<button class="chip" data-tab="${k}" aria-pressed="${tab===k}">${T(a,b)}</button>`).join('')}</div>
      <form class="panel" id="form"></form>
      ${STATE.debug ? `<div class="panel" style="margin-top:16px"><b>${T('Demo hisoblar','Демо-аккаунты')}</b><p class="small muted">${T('Parol','Пароль')}: demo1234</p><div class="row">${[['user','Foydalanuvchi','Пользователь'],['brand','Brend','Бренд'],['print','Bosmaxona','Типография'],['admin','Admin','Админ']].map(([id,a,b]) => `<button class="btn line sm" data-demo="${id}">${T(a,b)}</button>`).join('')}</div></div></div>` : ''}</div>`;
    const f = $('#form');
    const phone = `<label class="f">${T('Telefon','Телефон')}<input name="phone" type="tel" placeholder="+998901234567" pattern="\\+998[0-9]{9}" required></label>`;
    const pass = `<label class="f">${T('Parol (kamida 8 belgi, harf va raqam)','Пароль (от 8 символов, буквы и цифры)')}<input name="pass" type="password" minlength="8" pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,}" required></label>`;
    if (tab === 'login') f.innerHTML = `<h2>${T('Tizimga kirish','Вход')}</h2><label class="f">${T('Telefon yoki email','Телефон или email')}<input name="login" required></label><label class="f">${T('Parol','Пароль')}<input name="pass" type="password" required></label><p class="err" id="msg"></p><button class="btn block">${T('Kirish','Войти')}</button>`;
    else if (tab === 'reset') f.innerHTML = `<h2>${T('Parolni tiklash','Сброс пароля')}</h2>${phone}${pass}<p class="err" id="msg"></p><button class="btn block">${T('Kodni olish','Получить код')}</button>`;
    else f.innerHTML = `<h2>${T('Ro\'yxatdan o\'tish','Регистрация')}</h2>
      <label class="f">${T('Rol','Роль')}<select name="role"><option value="user">${T('Foydalanuvchi','Пользователь')}</option><option value="brand">${T('Brend','Бренд')}</option><option value="print">${T('Bosmaxona','Типография')}</option></select></label>
      <label class="f">${T('Ism','Имя')}<input name="name" required></label>${phone}<label class="f">Email<input name="email" type="email" required></label>${pass}<div id="extra"></div><p class="err" id="msg"></p><button class="btn block">${T('Kodni olish','Получить код')}</button>`;
    if (f.role) f.role.onchange = () => {
      const i = (n, a, b, req = 'required') => `<label class="f">${T(a,b)}<input name="${n}" ${req}></label>`;
      $('#extra').innerHTML = f.role.value === 'brand' ? i('brand','Brend nomi','Название бренда') + `<label class="f">${T('Logotip','Логотип')}<input type="file" accept="image/*"></label>` + i('about','Tavsif','Описание','') + i('social','Ijtimoiy tarmoqlar','Соцсети','') + i('stir','STIR (yuridik shaxs bo\'lsa)','ИНН (для юрлиц)','')
        : f.role.value === 'print' ? i('company','Bosmaxona nomi','Название типографии') + i('address','Manzil','Адрес') + i('stir','STIR','ИНН') + i('methods','Chop etish usullari va mahsulot turlari','Методы печати и виды товаров') + i('capacity','Kunlik quvvat (dona)','Мощность в день (шт.)') : '';
    };
    f.onsubmit = async e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(f)), msg = $('#msg');
      msg.textContent = '';
      if (tab === 'login') {
        const r = await api('auth/login', d, {quiet: true});
        if (!r) return;
        if (!r.error) return enter();
        return msg.textContent = r.error === 'locked' ? T('5 marta xato. 15 daqiqadan keyin urining.','5 ошибок. Повторите через 15 минут.')
          : r.error === 'blocked' ? T('Hisob administrator tomonidan bloklangan.','Аккаунт заблокирован администратором.')
          : r.error === 'wrong' ? T(`Login yoki parol xato. ${r.left} ta urinish qoldi.`, `Неверный логин или пароль. Осталось попыток: ${r.left}.`, `Wrong login or password. ${r.left} attempts left.`) : errorText(r.error);
      }
      const sent = await api('auth/code', {phone: d.phone, purpose: tab}, {quiet: true});
      if (!sent) return;
      if (sent.error) return msg.textContent = errorText(sent.error);
      if (sent.need_telegram !== undefined) return telegramStep(sent.need_telegram);
      smsStep(sent, async code => {
        const r = await api(tab === 'reset' ? 'auth/reset' : 'auth/register', {...d, code});
        if (!r) return false;
        if (tab === 'reset') { toast(T('Parol yangilandi','Пароль обновлён')); tab = 'login'; draw(); } else enter();
        return true;
      });
    };
    $$('[data-tab]', root).forEach(b => b.onclick = () => { tab = b.dataset.tab; draw(); });
    $$('[data-demo]', root).forEach(b => b.onclick = async () => (await api('auth/demo', {role: b.dataset.demo})) && enter());
  };
  function telegramStep(bot) {
    modal(`<h2>${T('Raqamni Telegramda tasdiqlang','Подтвердите номер в Telegram')}</h2><p>${T('1. Botni oching va Start tugmasini bosing.','1. Откройте бота и нажмите Start.')}<br>${T('2. "Raqamimni ulashish" tugmasini bosing.','2. Нажмите «Raqamimni ulashish».')}<br>${T('3. Shu sahifaga qaytib, formani qayta yuboring.','3. Вернитесь сюда и отправьте форму ещё раз.')}</p><a class="btn" target="_blank" rel="noopener" href="https://t.me/${esc(bot)}">${T('Botni ochish','Открыть бота')}</a>`);
  }
  function smsStep(sent, done) {
    const demoCode = sent.demo_code;
    const until = Date.now() + 12e4;
    const d = modal(`<h2>${T('Tasdiqlash kodini kiriting','Введите код подтверждения')}</h2>${sent.via === 'telegram' ? `<p class="note">${T('Kod Telegram botga yuborildi.','Код отправлен в Telegram-бот.')}</p>` : ''}${demoCode ? `<p class="note">${T('Sinov rejimi. Kod','Тестовый режим. Код')}: <b id="demo">${esc(demoCode)}</b></p>` : ''}<input id="code" inputmode="numeric" maxlength="6" aria-label="SMS"><p class="muted small" id="left"></p><button class="btn" id="ok">${T('Tasdiqlash','Подтвердить')}</button>`);
    const tick = () => { if (!d.isConnected) return clearInterval(t); const s = Math.max(0, Math.round((until - Date.now()) / 1000)); $('#left', d).textContent = T('Amal qiladi: ','Действует: ') + Math.floor(s/60) + ':' + String(s%60).padStart(2,'0'); };
    const t = setInterval(tick, 1000); tick();
    $('#ok', d).onclick = async () => { if (await done($('#code', d).value.trim())) d.close(); };
  }
  draw();
});

PAGES.catalog = () => page({active: 'catalog'}, root => {
  const topPrice = Math.ceil(Math.max(...visible().map(p => p.price)) / 1000) * 1000;
  const opt = (v, n) => `<option value="${v}">${n}</option>`, any = T('Hammasi','Все');
  const uniq = a => [...new Set(a)];
  root.innerHTML = `<h1>${T('Mahsulotlar katalogi','Каталог товаров')}</h1><div class="side">
    <form class="panel" id="filters">
      <label class="f">${T('Qidiruv','Поиск')}<input name="q" type="search" placeholder="${T('Masalan: hudi','Например: худи')}"></label>
      <label class="f">${T('Toifa','Категория')}<select name="cat">${opt('',any)}${Object.entries(CATS).map(([k,v]) => opt(k,L(v))).join('')}</select></label>
      <label class="f">${T('Mahsulot turi','Тип товара')}<select name="type">${opt('',any)}${visible().map(p => opt(p.id,L(p.n))).join('')}</select></label>
      <label class="f">${T('Rang','Цвет')}<select name="color">${opt('',any)}${COLORS.map(c => opt(c.id,L(c.n))).join('')}</select></label>
      <label class="f">${T('O\'lcham','Размер')}<select name="size">${opt('',any)}${uniq(visible().flatMap(p => p.sizes)).map(s => opt(s,s)).join('')}</select></label>
      <label class="f">${T('Narx, gacha','Цена до')}: <output id="pv"></output><input name="price" type="range" min="5000" max="${topPrice}" step="1000" value="${topPrice}"></label>
      <label class="f">${T('Mato / material','Материал')}<select name="fabric">${opt('',any)}${uniq(visible().map(p => L(p.fabric))).map(s => opt(esc(s),esc(s))).join('')}</select></label>
      <label class="f">${T('Chop etish usuli','Метод печати')}<select name="method">${opt('',any)}${uniq(visible().map(p => p.method)).map(s => opt(s,s)).join('')}</select></label>
      <label class="f">${T('Muddat, kungacha','Срок, до дней')}<select name="days">${opt('',any)}${[2,3,5,7].map(d => opt(d,d)).join('')}</select></label>
      <label class="f">${T('Minimal buyurtma, gacha','Минимальный заказ до')}<select name="min">${opt('',any)}${[1,5,10].map(d => opt(d,d)).join('')}</select></label>
      <button type="reset" class="btn line sm">${T('Filtrlarni tozalash','Сбросить фильтры')}</button>
    </form>
    <div><div class="row between" style="margin-bottom:14px"><span id="count" class="muted"></span><select id="sort" style="width:auto" aria-label="${T('Saralash','Сортировка')}">${opt('pop',T('Ommabopligi bo\'yicha','По популярности'))}${opt('cheap',T('Avval arzon','Сначала дешёвые'))}${opt('dear',T('Avval qimmat','Сначала дорогие'))}${opt('new',T('Yangi qo\'shilgan','Новинки'))}</select></div><div id="list"></div></div></div>`;
  const f = $('#filters');
  const draw = () => {
    const v = Object.fromEntries(new FormData(f)), q = v.q.trim().toLowerCase();
    $('#pv').textContent = money(+v.price);
    const list = visible().filter(p => (!q || [...p.n, L(p.n), ...CATS[p.cat]].join(' ').toLowerCase().includes(q)) && (!v.cat || p.cat === v.cat) && (!v.type || p.id === v.type) && (!v.size || p.sizes.includes(v.size)) && p.price <= +v.price && (!v.fabric || L(p.fabric) === v.fabric) && (!v.method || p.method === v.method) && (!v.days || p.days <= +v.days) && (!v.min || p.min <= +v.min))
      .sort((a, b) => ({pop: b.pop - a.pop, cheap: a.price - b.price, dear: b.price - a.price, new: b.added - a.added})[$('#sort').value]);
    $('#count').textContent = T(`${list.length} ta mahsulot`, `Товаров: ${list.length}`, `Products: ${list.length}`);
    $('#list').innerHTML = list.length ? `<div class="grid">${list.map(p => productCard(p).replace(/\|(\w+)\|(\w+)\|(t\d+)"/, (m, c, side, art) => `|${v.color || c}|${side}|${art}"`)).join('')}</div>` : emptyBox(T('Mos mahsulot topilmadi. Filtrlarni o\'zgartiring.','Ничего не найдено. Измените фильтры.'));
    paintMocks($('#list'));
  };
  f.q.value = qs.get('q') || ''; if (qs.get('cat')) f.cat.value = qs.get('cat');
  f.oninput = draw; f.onsubmit = e => e.preventDefault(); f.onreset = () => setTimeout(draw); $('#sort').onchange = draw; draw();
});

PAGES.product = () => page({active: 'catalog'}, root => {
  const p = product(qs.get('id'));
  let color = 'white', side = firstSide(p.id);
  const list = reviews().filter(r => r.pid === p.id), avg = ratingOf(list);
  root.innerHTML = `<div class="two"><div><div class="panel marks" style="background:var(--stage)"><canvas id="shot" width="800" height="800" style="width:100%"></canvas></div>
    <div class="row" style="margin-top:10px">${Object.entries(p.zones).map(([k,z]) => `<button class="chip" data-side="${k}" aria-pressed="${k===side}">${L(z.name)}</button>`).join('')}</div></div>
    <div><h1>${L(p.n)}</h1><div class="row" style="margin-bottom:10px"><a class="tag" href="reviews.html?pid=${p.id}">★ ${avg} (${list.length})</a><button class="chip" id="fav" aria-pressed="${store.get('favs', []).includes(p.id)}">♥ ${T('Sevimli','В избранное')}</button></div><p style="font:700 1.5rem var(--display)">${money(p.price)} <span class="muted small">${T('bosib chiqarishsiz','без печати')}</span></p>
    <div class="row">${COLORS.map(c => `<button class="sw" data-c="${c.id}" style="background:${c.hex}" aria-label="${L(c.n)}" aria-pressed="${c.id===color}"></button>`).join('')}</div>
    <p style="margin-top:14px"><a class="btn amber" id="go">${T('Dizayn yaratish','Создать дизайн')}</a></p>
    <div class="table"><table>${[[T('Toifa','Категория'), L(CATS[p.cat])],[T('O\'lchamlar','Размеры'), p.sizes.join(', ')],[T('Material','Материал'), L(p.fabric)],[T('Chop etish usuli','Метод печати'), p.method],[T('Chop zonalari (maks.)','Зоны печати (макс.)'), Object.values(p.zones).map(z => `${L(z.name)}: ${z.cm.join(' × ')} ${T('sm','см')}`).join('<br>')],[T('Minimal buyurtma','Мин. заказ'), p.min + ' ' + T('dona','шт.')],[T('Ishlab chiqarish','Изготовление'), p.days + ' ' + T('kun','дн.')]].map(([a,b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')}</table></div></div></div>
    <section class="section"><h2>${T('Sharhlar','Отзывы')}</h2>${list.length ? `<div class="grid">${list.map(reviewCard).join('')}</div>` : `<p class="muted">${T('Sharhlar yetkazilgan buyurtmadan keyin qoldiriladi.','Отзывы оставляют после доставки заказа.')}</p>`}</section>`;
  $('#fav').onclick = e => { const f = store.get('favs', []), has = f.includes(p.id); if (!me()) return toast(errorText('login_required'));
    const btn = e.currentTarget; api('profile/list', {key: 'favs', value: has ? f.filter(x => x !== p.id) : [...f, p.id]}).then(r => r && btn.setAttribute('aria-pressed', !has)); };
  const draw = () => { renderMockup($('#shot'), p.id, color, side); $('#go').href = `constructor.html?product=${p.id}&color=${color}`; };
  $$('[data-c]', root).forEach(b => b.onclick = () => { color = b.dataset.c; $$('[data-c]', root).forEach(s => s.setAttribute('aria-pressed', s === b)); draw(); });
  $$('[data-side]', root).forEach(b => b.onclick = () => { side = b.dataset.side; $$('[data-side]', root).forEach(s => s.setAttribute('aria-pressed', s === b)); draw(); });
  draw();
});

PAGES.library = () => page({active: 'library'}, async root => {
  root.innerHTML = `<h1>${T('Shablonlar va stikerlar','Шаблоны и стикеры')}</h1>
    <div class="row" style="margin-bottom:16px"><input id="q" type="search" style="max-width:300px" placeholder="${T('Nomi bo\'yicha qidirish','Поиск по названию')}"><select id="cat" style="width:auto"><option value="">${T('Barcha toifalar','Все категории')}</option>${Object.entries({...TPL_CATS, ...STICKER_CATS}).filter(([k],i,a) => a.findIndex(x => x[0]===k) === i).map(([k,v]) => `<option value="${k}">${L(v)}</option>`).join('')}</select></div>
    <h2>${T('Tayyor shablonlar','Готовые шаблоны')}</h2><div class="grid" id="tpl"></div><h2 class="section">${T('Stikerlar','Стикеры')}</h2><div class="grid small-cards" id="st"></div>`;
  const pv = {}; for (const t of TEMPLATES) pv[t.id] = await templatePreview(t);
  const draw = () => {
    const q = $('#q').value.toLowerCase(), c = $('#cat').value;
    const t = TEMPLATES.filter(x => (!c || x.cat === c) && x.n.join(' ').toLowerCase().includes(q));
    const s = STICKERS.map((s, i) => ({...s, i})).filter(x => (!c || x.cat === c) && x.n.includes(q));
    const none = `<p class="muted">${T('Hech narsa topilmadi.','Ничего не найдено.')}</p>`;
    $('#tpl').innerHTML = t.map(x => `<a class="card" href="constructor.html?template=${x.id}"><div class="shot">${mockTag('tshirt','white','front',x.id)}</div><b>${L(x.n)}</b></a>`).join('') || none;
    $('#st').innerHTML = s.map(x => `<a class="card" href="constructor.html?sticker=${x.i}"><div class="shot" style="background:#fff"><img src="${x.src}" alt="${x.n}" style="width:64%;height:64%"></div></a>`).join('') || none;
    paintMocks($('#tpl'), pv);
  };
  $('#q').oninput = draw; $('#cat').onchange = draw; draw();
});

PAGES.gallery = () => page({active: 'gallery'}, async root => {
  const list = galleryItems(), pv = await previewsFor(list);
  const draw = () => {
    const liked = store.get('liked', []);
    root.innerHTML = `<h1>${T('Dizaynlar galereyasi','Галерея дизайнов')}</h1><div class="grid">${list.map(g => `<div class="card"><div class="shot">${mockTag(g.pid, g.color, '', g.key)}</div><b>${esc(g.name)}</b><span class="muted small">${esc(g.author)}</span><div class="row" style="margin-top:6px"><button class="chip" data-like="${g.key}" aria-pressed="${liked.includes(g.key)}">♥ ${g.likes + (liked.includes(g.key) ? 1 : 0)}</button><a class="btn sm" href="constructor.html?${g.tpl ? `template=${g.tpl.id}&product=${g.pid}&color=${g.color}` : `copy=${g.key}`}">${T('Ishlatish','Использовать')}</a></div></div>`).join('')}</div>`;
    paintMocks(root, pv);
    $$('[data-like]', root).forEach(b => b.onclick = () => { const k = b.dataset.like; if (!me()) return toast(errorText('login_required'));
      api('profile/list', {key: 'liked', value: liked.includes(k) ? liked.filter(x => x !== k) : [...liked, k]}).then(r => r && draw()); });
  };
  draw();
});
