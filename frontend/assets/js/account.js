/* Kabinet, xabarlar, profil, bosmaxona va admin panellari */
const statCards = list => `<div class="stats">${list.map(([label, val]) => `<div class="panel stat"><span class="muted small">${label}</span><b>${val}</b></div>`).join('')}</div>`;
const chartBars = (title, data) => { const max = Math.max(1, ...data.map(d => d[1])); return `<div class="panel"><h3>${title}</h3><div class="bars">${data.map(([n,v]) => `<div title="${n}: ${v}"><span>${v > 999 ? Math.round(v/1000) + 'k' : v}</span><i style="height:${v / max * 70}%"></i><span>${n}</span></div>`).join('')}</div></div>`; };
const csv = (name, rows) => downloadText(name, '﻿' + rows.map(r => r.map(v => `"${String(v).replace(/^([=+\-@])/, "'$1").replace(/"/g,'""')}"`).join(';')).join('\n'), 'text/csv;charset=utf-8');
const reportButtons = `<div class="row no-print"><button class="btn line sm" id="csv">Excel (CSV)</button><button class="btn line sm" onclick="print()">PDF</button><select id="period" style="width:auto" aria-label="${T('Davr','Период')}"><option value="3650">${T('Butun davr','Всё время')}</option><option value="7">${T('7 kun','7 дней')}</option><option value="30">${T('30 kun','30 дней')}</option></select></div>`;
const inPeriod = o => o.created >= Date.now() - (store.get('period', 3650)) * 864e5;
const bindReport = (name, rows, redraw) => { $('#csv').onclick = () => csv(name, rows); $('#period').value = store.get('period', 3650); $('#period').onchange = e => { store.set('period', +e.target.value); redraw(); }; };
const byProduct = list => Object.entries(list.flatMap(o => o.items).reduce((m, i) => (m[i.pid] = (m[i.pid] || 0) + i.qty, m), {})).sort((a,b) => b[1]-a[1]).map(([k,v]) => [L(product(k).n), v]);

PAGES.designs = () => page({roles: ['user','brand'], active: 'designs'}, (root, user) => {
  const draw = () => {
    const list = store.get('designs', []).filter(d => d.owner === user.id), files = store.get('files', []);
    root.innerHTML = `<div class="row between"><h1>${T('Mening dizaynlarim','Мои дизайны')}</h1><a class="btn amber" href="constructor.html?product=tshirt">${T('Yangi dizayn','Новый дизайн')}</a></div>
    ${list.length ? `<div class="grid">${list.map(d => `<div class="card"><a href="constructor.html?id=${d.id}" class="shot">${mockTag(d.pid, d.color, '', d.id)}</a><b>${esc(d.name)}</b><span class="muted small">${L(product(d.pid).n)}${d.public ? ', ' + T('galereyada','в галерее') : ''}</span><div class="row" style="margin-top:6px"><a class="btn sm" href="constructor.html?id=${d.id}">${T('Ochish','Открыть')}</a><a class="btn line sm" href="constructor.html?copy=${d.id}">${T('Nusxa','Копия')}</a><button class="btn line sm" data-share="${d.id}">${T('Ulashish','Поделиться')}</button><button class="btn line sm" data-del="${d.id}">${T('O\'chirish','Удалить')}</button></div></div>`).join('')}</div>` : emptyBox(T('Hali saqlangan dizayn yo\'q.','Сохранённых дизайнов пока нет.'), 'constructor.html', T('Dizayn yaratish','Создать дизайн'))}
    <h2 class="section">${T('Mening fayllarim','Мои файлы')}</h2><div class="grid small-cards">${files.map(f => `<div class="card"><div class="shot" style="background:#fff"><img src="${f.src}" alt="${esc(f.name)}"></div><span class="small">${esc(f.name)}</span></div>`).join('') || `<p class="muted">${T('Konstruktorda yuklagan rasmlaringiz shu yerda ko\'rinadi.','Здесь появятся изображения из конструктора.')}</p>`}</div>`;
    paintMocks(root, Object.fromEntries(list.map(d => [d.id, d.previews[firstSide(d.pid)]])));
    $$('[data-del]').forEach(b => b.onclick = () => { if (confirm(T('Dizayn o\'chirilsinmi?','Удалить дизайн?'))) { api('designs/delete', {id: b.dataset.del}).then(draw); } });
    $$('[data-share]').forEach(b => b.onclick = () => { const url = new URL('constructor.html?copy=' + b.dataset.share, location.href).href; modal(`<h2>${T('Ulashish havolasi','Ссылка')}</h2><input readonly value="${esc(url)}" onfocus="this.select()"><p class="small muted">${T('Havola ishlashi uchun dizayn galereyaga joylangan bo\'lishi kerak.','Ссылка работает, если дизайн опубликован в галерее.')}</p>`); });
  };
  draw();
});

PAGES.dashboard = () => page({roles: ['user','brand'], active: 'dashboard'}, (root, user) => {
  const draw = () => {
    const list = orders().filter(o => o.owner === user.id && inPeriod(o));
    const spent = list.filter(o => !['await','cancel','return'].includes(o.status)).reduce((s,o) => s + o.total, 0);
    const designsN = store.get('designs', []).filter(d => d.owner === user.id).length;
    const liked = galleryItems().filter(g => store.get('liked', []).includes(g.key));
    root.innerHTML = `<div class="row between"><h1>${T('Salom','Здравствуйте')}, ${esc(user.name)}</h1>${reportButtons}</div>
      ${statCards([[T('Faol buyurtmalar','Активные заказы'), list.filter(o => !['done','cancel','return'].includes(o.status)).length],[T('Jami buyurtmalar','Всего заказов'), list.length],[T('Umumiy xarajat','Расходы'), money(spent)],[T('Saqlangan dizaynlar','Сохранённые дизайны'), designsN]])}
      <div class="two section">${chartBars(T('Eng ko\'p buyurtma qilingan','Чаще всего заказывают'), byProduct(list))}
      <div class="panel"><h3>${T('So\'nggi buyurtmalar','Последние заказы')}</h3>${list.slice(0,4).map(o => `<div class="row between" style="margin:8px 0"><a href="order.html?id=${o.id}">${o.id}</a>${statusTag(o.status)}</div>`).join('') || T('Buyurtma yo\'q','Заказов нет')}<div class="row" style="margin-top:14px"><a href="cart.html">${T('Savatcha','Корзина')}</a><a href="designs.html">${T('Dizaynlarim','Мои дизайны')}</a></div></div></div>
      <div class="panel section"><h3>${T('Sevimli dizaynlar','Избранные дизайны')}</h3>${liked.map(g => `<span class="tag">♥ ${esc(g.name)}</span> `).join('') || `<a href="gallery.html">${T('Galereyadan tanlang','Выберите в галерее')}</a>`}</div>`;
    bindReport('buyurtmalar.csv', [['ID', T('Sana','Дата'), T('Holat','Статус'), T('Summa','Сумма')], ...list.map(o => [o.id, when(o.created), statusName(o.status), o.total])], draw);
  };
  draw();
});

PAGES.messages = () => page({roles: ['user','brand','print','admin'], active: 'messages'}, (root, user) => {
  const mine = () => orders().filter(o => user.role === 'admin' || (user.role === 'print' ? o.printer === user.id : o.owner === user.id));
  let cur = qs.get('order') || mine()[0]?.id;
  const draw = () => {
    const chat = store.get('chat', []).filter(m => m.order === cur), list = mine();
    root.innerHTML = `<h1>${T('Xabarlar','Сообщения')}</h1><div class="side right"><div class="panel">${cur && list.some(o => o.id === cur) ? `<label class="f">${T('Buyurtma','Заказ')}<select id="o">${list.map(o => `<option ${o.id === cur ? 'selected' : ''}>${o.id}</option>`).join('')}</select></label>
      <div style="min-height:220px;max-height:400px;overflow:auto">${chat.map(m => `<div style="margin:8px 0;text-align:${m.from === user.id ? 'right' : 'left'}"><div style="display:inline-block;max-width:80%;text-align:left;background:var(--soft);border-radius:var(--r-m);padding:8px 12px"><b class="small">${esc(m.who)}</b><br>${esc(m.text)}${m.img ? `<br><img src="${m.img}" alt="" style="max-height:160px">` : ''}<div class="muted small">${when(m.at)}</div></div></div>`).join('') || `<p class="muted">${T('Dizayn bo\'yicha savolingizni yozing.','Напишите вопрос по дизайну.')}</p>`}</div>
      <form class="row" id="f"><input name="text" placeholder="${T('Xabar','Сообщение')}" style="flex:1;min-width:160px"><input type="file" id="img" accept="image/*" style="max-width:220px" aria-label="${T('Rasm biriktirish','Прикрепить фото')}"><button class="btn">${T('Yuborish','Отправить')}</button></form>` : emptyBox(T('Chat buyurtma ochilganda boshlanadi.','Чат появится после оформления заказа.'))}</div>
      <div class="panel"><h3>${T('Bildirishnomalar','Уведомления')}</h3>${store.get('notes', []).map(n => `<p class="small">${esc(n.text)}<br><span class="muted">${when(n.at)}</span></p>`).join('') || `<p class="muted small">${T('Hozircha yo\'q.','Пока нет.')}</p>`}</div></div>`;
    $('#o') && ($('#o').onchange = e => { cur = e.target.value; draw(); });
    $('#f') && ($('#f').onsubmit = e => {
      e.preventDefault();
      const text = e.target.text.value.trim(), file = $('#img').files[0];
      const send = async img => { if (!text && !img) return; if (await api('chat/send', {order: cur, text, img})) draw(); };
      if (!file) return send();
      if (file.size > 1048576) return toast(T('Rasm 1 MB dan kichik bo\'lsin','Фото должно быть меньше 1 МБ'));
      const r = new FileReader(); r.onload = () => send(r.result); r.readAsDataURL(file);
    });
  };
  draw();
  live(['chat','notes'], draw);
});

/* saqlangan dizayndan chop etish o'lchamidagi shaffof PNG (300 DPI) */
function printFile(pid, side, objects) {
  const zone = product(pid).zones[side], [x, y, w, h] = zone.rect, mult = zone.cm[0] / 2.54 * 300 / w;
  const canvas = new fabric.StaticCanvas(document.createElement('canvas'), {width: 500, height: 500, enableRetinaScaling: false});
  return document.fonts.ready.then(() => new Promise(res => fabric.util.enlivenObjects(objects, list => {
    list.forEach(o => { o.clipPath = undefined; canvas.add(o); });
    canvas.renderAll();
    res(canvas.toDataURL({left: x, top: y, width: w, height: h, multiplier: mult}));
  })));
}
const jobsFor = user => orders().filter(o => user.role === 'admin' || o.printer === user.id);

PAGES.printshop = () => page({roles: ['print','admin'], active: 'printshop'}, (root, user) => {
  const draw = () => {
    const list = jobsFor(user).filter(inPeriod), done = list.filter(o => ['shipped','done'].includes(o.status));
    const due = o => o.created + Math.max(...o.items.map(i => product(i.pid).days)) * 864e5;
    const active = list.filter(o => ['making','qc'].includes(o.status));
    const methods = Object.entries(list.flatMap(o => o.items).reduce((m,i) => (m[product(i.pid).method] = (m[product(i.pid).method] || 0) + i.qty, m), {}));
    const rating = ratingOf(reviews().filter(r => r.printer === user.id || user.role === 'admin'));
    const bad = list.length ? Math.round(list.filter(o => ['return','problem'].includes(o.status)).length / list.length * 100) : 0;
    root.innerHTML = `<div class="row between"><h1>${T('Bosmaxona dashboardi','Панель типографии')}</h1>${reportButtons}</div>
      ${user.role === 'print' && !user.approved ? `<div class="note">${T('Arizangiz administrator tasdig\'ini kutmoqda.','Заявка ожидает подтверждения администратора.')}</div>` : ''}
      ${statCards([[T('Yangi buyurtmalar','Новые'), list.filter(o => o.status === 'sent').length],[T('Ishlab chiqarilmoqda','В производстве'), active.length],[T('Bugun jo\'natish kerak','Отправить сегодня'), active.filter(o => due(o) < Date.now() + 864e5).length],[T('Daromad (jo\'natilgan)','Доход (отправлено)'), money(done.reduce((s,o) => s+o.total, 0))],[T('Bajarilgan','Выполнено'), done.length],[T('O\'rtacha muddat','Средний срок'), done.length ? (done.reduce((s,o) => s + (o.history.at(-1).at - o.created), 0) / done.length / 864e5).toFixed(1) + ' ' + T('kun','дн.') : '—'],[T('Nuqson / qaytarish','Брак / возвраты'), bad + '%'],[T('Reyting','Рейтинг'), '★ ' + rating]])}
      <div class="two section">${chartBars(T('Chop usullari bo\'yicha yuklama (dona)','Загрузка по методам (шт.)'), methods)}<div class="panel"><h3>${T('Muddatlar','Сроки')}</h3>${active.map(o => `<div class="row between" style="margin:8px 0"><span>${o.id}</span><span class="${due(o) < Date.now() ? 'err' : ''}">${new Date(due(o)).toLocaleDateString(locale())}</span></div>`).join('') || T('Faol ish yo\'q','Нет активных работ')}<a class="btn" href="production.html">${T('Buyurtmalarni ochish','Открыть заказы')}</a></div></div>`;
    bindReport('bosmaxona.csv', [['ID', T('Holat','Статус'), T('Summa','Сумма')], ...list.map(o => [o.id, statusName(o.status), o.total])], draw);
  };
  draw();
});

PAGES.production = () => page({roles: ['print','admin'], active: 'production'}, (root, user) => {
  const NEXT = {sent: ['making','Qabul qilish','Принять'], making: ['qc','Sifat nazoratiga o\'tkazish','На контроль качества'], qc: ['shipped','Jo\'natildi deb belgilash','Отметить отправку'], shipped: ['done','Yetkazildi','Доставлен']};
  const draw = () => {
    const list = jobsFor(user).filter(o => !['await','cancel','return'].includes(o.status));
    root.innerHTML = `<h1>${T('Buyurtmalarni qabul qilish va ishlab chiqarish','Приём и производство заказов')}</h1><input id="q" type="search" placeholder="${T('Buyurtma raqami','Номер заказа')}" style="max-width:280px;margin-bottom:14px">
      ${list.map(o => `<div class="panel job" data-id="${o.id}" style="margin-bottom:12px"><div class="row between"><b>${o.id}</b>${statusTag(o.status)}</div>
        <p class="small">${o.items.map(i => `${L(product(i.pid).n)}, ${L(COLORS.find(c => c.id === i.color).n)}, ${esc(i.size)} × ${i.qty}, ${product(i.pid).method}`).join('<br>')}<br><span class="muted">${esc(o.address)}</span></p>
        <div class="row">${NEXT[o.status] ? `<button class="btn sm" data-next="${o.id}">${T(NEXT[o.status][1], NEXT[o.status][2])}</button>` : ''}<button class="btn line sm" data-files="${o.id}">${T('Fayllar va tech pack','Файлы и tech pack')}</button>${['sent','making'].includes(o.status) ? `<button class="btn line sm" data-problem="${o.id}">${T('Dizaynda muammo','Проблема с дизайном')}</button>` : ''}${o.status === 'sent' ? `<button class="btn line sm" data-reject="${o.id}">${T('Rad etish','Отклонить')}</button>` : ''}<a class="btn line sm" href="messages.html?order=${o.id}">${T('Chat','Чат')}</a></div></div>`).join('') || emptyBox(T('Hozircha buyurtma yo\'q.','Заказов пока нет.'))}`;
    $('#q').oninput = e => $$('.job').forEach(j => j.hidden = !j.dataset.id.toLowerCase().includes(e.target.value.toLowerCase()));
    const find = id => orders().find(o => o.id === id);
    $$('[data-next]').forEach(b => b.onclick = () => {
      const o = find(b.dataset.next), to = NEXT[o.status][0]; let extra = {};
      if (to === 'shipped') { const t = prompt(T('Trek-kodni kiriting','Введите трек-код')); if (!t) return; extra.track = t; }
      api('orders/status', {id: o.id, status: to, note: extra.track}).then(draw);
    });
    $$('[data-problem]').forEach(b => b.onclick = () => { const t = prompt(T('Muammo izohi','Опишите проблему')); if (t) api('orders/status', {id: b.dataset.problem, status: 'problem', note: t}).then(draw); });
    $$('[data-reject]').forEach(b => b.onclick = () => { const t = prompt(T('Rad etish sababi','Причина отказа')); if (t) api('orders/reject', {id: b.dataset.reject, note: t}).then(r => { if (r) { toast(T('Boshqa bosmaxonaga yuborildi','Передано другой типографии')); draw(); } }); });
    $$('[data-files]').forEach(b => b.onclick = () => {
      const o = find(b.dataset.files);
      const pack = o.items.map(i => `${product(i.pid).n[0]} | ${i.color} | ${i.size} | ${i.qty} | ${product(i.pid).method} | ` + Object.values(product(i.pid).zones).map(z => `${z.name[0]} ${z.cm.join('x')} cm`).join(', ')).join('\n');
      const files = o.items.flatMap((i, n) => Object.entries(i.sides || {}).filter(([,objs]) => objs.length).map(([k]) => ({i, k, name: `${o.id}-${n + 1}-${i.pid}-${k}.png`})));
      const d = modal(`<h2>${o.id}: ${T('fayllar','файлы')}</h2>${files.map((f,n) => `<div class="row" style="margin:8px 0">${f.i.previews?.[f.k] ? `<img src="${esc(f.i.previews[f.k])}" alt="" style="width:60px;background:#ddd">` : ''}<span style="flex:1">${esc(f.name)}</span><button class="btn sm" data-f="${n}">PNG 300 DPI</button></div>`).join('')}<button class="btn line sm" id="tp">Tech pack</button>`);
      $$('[data-f]', d).forEach(x => x.onclick = async () => { const f = files[x.dataset.f]; x.disabled = true; download(f.name, await printFile(f.i.pid, f.k, f.i.sides[f.k])); x.disabled = false; });
      $('#tp', d).onclick = () => downloadText(o.id + '-tech-pack.txt', pack, 'text/plain;charset=utf-8');
    });
  };
  draw();
  live(['orders'], draw);
});

PAGES.admin = () => page({roles: ['admin'], active: 'admin'}, (root, user) => {
  const TABS = [['stats','Statistika','Статистика'],['users','Foydalanuvchilar','Пользователи'],['shops','Bosmaxonalar','Типографии'],['catalog','Katalog','Каталог'],['content','Kontent','Контент'],['payments','To\'lovlar','Платежи'],['complaints','Shikoyatlar','Жалобы'],['orders','Buyurtmalar','Заказы'],['prices','Narx qoidalari','Цены'],['moder','Moderatsiya','Модерация'],['money','Moliya va nizolar','Финансы и споры'],['log','Jurnal','Журнал']];
  let tab = 'stats';
  const table = (head, rows) => `<div class="panel table"><table><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
  const btn = (attr, label) => `<button class="btn line sm" ${attr}>${label}</button>`;
  const draw = () => {
    const users = store.get('users', []), list = orders(), designs = store.get('designs', []);
    let body = '';
    if (tab === 'stats') {
      const per = list.filter(inPeriod), turnover = per.filter(o => !['await','cancel','return'].includes(o.status)).reduce((s,o) => s+o.total, 0);
      const regions = Object.entries(per.reduce((m,o) => { const r = o.region || 'Toshkent'; m[r] = (m[r]||0)+1; return m; }, {}));
      const days = [6,5,4,3,2,1,0].map(n => { const d = new Date(Date.now() - n*864e5).toDateString(); return [d.slice(0,3), list.filter(o => new Date(o.created).toDateString() === d).length]; });
      body = reportButtons + statCards([[T('Foydalanuvchilar','Пользователи'), users.length],[T('Dizaynlar','Дизайны'), designs.length],[T('Buyurtmalar','Заказы'), per.length],[T('Aylanma','Оборот'), money(turnover)],[T('Platforma daromadi','Доход платформы'), money(turnover * rules().commission / 100)]]) + `<div class="two section">${chartBars(T('Buyurtmalar, 7 kun','Заказы за 7 дней'), days)}${chartBars(T('Mashhur mahsulotlar','Популярные товары'), byProduct(per))}${chartBars(T('Hududlar','Регионы'), regions)}<div class="panel"><h3>${T('Bosmaxonalar samaradorligi','Эффективность типографий')}</h3>${users.filter(u => u.role === 'print').map(u => { const m = list.filter(o => o.printer === u.id); return `<p>${esc(u.name)}: ${m.filter(o => ['done','shipped'].includes(o.status)).length} / ${m.length}</p>`; }).join('')}</div></div>`;
    }
    if (tab === 'users') body = `<input id="q" type="search" placeholder="${T('Qidirish','Поиск')}" style="max-width:300px;margin-bottom:12px">` + table([T('Ism','Имя'), T('Telefon','Телефон'), T('Rol','Роль'), ''], users.map(u => [esc(u.name) + (u.blocked ? ` <span class="tag bad">${T('bloklangan','заблокирован')}</span>` : ''), esc(u.phone), u.id === user.id ? u.role : `<select data-role="${u.id}">${['user','brand','print','admin'].map(r => `<option ${r===u.role?'selected':''}>${r}</option>`).join('')}</select>`, u.id === user.id ? '' : btn(`data-block="${u.id}"`, u.blocked ? T('Blokdan chiqarish','Разблокировать') : T('Bloklash','Заблокировать'))]));
    if (tab === 'shops') body = table([T('Nomi','Название'), T('Holat','Статус'), ''], users.filter(u => u.role === 'print').map(u => [esc(u.name), u.approved ? T('Tasdiqlangan','Подтверждена') : T('Kutilmoqda / rad etilgan','Ожидает / отклонена'), btn(`data-approve="${u.id}"`, T('Tasdiqlash','Подтвердить')) + ' ' + btn(`data-deny="${u.id}"`, T('Rad etish','Отклонить'))]));
    if (tab === 'catalog') body = adminCatalog();
    if (tab === 'content') body = adminContent();
    if (tab === 'payments') {
      const pay = store.get('payment', {}), waiting = list.filter(o => o.status === 'await').sort((a,b) => !!b.receipt - !!a.receipt);
      body = `<form class="panel row" id="pay"><input name="card" value="${esc(pay.card || '')}" placeholder="${T('Karta yoki hisob raqami','Номер карты или счёта')}" style="max-width:260px"><input name="holder" value="${esc(pay.holder || '')}" placeholder="${T('Egasi','Получатель')}" style="max-width:200px"><input name="note" value="${esc(pay.note || '')}" placeholder="${T('Izoh','Примечание')}" style="max-width:240px"><button class="btn sm">${T('Rekvizitni saqlash','Сохранить реквизиты')}</button></form>` +
        table(['№', T('Summa','Сумма'), T('Usul','Способ'), T('Chek','Чек'), ''], waiting.map(o => [`<a href="order.html?id=${o.id}">${o.id}</a>`, money(o.total), esc(o.pay), o.receipt ? `<a href="${esc(o.receipt)}" target="_blank"><img src="${esc(o.receipt)}" alt="${T('Chek','Чек')}" style="max-height:90px"></a>` : T('Yuborilmagan','Не отправлен'), btn(`data-ok="${o.id}"`, T('Tasdiqlash','Подтвердить')) + (o.receipt ? ' ' + btn(`data-no="${o.id}"`, T('Rad etish','Отклонить')) : '')]));
    }
    if (tab === 'complaints') {
      body = table(['№', T('Shikoyat','Жалоба'), T('Javob','Ответ')], store.get('complaints', []).map(c => [`<a href="order.html?id=${c.order}">${c.order}</a><br><span class="muted small">${when(c.at)}</span>`, esc(c.text), c.resolved ? esc(c.answer) : btn(`data-answer="${c.id}"`, T('Javob berib yopish','Ответить и закрыть'))]));
    }
    if (tab === 'orders') body = table(['№', T('Holat','Статус'), T('Bosmaxona','Типография')], list.map(o => [`<a href="order.html?id=${o.id}">${o.id}</a>`, statusTag(o.status), o.status === 'await' ? '—' : `<select data-move="${o.id}">${users.filter(u => u.role === 'print').map(u => `<option value="${u.id}" ${u.id === o.printer ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select>`]));
    if (tab === 'prices') body = adminPrices();
    if (tab === 'moder') {
      const pub = designs.filter(d => d.public), rev = reviews();
      body = `<h3>${T('Galereyadagi dizaynlar','Дизайны в галерее')}</h3>` + table([T('Nomi','Название'), T('Muallif','Автор'), ''], pub.map(d => [esc(d.name), esc(d.author), btn(`data-hide="${d.id}"`, T('Galereyadan olib tashlash','Убрать из галереи'))])) + `<h3 class="section">${T('Sharhlar','Отзывы')}</h3>` + table([T('Kim','Кто'), T('Sharh','Отзыв'), ''], rev.map(r => [esc(r.who), '★'.repeat(r.stars) + ' ' + esc(r.text), btn(`data-rev="${r.id}"`, T('O\'chirish','Удалить'))]));
    }
    if (tab === 'money') body = table(['№', T('To\'lov','Оплата'), T('Summa','Сумма'), T('Bosmaxonaga','Типографии'), T('Nizo','Спор')], list.filter(o => !['await','cancel'].includes(o.status)).map(o => [o.id, esc(o.pay), money(o.total), money(o.total * (1 - rules().commission / 100)), ['problem','return'].includes(o.status) ? statusTag(o.status) : '—']));
    if (tab === 'log') body = table([T('Qachon','Когда'), T('Kim','Кто'), T('Amal','Действие')], store.get('log', []).map(l => [when(l.at), esc(l.who), esc(l.text)]));
    root.innerHTML = `<h1>${T('Admin panel','Админ-панель')}</h1><div class="side"><div class="panel row" style="flex-direction:row">${TABS.map(([k,u,r]) => `<button class="chip" data-tab="${k}" aria-pressed="${k===tab}">${T(u,r)}</button>`).join('')}</div><div class="stack">${body}</div></div>`;
    $$('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; draw(); });
    const edit = async body => { if (await api('admin/user', body)) draw(); };
    $$('[data-block]').forEach(b => b.onclick = () => { const u = users.find(u => u.id === b.dataset.block); edit({id: u.id, blocked: !u.blocked}); });
    $$('[data-role]').forEach(s => s.onchange = () => edit({id: s.dataset.role, role: s.value}));
    $$('[data-approve]').forEach(b => b.onclick = () => edit({id: b.dataset.approve, approved: true}));
    $$('[data-deny]').forEach(b => b.onclick = () => edit({id: b.dataset.deny, approved: false}));
    $$('[data-move]').forEach(s => s.onchange = () => api('orders/move', {id: s.dataset.move, printer: s.value}).then(draw));
    $$('[data-hide]').forEach(b => b.onclick = () => api('designs/unpublish', {id: b.dataset.hide}).then(draw));
    $$('[data-rev]').forEach(b => b.onclick = () => api('reviews/delete', {id: b.dataset.rev}).then(draw));
    $('#q') && ($('#q').oninput = e => $$('tr', root).slice(1).forEach(tr => tr.hidden = !tr.textContent.toLowerCase().includes(e.target.value.toLowerCase())));
    if (tab === 'catalog' || tab === 'prices') bindAdmin(draw);
    if (tab === 'content') bindContent(draw);
    const act = async (action, body) => { if (await api(action, body)) draw(); };
    $('#pay') && ($('#pay').onsubmit = e => { e.preventDefault(); act('admin/setting', {key: 'payment', value: Object.fromEntries(new FormData(e.target))}); });
    $$('[data-ok]').forEach(b => b.onclick = () => confirm(T('Pul tushganini tekshirdingizmi?','Вы проверили поступление денег?')) && act('orders/payment', {id: b.dataset.ok, ok: true}));
    $$('[data-no]').forEach(b => b.onclick = () => { const t = prompt(T('Rad etish sababi','Причина отказа')); if (t) act('orders/payment', {id: b.dataset.no, ok: false, note: t}); });
    $$('[data-answer]').forEach(b => b.onclick = () => { const t = prompt(T('Javobingiz','Ваш ответ')); if (t) act('complaints/resolve', {id: b.dataset.answer, answer: t}); });
    if (tab === 'stats') bindReport('statistika.csv', [['ID','Status','Sum'], ...list.map(o => [o.id, statusName(o.status), o.total])], draw);
  };
  draw();
  live(['orders','complaints'], draw);
});
