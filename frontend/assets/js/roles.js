/* Rollarning alohida bosh oynalari, brend bo'limlari, profil, admin vositalari */
const tile = (href, glyph, title, text) => `<a class="tile" href="${href}"><i>${icon(glyph)}</i><b>${title}</b><span>${text}</span></a>`;
const hello = (user, text, actions) => `<section class="banner role-${user.role}"><div><h1>${T('Salom','Здравствуйте')}, ${esc(user.name)}</h1><p>${text}</p><div class="row">${actions.map(([h, n], i) => `<a class="btn ${i ? 'ghost' : 'amber'}" href="${h}">${n}</a>`).join('')}</div></div></section>`;
const orderRows = list => list.map(o => `<div class="row between line-row"><a href="${me().role === 'print' || me().role === 'admin' ? 'production.html' : 'order.html?id=' + o.id}">${o.id}</a><span class="muted small">${o.items.map(i => L(product(i.pid).n) + ' × ' + i.qty).join(', ')}</span>${statusTag(o.status)}</div>`).join('') || `<p class="muted">${T('Buyurtma yo\'q','Заказов нет')}</p>`;
const dueOf = o => o.created + Math.max(...o.items.map(i => product(i.pid).days)) * 864e5;
const productStrip = list => `<div class="grid">${list.map(productCard).join('')}</div>`;

PAGES.home = () => page({roles: ['user','brand','print','admin']}, (root, user) => {
  const mine = orders().filter(o => user.role === 'admin' || (user.role === 'print' ? o.printer === user.id : o.owner === user.id));
  const open = mine.filter(o => !['done','cancel','return'].includes(o.status));
  if (user.role === 'user') {
    const draft = store.get('draft'), hasDraft = draft && Object.values(draft.sides || {}).some(s => s.length);
    root.innerHTML = hello(user, T('Bugun nima yaratamiz?','Что создадим сегодня?'), [['constructor.html?product=oversize', T('Yangi dizayn','Новый дизайн')], ['ideas.html', T('G\'oya kerak','Нужна идея')]]) +
      `<div class="tiles">${tile('catalog.html','shop',T('Katalog','Каталог'),`${visible().length} ${T('xil mahsulot','видов товаров')}`)}${tile(hasDraft ? 'constructor.html' : 'library.html','brush',hasDraft ? T('Qoralamani davom ettirish','Продолжить черновик') : T('Shablondan boshlash','Начать с шаблона'),hasDraft ? L(product(draft.pid).n) : `${TEMPLATES.length} ${T('ta shablon','шаблонов')}`)}${tile('orders.html','box',T('Faol buyurtmalar','Активные заказы'),open.length)}${tile('favorites.html','heart',T('Sevimlilar','Избранное'),store.get('favs', []).length + store.get('liked', []).length)}</div>
      <div class="two section"><div class="panel"><h3>${T('So\'nggi buyurtmalar','Последние заказы')}</h3>${orderRows(mine.slice(0,4))}</div><div class="panel"><h3>${T('Bonus ballar','Бонусные баллы')}</h3><p class="big">${Math.round(mine.filter(o => o.status === 'done').reduce((s,o) => s + o.total, 0) / 1000)}</p><p class="muted">${T('Yetkazilgan har 1000 so\'m uchun 1 ball.','1 балл за каждые 1000 сум доставленных заказов.')}</p></div></div>
      <section class="section"><h2>${T('Sizga tavsiya','Рекомендуем')}</h2>${productStrip(['oversize','hoodie','mug','bag','backpack','cap'].map(product).filter(p => !p.hidden))}</section>`;
  }
  if (user.role === 'brand') {
    const cols = store.get('collections', []).filter(c => c.owner === user.id);
    root.innerHTML = hello(user, T('Kolleksiyalaringizni yarating va kichik partiyalarda ishlab chiqaring.','Создавайте коллекции и выпускайте малые партии.'), [['bulk.html', T('Ulgurji buyurtma berish','Сделать оптовый заказ')], [`store.html?brand=${user.id}`, T('Do\'konimni ko\'rish','Мой магазин')]]) +
      `<div class="tiles">${tile('collections.html','folder',T('Kolleksiyalar','Коллекции'),cols.length)}${tile('designs.html','palette',T('Dizaynlar','Дизайны'),store.get('designs', []).filter(d => d.owner === user.id).length)}${tile('orders.html','box',T('Ishlab chiqarishda','В работе'),open.length)}${tile('brand.html','chart',T('Umumiy xarajat','Расходы'),money(mine.filter(o => !['await','cancel','return'].includes(o.status)).reduce((s,o) => s + o.total, 0)))}</div>
      <div class="two section"><div class="panel"><h3>${T('Partiyalar holati','Статус партий')}</h3>${orderRows(mine.slice(0,5))}</div><div class="panel"><h3>${T('Ulgurji chegirmalar','Оптовые скидки')}</h3><div class="table"><table>${[[10,rules().bulk10],[50,rules().bulk50],[100,rules().bulk100]].map(([q,r]) => `<tr><td>${q}+ ${T('dona','шт.')}</td><td><b>−${r}%</b></td></tr>`).join('')}</table></div></div></div>
      <section class="section"><h2>${T('Brendlar ko\'p tanlaydi','Бренды выбирают')}</h2>${productStrip(['oversize','hoodie','bag','cap'].map(product))}</section>`;
  }
  if (user.role === 'print') {
    const fresh = mine.filter(o => o.status === 'sent'), late = open.filter(o => dueOf(o) < Date.now());
    root.innerHTML = hello(user, T(`Qabul qilish kutayotgan buyurtmalar: ${fresh.length} ta.`, `Новых заказов: ${fresh.length}.`, `Orders waiting for you: ${fresh.length}.`), [['production.html', T('Buyurtmalarni ochish','Открыть заказы')], ['calendar.html', T('Taqvim','Календарь')]]) +
      `<div class="tiles">${tile('production.html','inbox',T('Yangi','Новые'),fresh.length)}${tile('production.html','factory',T('Ishlab chiqarilmoqda','В производстве'),mine.filter(o => ['making','qc'].includes(o.status)).length)}${tile('calendar.html','clock',T('Muddati o\'tgan','Просрочено'),late.length)}${tile('reviews.html','star',T('Reyting','Рейтинг'),ratingOf(reviews().filter(r => r.printer === user.id)))}</div>
      <div class="two section"><div class="panel"><h3>${T('Navbat','Очередь')}</h3>${orderRows(open.slice(0,6))}</div><div class="panel"><h3>${T('So\'nggi sharhlar','Последние отзывы')}</h3>${reviews().filter(r => r.printer === user.id).slice(-3).map(reviewCard).join('')}</div></div>`;
  }
  if (user.role === 'admin') {
    const users = store.get('users', []), pending = users.filter(u => u.role === 'print' && !u.approved), issues = mine.filter(o => ['problem','return'].includes(o.status));
    root.innerHTML = hello(user, T('Platforma holati bir joyda.','Состояние платформы в одном месте.'), [['admin.html', T('Admin panelni ochish','Открыть админ-панель')], ['reviews.html', T('Sharhlarni ko\'rish','Отзывы')]]) +
      `<div class="tiles">${tile('admin.html','users',T('Foydalanuvchilar','Пользователи'),users.length)}${tile('admin.html','factory',T('Tasdiq kutayotgan bosmaxona','Типографии на проверке'),pending.length)}${tile('production.html','box',T('Faol buyurtmalar','Активные заказы'),open.length)}${tile('admin.html','alert',T('Nizolar','Споры'),issues.length)}</div>
      <div class="two section"><div class="panel"><h3>${T('E\'tibor talab qiladi','Требует внимания')}</h3>${pending.map(u => `<div class="row between line-row"><span>${esc(u.name)}</span><a class="btn sm" href="admin.html?tab=shops">${T('Ko\'rib chiqish','Проверить')}</a></div>`).join('')}${orderRows(issues)}</div><div class="panel"><h3>${T('Harakatlar jurnali','Журнал действий')}</h3>${store.get('log', []).slice(0,6).map(l => `<p class="small">${esc(l.text)}<br><span class="muted">${esc(l.who)}, ${when(l.at)}</span></p>`).join('') || `<p class="muted">${T('Hozircha yo\'q.','Пока нет.')}</p>`}</div></div>`;
  }
  paintMocks(root);
});

PAGES.favorites = () => page({roles: ['user','brand']}, root => {
  const favs = store.get('favs', []), list = visible().filter(p => favs.includes(p.id)), liked = galleryItems().filter(g => store.get('liked', []).includes(g.key));
  root.innerHTML = `<h1>${T('Sevimlilar','Избранное')}</h1><h2>${T('Mahsulotlar','Товары')}</h2>${list.length ? productStrip(list) : emptyBox(T('Mahsulot sahifasidagi ♥ tugmasini bosing.','Нажмите ♥ на странице товара.'), 'catalog.html', T('Katalog','Каталог'))}<h2 class="section">${T('Yoqqan dizaynlar','Понравившиеся дизайны')}</h2>${liked.map(g => `<a class="tag" href="gallery.html">♥ ${esc(g.name)}</a> `).join('') || `<p class="muted">${T('Galereyadan tanlang','Выберите в галерее')}</p>`}`;
  paintMocks(root);
});

const PERMS = [['design','Dizayn','Дизайн'],['order','Buyurtma','Заказы']];
PAGES.brand = () => page({roles: ['brand']}, (root, user) => {
  const draw = () => {
    const list = orders().filter(o => o.owner === user.id && inPeriod(o)), team = store.get('team', []);
    const units = list.reduce((s,o) => s + o.items.reduce((a,i) => a + i.qty, 0), 0), spent = list.filter(o => !['await','cancel','return'].includes(o.status)).reduce((s,o) => s + o.total, 0);
    const months = [5,4,3,2,1,0].map(n => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - n); return [String(d.getMonth() + 1).padStart(2,'0'), orders().filter(o => o.owner === user.id && new Date(o.created).getMonth() === d.getMonth()).reduce((s,o) => s + o.total, 0)]; });
    root.innerHTML = `<div class="row between"><h1>${T('Brend dashboardi','Дашборд бренда')}</h1>${reportButtons}</div>
      ${statCards([[T('Partiyalar','Партии'), list.length],[T('Ishlab chiqarilgan dona','Штук заказано'), units],[T('Umumiy xarajat','Расходы'), money(spent)],[T('Bir dona o\'rtacha','Средняя цена штуки'), units ? money(spent / units) : '—']])}
      <div class="two section">${chartBars(T('Oylar bo\'yicha xarajat','Расходы по месяцам'), months)}${chartBars(T('Mahsulotlar (dona)','Товары (шт.)'), byProduct(list))}</div>
      ${user.staff ? '' : `<div class="panel section"><h3>${T('Jamoa','Команда')}</h3><p class="muted small">${T('Xodim o\'z telefoni va paroli bilan kiradi va brend nomidan ishlaydi.','Сотрудник входит по своему телефону и паролю и работает от имени бренда.')}</p><div class="table"><table><tr><th>${T('Xodim','Сотрудник')}</th><th>${T('Telefon','Телефон')}</th><th>${T('Ruxsatlar','Права')}</th><th></th></tr>${team.map(m => `<tr><td>${esc(m.name)}<br><span class="muted small">${esc(m.job)}</span></td><td>${esc(m.phone)}</td><td>${PERMS.map(([k,u,r]) => `<label class="check"><input type="checkbox" data-perm="${m.id}" value="${k}" ${m.perms.includes(k) ? 'checked' : ''}>${T(u,r)}</label>`).join('')}</td><td><button class="btn line sm" data-rm="${m.id}">${T('O\'chirish','Удалить')}</button></td></tr>`).join('')}</table></div>
      <form class="row" id="team" style="margin-top:10px"><input name="name" required placeholder="${T('Ism','Имя')}" style="max-width:180px"><input name="phone" required placeholder="+998901234567" pattern="\\+998[0-9]{9}" style="max-width:170px"><input name="pass" type="password" required minlength="8" placeholder="${T('Parol','Пароль')}" autocomplete="new-password" style="max-width:160px"><input name="job" placeholder="${T('Lavozim','Должность')}" style="max-width:150px">${PERMS.map(([k,u,r]) => `<label class="check"><input type="checkbox" name="perms" value="${k}" ${k === 'design' ? 'checked' : ''}>${T(u,r)}</label>`).join('')}<button class="btn sm">${T('Xodim qo\'shish','Добавить')}</button></form></div>`}`;
    const send = async (action, body) => { if (await api('team/' + action, body)) draw(); };
    $('#team') && ($('#team').onsubmit = e => { e.preventDefault(); const data = new FormData(e.target); send('add', {...Object.fromEntries(data), perms: data.getAll('perms')}); });
    $$('[data-perm]').forEach(c => c.onchange = () => send('update', {id: c.dataset.perm, perms: $$(`[data-perm="${c.dataset.perm}"]:checked`).map(x => x.value)}));
    $$('[data-rm]').forEach(b => b.onclick = () => confirm(T('Xodim o\'chirilsinmi?','Удалить сотрудника?')) && send('remove', {id: b.dataset.rm}));
    bindReport('brend.csv', [['ID','Status','Sum'], ...list.map(o => [o.id, statusName(o.status), o.total])], draw);
  };
  draw();
});

PAGES.collections = () => page({roles: ['brand']}, (root, user) => {
  const draw = () => {
    const all = store.get('collections', []), list = all.filter(c => c.owner === user.id);
    root.innerHTML = `<h1>${T('Kolleksiyalar','Коллекции')}</h1><form class="panel row" id="new"><input name="name" required maxlength="40" placeholder="${T('Kolleksiya nomi','Название коллекции')}" style="max-width:280px"><button class="btn">${T('Yaratish','Создать')}</button></form>
      ${list.map(c => `<div class="panel section"><div class="row between"><h2>${esc(c.name)}</h2><div class="row"><select data-add="${c.id}" style="width:auto"><option value="">${T('Mahsulot qo\'shish','Добавить товар')}</option>${visible().map(p => `<option value="${p.id}">${L(p.n)}</option>`).join('')}</select><button class="btn line sm" data-del="${c.id}">${T('Kolleksiyani o\'chirish','Удалить коллекцию')}</button></div></div>${productStrip(c.pids.map(product))}</div>`).join('') || emptyBox(T('Hali kolleksiya yo\'q.','Коллекций пока нет.'))}`;
    paintMocks(root);
    const send = async (action, body) => { if (await api('collections/' + action, body)) draw(); };
    $('#new').onsubmit = e => { e.preventDefault(); send('save', {name: e.target.name.value}); };
    $$('[data-add]').forEach(s => s.onchange = () => { const c = all.find(c => c.id === s.dataset.add); s.value && send('save', {id: c.id, pids: [...new Set([...c.pids, s.value])]}); });
    $$('[data-del]').forEach(b => b.onclick = () => confirm(T('Kolleksiya o\'chirilsinmi?','Удалить коллекцию?')) && send('delete', {id: b.dataset.del}));
  };
  draw();
});

PAGES.bulk = () => page({roles: ['brand']}, root => {
  const designs = store.get('designs', []).filter(d => d.owner === me().id);
  root.innerHTML = `<h1>${T('Ulgurji buyurtma','Оптовый заказ')}</h1><div class="side right"><form class="panel" id="f">
    <label class="f">${T('Dizayn','Дизайн')}<select name="design"><option value="">${T('Tanlang','Выберите')}</option>${designs.map(d => `<option value="${d.id}">${esc(d.name)} (${L(product(d.pid).n)})</option>`).join('')}</select></label>
    ${designs.length ? '' : `<p class="note">${T('Avval konstruktorda dizayn yaratib, saqlang.','Сначала создайте и сохраните дизайн.')} <a href="constructor.html">${T('Konstruktorni ochish','Открыть конструктор')}</a></p>`}
    <div id="sizes"></div></form><div class="panel" id="sum"></div></div>`;
  const f = $('#f');
  const calc = () => {
    const d = designs.find(x => x.id === f.design.value);
    if (!d) return $('#sum').innerHTML = `<p class="muted">${T('Dizayn tanlansa, narx hisoblanadi.','Выберите дизайн для расчёта.')}</p>`;
    const qty = $$('[data-size]').reduce((s,i) => s + (parseInt(i.value) || 0), 0), zones = Object.keys(d.sides).filter(k => d.sides[k].length), unit = unitPrice(d.pid, zones), r = bulkRate(qty);
    $('#sum').innerHTML = `<p class="big">${money(unit * qty * (1 - r))}</p><p>${qty} ${T('dona','шт.')} × ${money(unit)}${r ? `, ${T('chegirma','скидка')} ${Math.round(r*100)}%` : ''}</p><button class="btn amber block" id="go" ${qty ? '' : 'disabled'}>${T('Savatchaga qo\'shish','В корзину')}</button>`;
    $('#go').onclick = () => addToCart({pid: d.pid, color: d.color, ...bySize($$('[data-size]')), price: unit, previews: d.previews, sides: d.sides});
  };
  f.design.onchange = () => {
    const d = designs.find(x => x.id === f.design.value);
    $('#sizes').innerHTML = d ? `<h3>${T('O\'lchamlar bo\'yicha miqdor','Количество по размерам')}</h3><div class="grid small-cards">${product(d.pid).sizes.map(s => `<label class="f">${s}<input type="number" min="0" value="0" data-size="${s}"></label>`).join('')}</div>` : '';
    $$('[data-size]').forEach(i => i.oninput = calc); calc();
  };
  f.onsubmit = e => e.preventDefault(); calc();
});

PAGES.calendar = () => page({roles: ['print','admin']}, (root, user) => {
  const list = orders().filter(o => (user.role === 'admin' || o.printer === user.id) && !['await','done','cancel','return','shipped'].includes(o.status));
  const start = new Date(); start.setHours(0,0,0,0); start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  root.innerHTML = `<h1>${T('Muddatlar taqvimi','Календарь сроков')}</h1><p class="muted">${T('Uch haftalik reja. Kechikkanlar qizil rangda.','План на три недели. Просроченные выделены красным.')}</p><div class="cal">${Array.from({length: 21}, (_,n) => { const d = new Date(+start + n * 864e5); return `<div class="${d.toDateString() === new Date().toDateString() ? 'today' : ''}"><b>${d.toLocaleDateString(locale(), {day: '2-digit', month: '2-digit'})}</b>${list.filter(o => new Date(dueOf(o)).toDateString() === d.toDateString()).map(o => `<a class="tag ${dueOf(o) < Date.now() ? 'bad' : ''}" href="production.html">${o.id}</a>`).join('')}</div>`; }).join('')}</div>`;
});

/* kuchaytirilgan profil */
PAGES.profile = () => page({roles: ['user','brand','print','admin']}, (root, first) => {
  let tab = 'info';
  const draw = () => {
    const user = me();
    const TABS = [['info',T('Shaxsiy ma\'lumot','Личные данные')],['security',T('Xavfsizlik','Безопасность')],['notify',T('Bildirishnomalar','Уведомления')],['view',T('Ko\'rinish','Внешний вид')],['data',T('Ma\'lumotlarim','Мои данные')]];
    if (['user','brand'].includes(user.role) && !user.staff) TABS.splice(1, 0, ['addr', T('Manzillar','Адреса')]);
    if (['brand','print'].includes(user.role) && !user.staff) TABS.splice(1, 0, ['biz', user.role === 'brand' ? T('Brend profili','Профиль бренда') : T('Ishlab chiqarish imkoniyatlari','Возможности производства')]);
    const field = (name, label, value = '', attrs = '') => `<label class="f">${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
    const chan = store.get('channels', ['site','tg']), addr = store.get('addr_' + user.id, []);
    const save = `<button class="btn">${T('Saqlash','Сохранить')}</button>`;
    const body = {
      info: `<div class="row" style="margin-bottom:14px">${avatar(user).replace('class="ava"','class="ava xl"')}<label class="f" style="margin:0">${T('Profil rasmi','Фото профиля')}<input type="file" id="ava" accept="image/png,image/jpeg"></label></div>${field('name',T('Ism','Имя'),user.name,'required')}${field('phone',T('Telefon','Телефон'),user.phone,'disabled')}${field('email','Email',user.email,'type="email" required')}${field('city',T('Shahar','Город'),user.city)}<label class="f">${T('O\'zingiz haqingizda','О себе')}<textarea name="bio" rows="3">${esc(user.bio || '')}</textarea></label>${save}`,
      biz: user.role === 'brand' ? field('brand',T('Brend nomi','Название бренда'),user.brand || user.name) + field('about',T('Tavsif','Описание'),user.about) + field('social',T('Ijtimoiy tarmoqlar','Соцсети'),user.social) + field('stir',T('STIR','ИНН'),user.stir) + save
        : field('address',T('Manzil','Адрес'),user.address) + `<label class="f">${T('Hudud','Регион')}<select name="region">${REGIONS.map(r => `<option ${r === user.region ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select></label>` + field('methods',T('Chop etish usullari','Методы печати'),user.methods || 'DTF, Sublimatsiya') + field('capacity',T('Kunlik quvvat (dona)','Мощность в день (шт.)'),user.capacity || 200,'type="number"') + field('hours',T('Ish vaqti','Часы работы'),user.hours || '09:00–18:00') + `<label class="check"><input type="checkbox" name="pickup" ${user.pickup !== '' ? 'checked' : ''}>${T('Punktdan olib ketish mumkin','Самовывоз доступен')}</label>` + save,
      addr: `${addr.map((a,i) => `<div class="row between line-row"><span>${esc(a)}</span><button type="button" class="btn line sm" data-rm="${i}">${T('O\'chirish','Удалить')}</button></div>`).join('')}${field('newaddr',T('Yangi manzil','Новый адрес'),'','required')}<button class="btn">${T('Manzil qo\'shish','Добавить адрес')}</button>`,
      security: field('old',T('Joriy parol','Текущий пароль'),'','type="password" required') + field('pass',T('Yangi parol (8+ belgi, harf va raqam)','Новый пароль (8+, буквы и цифры)'),'','type="password" required pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,}"') + `<button class="btn">${T('Parolni almashtirish','Сменить пароль')}</button>`,
      notify: `<p class="muted small">${T('Saytdagi bildirishnomalar doim keladi. Telegram uchun botda raqamingizni ulashing.','Уведомления на сайте приходят всегда. Для Telegram поделитесь номером в боте.')} ${STATE.bot ? `<a href="https://t.me/${esc(STATE.bot)}" target="_blank" rel="noopener">@${esc(STATE.bot)}</a>` : ''}</p><h3>${T('Kanallar','Каналы')}</h3>${[['tg','Telegram']].map(([v,n]) => `<label class="check"><input type="checkbox" name="ch" value="${v}" ${chan.includes(v) ? 'checked' : ''}>${n}</label>`).join('')}${save}`,
      view: `<label class="f">${T('Mavzu','Тема')}<select id="th"><option value="light">${T('Yorug\'','Светлая')}</option><option value="dark">${T('Qorong\'i','Тёмная')}</option></select></label><label class="f">${T('Til','Язык')}<select id="lg"><option value="uz">O‘zbekcha</option><option value="ru">Русский</option><option value="en">English</option></select></label>`,
      data: `<p>${T('Profil va buyurtmalaringizni fayl sifatida yuklab oling.','Скачайте профиль и заказы файлом.')}</p><div class="row"><button type="button" class="btn line" id="dl">${T('Yuklab olish (JSON)','Скачать (JSON)')}</button>${user.role === 'admin' || user.staff ? '' : `<button type="button" class="btn line err" id="rm">${T('Hisobni o\'chirish','Удалить аккаунт')}</button>`}</div>`
    }[tab];
    const done = [user.name, user.email, user.avatar, user.city, user.bio].filter(Boolean).length * 20;
    root.innerHTML = `<h1>${T('Profil va sozlamalar','Профиль и настройки')}</h1><div class="row" style="margin-bottom:14px">${TABS.map(([k,n]) => `<button class="chip" data-t="${k}" aria-pressed="${k === tab}">${n}</button>`).join('')}</div>
      <div class="side right"><form class="panel" id="f">${body}</form><div class="panel"><h3>${L(ROLE_NAME[user.role])}</h3><p class="small muted">${esc(user.email)}</p><p>${T('Profil to\'ldirilgan','Профиль заполнен')}: <b>${done}%</b></p><div class="meter"><i style="width:${done}%"></i></div><p style="margin-top:16px"><button class="btn line block" id="out">${T('Chiqish','Выйти')}</button></p></div></div>`;
    $$('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
    $('#out').onclick = async () => { if (await api('auth/logout')) location.href = 'index.html'; };
    const done_ = r => { if (r) { toast(T('Saqlandi','Сохранено')); draw(); } };
    const list = (key, value) => api('profile/list', {key, value});
    $('#f').onsubmit = async e => {
      e.preventDefault();
      const data = new FormData(e.target), d = Object.fromEntries(data);
      if (tab === 'security') done_(await api('profile/password', d));
      else if (tab === 'notify') done_(await list('channels', data.getAll('ch')));
      else if (tab === 'addr') done_(await list('addresses', [...addr, d.newaddr]));
      else done_(await api('profile/update', tab === 'biz' && user.role === 'print' ? {pickup: d.pickup ? 'on' : '', ...d} : d));
    };
    $$('[data-rm]').forEach(b => b.onclick = () => api('profile/list', {key: 'addresses', value: addr.filter((_,i) => i !== +b.dataset.rm)}).then(draw));
    $('#ava') && ($('#ava').onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      const img = await loadImage(URL.createObjectURL(file)); if (!img) return toast(T('Faylni ochib bo\'lmadi','Не удалось открыть файл'));
      const c = document.createElement('canvas'), s = Math.min(img.width, img.height); c.width = c.height = 160;
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 160, 160);
      if (await api('profile/update', {avatar: c.toDataURL('image/jpeg', .85)})) location.reload();
    });
    if ($('#th')) { $('#th').value = document.documentElement.dataset.theme; $('#th').onchange = e => setTheme(e.target.value); $('#lg').value = LANG; $('#lg').onchange = e => { localStorage.setItem('pd_lang', e.target.value); location.reload(); }; }
    $('#dl') && ($('#dl').onclick = () => { downloadText('printdesign-data.json', JSON.stringify({profile: user, orders: orders().filter(o => o.owner === user.id), designs: store.get('designs', []).filter(d => d.owner === user.id)}, null, 2), 'application/json'); });
    $('#rm') && ($('#rm').onclick = () => { if (!confirm(T('Hisob butunlay o\'chiriladi. Davom etasizmi?','Аккаунт будет удалён. Продолжить?'))) return; api('profile/delete').then(r => r && (location.href = 'index.html')); });
  };
  draw();
});

/* admin: katalog va narx qoidalari */
function adminCatalog() {
  return `<form class="panel" id="addP"><h3>${T('Yangi mahsulot qo\'shish','Добавить товар')}</h3><div class="row"><input name="name" required placeholder="${T('Nomi','Название')}" style="max-width:220px"><input name="price" type="number" min="1000" required placeholder="${T('Narx','Цена')}" style="max-width:140px"><select name="base" style="width:auto">${PRODUCTS.filter(p => !p.id.startsWith('x') || p.id.length < 6).map(p => `<option value="${p.id}">${T('Asos','Основа')}: ${L(p.n)}</option>`).join('')}</select><button class="btn">${T('Qo\'shish','Добавить')}</button></div></form>
    <div class="panel table"><table><tr><th>${T('Mahsulot','Товар')}</th><th>${T('Narx','Цена')}</th><th>${T('Zonalar','Зоны')}</th><th>${T('Katalogda','В каталоге')}</th></tr>${PRODUCTS.map(p => `<tr><td>${esc(L(p.n))}</td><td><input type="number" min="1000" value="${p.price}" data-price="${p.id}" style="width:130px"></td><td>${Object.values(p.zones).map(z => L(z.name)).join(', ')}</td><td><input type="checkbox" data-vis="${p.id}" ${p.hidden ? '' : 'checked'} aria-label="${T('Katalogda','В каталоге')}"></td></tr>`).join('')}</table></div>`;
}
function adminPrices() {
  const r = rules();
  return `<form class="panel" id="rules" style="max-width:560px">${[['zoneFee',T('Bir zona uchun chop narxi','Цена печати за зону')],['cm2',T('Har 1 sm² uchun','За 1 см²')],['bulk10',T('10+ dona chegirma, %','Скидка 10+, %')],['bulk50',T('50+ dona chegirma, %','Скидка 50+, %')],['bulk100',T('100+ dona chegirma, %','Скидка 100+, %')],['commission',T('Platforma komissiyasi, %','Комиссия платформы, %')]].map(([k,n]) => `<label class="f">${n}<input type="number" min="0" name="${k}" value="${r[k]}" required></label>`).join('')}<label class="f">${T('Promokodlar (KOD:foiz, vergul bilan)','Промокоды (КОД:процент, через запятую)')}<input name="promos" value="${esc(Object.entries(r.promos).map(([k,v]) => k + ':' + v).join(', '))}"></label><button class="btn">${T('Saqlash','Сохранить')}</button></form>`;
}
function bindAdmin(redraw) {
  const set = (key, value) => api('admin/setting', {key, value});
  const over = (id, props) => { const o = store.get('overrides', {}); set('overrides', {...o, [id]: {...o[id], ...props}}).then(r => r && toast(T('Saqlandi','Сохранено'))); };
  $$('[data-price]').forEach(i => i.onchange = () => over(i.dataset.price, {price: Math.max(1000, +i.value)}));
  $$('[data-vis]').forEach(i => i.onchange = () => over(i.dataset.vis, {hidden: !i.checked}));
  $('#addP') && ($('#addP').onsubmit = async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), c = {id: 'x' + uid(), name: d.name, price: +d.price, base: d.base};
    if (await set('custom_products', [...store.get('custom_products', []), c])) redraw();
  });
  $('#rules') && ($('#rules').onsubmit = e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
    const promos = Object.fromEntries(d.promos.split(',').map(x => x.split(':').map(s => s.trim())).filter(([k,v]) => k && +v > 0).map(([k,v]) => [k.toUpperCase(), Math.min(90, +v)]));
    set('rules', {...Object.fromEntries(Object.entries(d).map(([k,v]) => [k, +v])), promos}).then(r => r && toast(T('Saqlandi','Сохранено')));
  });
}

/* admin: stiker, shablon va shrift qo'shish */
function adminContent() {
  const c = store.get('content', {});
  const chips = (kind, list) => (list || []).map((x, i) => `<span class="tag">${x.src && kind === 'stickers' ? `<img src="${esc(x.src)}" alt="" style="height:24px;vertical-align:middle"> ` : ''}${esc(x.name)} <button class="btn line sm" data-drop="${kind}:${i}" aria-label="${T('O\'chirish','Удалить')}">×</button></span>`).join(' ') || `<span class="muted small">${T('Hali qo\'shilmagan','Пока нет')}</span>`;
  const stickerOptions = STICKERS.filter(s => !s.custom).map((s, i) => `<option value="${i}">${esc(s.n)}</option>`).join('');
  return `<form class="panel" id="addSticker"><h3>${T('Stikerlar','Стикеры')} (${STICKERS.length})</h3><p>${chips('stickers', c.stickers)}</p><div class="row"><input name="name" required maxlength="40" placeholder="${T('Nomi','Название')}" style="max-width:180px"><select name="cat" style="width:auto">${Object.entries(STICKER_CATS).map(([k,v]) => `<option value="${k}">${L(v)}</option>`).join('')}</select><input type="file" name="file" accept="image/png,image/jpeg" required><button class="btn sm">${T('Qo\'shish','Добавить')}</button></div></form>
  <form class="panel" id="addTpl"><h3>${T('Shablonlar','Шаблоны')} (${TEMPLATES.length})</h3><p>${chips('templates', c.templates)}</p><div class="row"><input name="name" required maxlength="40" placeholder="${T('Nomi','Название')}" style="max-width:170px"><input name="top" maxlength="20" placeholder="${T('Yuqori yozuv','Верхняя надпись')}" style="max-width:170px"><select name="sticker" style="width:auto">${stickerOptions}</select><input name="bottom" maxlength="20" placeholder="${T('Pastki yozuv','Нижняя надпись')}" style="max-width:170px"><input type="color" name="fill" style="width:64px" value="#5B3DF5" aria-label="${T('Rang','Цвет')}"><button class="btn sm">${T('Qo\'shish','Добавить')}</button></div></form>
  <form class="panel" id="addFont"><h3>${T('Shriftlar','Шрифты')}</h3><p>${chips('fonts', c.fonts)}</p><div class="row"><input name="name" required maxlength="30" pattern="[A-Za-z0-9 ]+" placeholder="${T('Nomi (lotin)','Название (латиницей)')}" style="max-width:200px"><input type="file" name="file" accept=".woff2,.woff,.ttf,.otf" required><button class="btn sm">${T('Qo\'shish','Добавить')}</button></div></form>`;
}
function bindContent(redraw) {
  const content = () => ({stickers: [], templates: [], fonts: [], ...store.get('content', {})});
  const save = async value => { if (await api('admin/setting', {key: 'content', value})) { await loadFonts(); redraw(); } };
  const add = (kind, item) => save({...content(), [kind]: [...content()[kind], {id: 'c' + uid(), ...item}]});
  $('#addSticker').onsubmit = async e => {
    e.preventDefault(); const f = e.target, file = f.file.files[0];
    const img = await loadImage(await readDataURL(file)); if (!img) return toast(T('Faylni ochib bo\'lmadi','Не удалось открыть файл'));
    const k = Math.min(1, 600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    add('stickers', {name: f.elements.name.value, cat: f.cat.value, src: c.toDataURL('image/png')});
  };
  $('#addTpl').onsubmit = e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
    add('templates', {name: d.name, items: [d.top && {text: d.top, y: .18, size: .17, fill: d.fill}, {sticker: +d.sticker, y: .52, size: .5}, d.bottom && {text: d.bottom, y: .85, size: .13, fill: d.fill}].filter(Boolean)});
  };
  $('#addFont').onsubmit = async e => {
    e.preventDefault(); const f = e.target;
    add('fonts', {name: f.elements.name.value, src: await readDataURL(f.file.files[0])});
  };
  $$('[data-drop]').forEach(b => b.onclick = () => { const [kind, i] = b.dataset.drop.split(':'), c = content(); c[kind] = c[kind].filter((_, n) => n !== +i); save(c); });
}
