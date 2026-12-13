/* Bosh sahifa, g'oyalar, sharhlar, yordam, brend do'koni */
const reviewCard = r => `<article class="panel review"><div class="row between"><b class="stars">${starStr(r.stars)}</b>${r.demo ? `<span class="tag">${T('namunaviy','пример')}</span>` : ''}</div><p>${esc(r.text)}</p>${r.photo ? `<a href="${esc(r.photo)}" target="_blank"><img src="${esc(r.photo)}" alt="${T('Tayyor mahsulot rasmi','Фото товара')}" style="max-height:160px;border-radius:var(--r-s)"></a>` : ''}<div class="muted small">${esc(r.who)}, <a href="product.html?id=${r.pid}">${L(product(r.pid).n)}</a></div>${r.reply ? `<p class="note">${T('Bosmaxona javobi','Ответ типографии')}: ${esc(r.reply)}</p>` : ''}</article>`;

const OCCASIONS = [
  ['birthday','gift',['Tug\'ilgan kun','День рождения'],'t6',['mug','oversize','puzzle'],['Ismi va yoshini katta yozing','Крупно напишите имя и возраст']],
  ['team','star',['Sport jamoasi','Спортивная команда'],'t3',['oversize','bottle','cap'],['Har kimga o\'z raqamini qo\'ying','Дайте каждому свой номер']],
  ['holiday','palette',['Navro\'z va bayramlar','Навруз и праздники'],'t5',['bag','apron','canvas'],['Milliy naqsh va yashil rang','Национальный узор и зелёный цвет']],
  ['school','school',['Bitiruv kechasi','Выпускной'],'t11',['hoodie','badge','notebook'],['Sinf nomi va yilni orqaga yozing','Класс и год — на спину']],
  ['family','heart',['Oilaga sovg\'a','Подарок семье'],'t10',['mug','pillow','canvas'],['Oilaviy rasm va qisqa tilak','Семейное фото и пожелание']],
  ['business','bag',['Korporativ sovg\'a','Корпоративный подарок'],'t1',['notebook','keychain','mousepad'],['Logotipni kichik va toza joylang','Логотип небольшой и аккуратный']],
  ['travel','box',['Shahar va sayohat','Город и путешествия'],'t8',['backpack','poster','glass'],['Shahar nomi va diqqatga sazovor joy','Название города и достопримечательность']],
  ['home','home',['Uy bezagi','Декор для дома'],'t9',['canvas','pillow','flag'],['Iliq ranglar va katta shakllar','Тёплые цвета и крупные формы']]
];
const occasionCards = list => `<div class="tiles">${list.map(o => tile('ideas.html?o=' + o[0], o[1], L(o[2]), L(o[5]))).join('')}</div>`;

PAGES.index = () => page({}, async root => {
  const user = me(), top = visible().sort((a,b) => b.pop - a.pop);
  const roleCard = (role, glyph, items) => `<div class="role-card role-${role}"><i>${icon(glyph)}</i><h3>${L(ROLE_NAME[role])}</h3><ul>${items.map(x => `<li>${x}</li>`).join('')}</ul>${STATE.debug ? `<button class="btn sm" data-demo="${role}">${T('Demo kabinetni ochish','Открыть демо-кабинет')}</button>` : `<a class="btn sm" href="auth.html?tab=register">${T('Ro\'yxatdan o\'tish','Регистрация')}</a>`}</div>`;
  root.innerHTML = `
  <section class="studio">
    <div class="intro"><h1>${T('Dizayningizni kiyib yuring','Носите свой дизайн')}</h1>
      <p>${T('Mahsulotni tanlang, yozuv va stiker qo\'ying, natijani shu yerning o\'zida ko\'ring. Keyin konstruktorda mukammallashtirib, 1 donadan buyurtma bering.','Выберите товар, добавьте надпись и стикер и сразу увидите результат. Затем доработайте в конструкторе и закажите от 1 штуки.')}</p>
      <div class="step"><b><em>1</em>${T('Mahsulot','Товар')}</b><div class="row">${['oversize','hoodie','mug','bag','cap','phonecase','pillow','poster'].map((id,i) => `<button class="chip" data-p="${id}" aria-pressed="${!i}">${L(product(id).n)}</button>`).join('')}</div></div>
      <div class="step"><b><em>2</em>${T('Rang','Цвет')}</b><div class="row">${COLORS.map((c,i) => `<button class="sw" style="background:${c.hex}" data-c="${c.id}" aria-label="${L(c.n)}" aria-pressed="${!i}"></button>`).join('')}</div></div>
      <div class="step"><b><em>3</em>${T('Yozuv va stiker','Надпись и стикер')}</b><input id="word" maxlength="14" value="SALOM" aria-label="${T('Yozuv','Надпись')}"><div class="row picks">${[0,1,3,5,6,7,2].map((n,i) => `<button data-s="${n}" aria-pressed="${!i}" aria-label="${STICKERS[n].n}"><img src="${STICKERS[n].src}" alt=""></button>`).join('')}</div></div>
      <div class="row"><a class="btn amber big-btn" id="go">${icon('brush')} ${T('Konstruktorda davom etish','Продолжить в конструкторе')}</a><a class="btn line" href="catalog.html">${T('Katalogni ko\'rish','Смотреть каталог')}</a></div></div>
    <div class="board marks"><canvas id="live" width="1000" height="1000" aria-label="${T('Jonli sinov maketi','Живой макет')}"></canvas><div class="price-pill" id="live-price"></div></div>
  </section>
  <div class="facts">${[[visible().length, T('mahsulot','товаров')],[STICKERS.length, T('stiker','стикеров')],[TEMPLATES.length, T('shablon','шаблонов')],[3, T('til','языка')]].map(([n,t]) => `<div><b>${n}</b><span>${t}</span></div>`).join('')}</div>
  <section class="section"><h2>${T('Toifalar','Категории')}</h2><div class="tiles">${Object.entries(CATS).map(([k,v]) => `<a class="tile" href="catalog.html?cat=${k}"><i>${icon({clothes:'shop',accessory:'bag',home:'home'}[k])}</i><b>${L(v)}</b><span>${visible().filter(p => p.cat === k).length} ${T('xil mahsulot','видов товаров')}</span></a>`).join('')}</div></section>
  <section class="section"><h2>${T('Sayt nima qiladi','Что умеет сайт')}</h2><div class="tiles">${[['brush',T('Konstruktor','Конструктор'),T('Matn, rasm, stiker, qatlamlar','Текст, фото, стикеры, слои')],['cube',T('2D va 3D maket','2D и 3D макет'),T('Natijani oldindan ko\'ring','Увидите результат заранее')],['print',T('Chopga tayyor fayl','Файл для печати'),'PNG 300 DPI, SVG, tech pack'],['box',T('Buyurtma va kuzatuv','Заказ и отслеживание'),T('Holatning har bosqichi ko\'rinadi','Виден каждый этап')],['chat',T('Bosmaxona bilan chat','Чат с типографией'),T('Dizaynni kelishib oling','Согласуйте дизайн')],['star',T('Sharh va reyting','Отзывы и рейтинг'),T('Sifatga xaridor baho beradi','Качество оценивают покупатели')]].map(([i,a,b]) => `<div class="tile"><i>${icon(i)}</i><b>${a}</b><span>${b}</span></div>`).join('')}</div></section>
  <section class="section"><h2>${T('Qanday ishlaydi','Как это работает')}</h2><div class="flow">${[[T('Tanlang','Выберите'),T('Mahsulot, rang, o\'lcham','Товар, цвет, размер')],[T('Yarating','Создайте'),T('Konstruktorda dizayn','Дизайн в конструкторе')],[T('Tekshiring','Проверьте'),T('2D va 3D maketda','В 2D и 3D макете')],[T('To\'lang','Оплатите'),T('Fayl bosmaxonaga ketadi','Файл уходит в печать')],[T('Qabul qiling','Получите'),T('Kuryer yoki pochta orqali','Курьером или почтой')]].map(([a,b],i) => `<div><em>${i+1}</em><b>${a}</b><span>${b}</span></div>`).join('')}</div></section>
  <section class="section"><div class="row between"><h2>${T('Ommabop mahsulotlar','Популярные товары')}</h2><a href="catalog.html">${T('Barchasi','Все')}</a></div>${productStrip(top.slice(0,15))}</section>
  <section class="section"><div class="row between"><h2>${T('G\'oyalar: nima uchun dizayn kerak?','Идеи: для какого случая?')}</h2><a href="ideas.html">${T('Barchasi','Все')}</a></div>${occasionCards(OCCASIONS)}</section>
  <section class="section"><h2>${T('Har bir rol uchun alohida kabinet','Отдельный кабинет для каждой роли')}</h2><div class="roles">
    ${roleCard('user','palette',[T('Dizayn yaratish va saqlash','Создание и сохранение дизайнов'),T('Buyurtmani kuzatish','Отслеживание заказов'),T('Sevimlilar va bonuslar','Избранное и бонусы')])}
    ${roleCard('brand','shop',[T('Kolleksiyalar va do\'kon','Коллекции и магазин'),T('Ulgurji kalkulyator','Оптовый калькулятор'),T('Jamoa va hisobotlar','Команда и отчёты')])}
    ${roleCard('print','print',[T('Buyurtmalar navbati','Очередь заказов'),T('Muddatlar taqvimi','Календарь сроков'),T('Fayllar va statistika','Файлы и статистика')])}
    ${roleCard('admin','tools',[T('Foydalanuvchi va bosmaxonalar','Пользователи и типографии'),T('Katalog va narxlar','Каталог и цены'),T('Moderatsiya va jurnal','Модерация и журнал')])}</div></section>
  <section class="section"><div class="row between"><h2>${T('Sharhlar','Отзывы')} <span class="tag">★ ${ratingOf(reviews())}</span></h2><a href="reviews.html">${T('Barchasi','Все')}</a></div><div class="grid wide">${reviews().slice(-4).reverse().map(reviewCard).join('')}</div></section>`;
  paintMocks(root);
  $$('[data-demo]', root).forEach(b => b.onclick = async () => (await api('auth/demo', {role: b.dataset.demo})) && (location.href = 'home.html'));
  const pick = {p: 'oversize', c: 'white', s: 0};
  const draw = async () => {
    await document.fonts.ready;
    const text = $('#word').value, zone = product(pick.p).zones[firstSide(pick.p)];
    const c = document.createElement('canvas'); c.width = 400; c.height = Math.round(400 * zone.rect[3] / zone.rect[2]);
    const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = ['black','violet','red','green'].includes(pick.c) ? '#FFC233' : '#5B3DF5';
    x.font = '700 96px Unbounded'; const w = x.measureText(text).width; if (w > 380) x.font = `700 ${96 * 380 / w}px Unbounded`;
    x.fillText(text, 200, c.height * .28);
    const size = Math.min(200, c.height * .45); x.drawImage(await loadImage(STICKERS[pick.s].src), 200 - size / 2, c.height * .48, size, size);
    renderMockup($('#live'), pick.p, pick.c, firstSide(pick.p), c.toDataURL());
    $('#live-price').textContent = money(unitPrice(pick.p, [firstSide(pick.p)]));
    $('#go').href = `constructor.html?product=${pick.p}&color=${pick.c}&text=${encodeURIComponent(text)}&sticker=${pick.s}`;
  };
  $('#word').oninput = draw;
  [['p','[data-p]'],['c','[data-c]'],['s','[data-s]']].forEach(([key, sel]) => $$('.studio ' + sel, root).forEach(b => b.onclick = () => {
    pick[key] = key === 's' ? +b.dataset.s : b.dataset[key]; $$('.studio ' + sel, root).forEach(x => x.setAttribute('aria-pressed', x === b)); draw();
  }));
  draw();
});

PAGES.ideas = () => page({active: 'ideas'}, async root => {
  let cur = OCCASIONS.find(o => o[0] === qs.get('o')) || OCCASIONS[0], n = 0;
  const pv = {}; for (const t of TEMPLATES) pv[t.id] = await templatePreview(t);
  const draw = () => {
    const pid = cur[4][n % cur[4].length], color = ['white','black','amber','sky'][n % 4];
    const safe = ['black'].includes(color) && ['t3','t12'].includes(cur[3]) ? 'white' : color === 'black' ? 'sky' : color;
    root.innerHTML = `<h1>${T('G\'oyalar ustaxonasi','Мастерская идей')}</h1><p class="muted">${T('Vaziyatni tanlang: mahsulot, rang va shablonni taklif qilamiz.','Выберите повод — предложим товар, цвет и шаблон.')}</p>
      <div class="row">${OCCASIONS.map(o => `<button class="chip" data-o="${o[0]}" aria-pressed="${o === cur}">${icon(o[1])} ${L(o[2])}</button>`).join('')}</div>
      <div class="two section"><div class="panel marks" style="background:var(--stage)"><canvas data-mock="${pid}|${safe}||${cur[3]}" style="width:100%"></canvas></div>
      <div><h2>${L(cur[2])}: ${L(product(pid).n)}</h2><p>${L(cur[5])}.</p><p class="big">${money(unitPrice(pid, [firstSide(pid)]))}</p>
      <div class="row"><a class="btn amber" href="constructor.html?template=${cur[3]}&product=${pid}&color=${safe}">${T('Shu g\'oyani tahrirlash','Редактировать эту идею')}</a><button class="btn line" id="next">${T('Boshqa variant','Другой вариант')}</button></div>
      <h3 class="section">${T('To\'plam qilib oling','Соберите набор')}</h3><div class="grid small-cards">${cur[4].map(id => `<a class="card" href="constructor.html?template=${cur[3]}&product=${id}"><div class="shot">${mockTag(id,'white','',cur[3])}</div><b>${L(product(id).n)}</b></a>`).join('')}</div></div></div>`;
    paintMocks(root, pv);
    $$('[data-o]', root).forEach(b => b.onclick = () => { cur = OCCASIONS.find(o => o[0] === b.dataset.o); n = 0; draw(); });
    $('#next').onclick = () => { n++; draw(); };
  };
  draw();
});

PAGES.reviews = () => page({active: 'reviews'}, (root, user) => {
  let stars = 0, pid = qs.get('pid') || '', sort = 'new';
  const draw = () => {
    const all = reviews(), list = all.filter(r => (!stars || r.stars === stars) && (!pid || r.pid === pid)).sort((a,b) => sort === 'new' ? b.at - a.at : sort === 'help' ? b.helpful - a.helpful : b.stars - a.stars);
    const done = user && ['user','brand'].includes(user.role) ? orders().filter(o => o.owner === user.id && o.status === 'done' && !all.some(r => r.order === o.id)) : [];
    root.innerHTML = `<h1>${T('Sharh va reyting','Отзывы и рейтинг')}</h1><div class="side"><div class="panel"><p class="big">${ratingOf(all)} <span class="stars">★</span></p><p class="muted">${T('Sharhlar soni','Всего отзывов')}: ${all.length}</p>
      ${[5,4,3,2,1].map(n => { const c = all.filter(r => r.stars === n).length; return `<button class="dist" data-s="${n}" aria-pressed="${stars === n}"><span>${n} ★</span><span class="meter"><i style="width:${all.length ? c / all.length * 100 : 0}%"></i></span><span>${c}</span></button>`; }).join('')}
      <label class="f" style="margin-top:12px">${T('Mahsulot','Товар')}<select id="p"><option value="">${T('Hammasi','Все')}</option>${visible().map(p => `<option value="${p.id}" ${p.id === pid ? 'selected' : ''}>${L(p.n)}</option>`).join('')}</select></label>
      <label class="f">${T('Saralash','Сортировка')}<select id="so">${[['new',T('Eng yangi','Новые')],['help',T('Eng foydali','Полезные')],['top',T('Yuqori baho','Высокая оценка')]].map(([v,n]) => `<option value="${v}" ${v === sort ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
      <div>${done.length ? `<div class="note">${T('Yetkazilgan buyurtmangizni baholang','Оцените доставленный заказ')}: ${done.map(o => `<a href="order.html?id=${o.id}">${o.id}</a>`).join(', ')}</div>` : `<p class="muted small">${T('Sharh faqat yetkazilgan buyurtma egasi tomonidan, 14 kun ichida qoldiriladi.','Отзыв может оставить только получатель заказа в течение 14 дней.')}</p>`}
      <div class="grid wide">${list.map(r => `<div>${reviewCard(r)}<div class="row" style="margin-top:6px"><button class="chip" data-h="${r.id}">👍 ${T('Foydali','Полезно')} ${r.helpful || 0}</button>${user?.role === 'print' && r.printer === user.id && !r.reply ? `<button class="chip" data-r="${r.id}">${T('Javob berish','Ответить')}</button>` : ''}</div></div>`).join('') || emptyBox(T('Bu filtr bo\'yicha sharh yo\'q.','Нет отзывов по фильтру.'))}</div></div></div>`;
    $$('[data-s]', root).forEach(b => b.onclick = () => { stars = stars === +b.dataset.s ? 0 : +b.dataset.s; draw(); });
    $('#p').onchange = e => { pid = e.target.value; draw(); }; $('#so').onchange = e => { sort = e.target.value; draw(); };
    const send = async (action, body) => { if (await api('reviews/' + action, body)) draw(); };
    $$('[data-h]', root).forEach(b => b.onclick = () => { if (!me()) return toast(errorText('login_required')); if (!store.get('voted', []).includes(b.dataset.h)) send('helpful', {id: b.dataset.h}); });
    $$('[data-r]', root).forEach(b => b.onclick = () => { const t = prompt(T('Javobingiz','Ваш ответ')); if (t) send('reply', {id: b.dataset.r, text: t}); });
  };
  draw();
});

PAGES.help = () => page({active: 'help'}, root => {
  const faq = [
    [T('Qanday rasm yuklash kerak?','Какое изображение загружать?'),T('PNG, JPG yoki SVG, 20 MB gacha. Tiniq chiqishi uchun chop o\'lchamida kamida 150 DPI bo\'lsin.','PNG, JPG или SVG до 20 МБ. Для чёткости нужно минимум 150 DPI в размере печати.')],
    [T('Eng kam buyurtma qancha?','Какой минимальный заказ?'),T('Ko\'p mahsulotlar 1 donadan. Ayrimlari uchun minimal son mahsulot sahifasida yozilgan.','Большинство товаров — от 1 штуки. Минимум указан на странице товара.')],
    [T('Buyurtma necha kunda tayyor bo\'ladi?','Сколько делается заказ?'),T('Mahsulotga qarab 1–7 kun, yetkazish alohida.','От 1 до 7 дней в зависимости от товара, плюс доставка.')],
    [T('Mahsulotni qaytarsa bo\'ladimi?','Можно ли вернуть товар?'),T('Dizayn individual bo\'lgani uchun faqat ishlab chiqarish nuqsonida qaytariladi.','Так как дизайн индивидуальный, возврат только при производственном браке.')],
    [T('Mashhur brend logotipini bossa bo\'ladimi?','Можно печатать логотипы брендов?'),T('Faqat foydalanish huquqingiz bo\'lsa. Bunday dizaynlar moderatsiyadan o\'tadi.','Только если у вас есть права. Такие дизайны проходят модерацию.')],
    [T('Bosmaxona qanday qo\'shiladi?','Как подключить типографию?'),T('Bosmaxona roli bilan ro\'yxatdan o\'ting, administrator tasdiqlagach ish boshlaysiz.','Зарегистрируйтесь как типография и дождитесь подтверждения администратора.')]
  ];
  root.innerHTML = `<h1>${T('Yordam markazi','Центр помощи')}</h1><input id="q" type="search" placeholder="${T('Savolingizni qidiring','Найдите вопрос')}" style="max-width:420px;margin-bottom:16px"><div class="two"><div>${faq.map(([q,a]) => `<details class="panel"><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
    <div class="panel"><h3>${T('O\'lchamlar jadvali (sm)','Таблица размеров (см)')}</h3><div class="table"><table><tr><th>${T('O\'lcham','Размер')}</th><th>${T('Ko\'krak','Грудь')}</th><th>${T('Uzunlik','Длина')}</th></tr>${[['S',96,68],['M',102,71],['L',108,73],['XL',114,75],['XXL',122,78]].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table></div></div></div>`;
  $('#q').oninput = e => $$('details', root).forEach(d => d.hidden = !d.textContent.toLowerCase().includes(e.target.value.toLowerCase()));
});

PAGES.store = () => page({}, async root => {
  const b = store.get('users', []).find(u => u.id === (qs.get('brand') || u.id) && u.role === 'brand');
  if (!b) return root.innerHTML = emptyBox(T('Brend topilmadi.','Бренд не найден.'), 'index.html', T('Bosh sahifa','Главная'));
  const cols = store.get('collections', []).filter(c => c.owner === b.id), items = galleryItems().filter(g => g.author === b.name || g.design?.owner === b.id), pv = await previewsFor(items);
  root.innerHTML = `<section class="banner role-brand"><div><h1>${esc(b.brand || b.name)}</h1><p>${esc(b.about || T('Brendning rasmiy do\'koni.','Официальный магазин бренда.'))}</p></div></section>
    ${cols.map(c => `<section class="section"><h2>${esc(c.name)}</h2>${productStrip(c.pids.map(product))}</section>`).join('')}
    <section class="section"><h2>${T('Brend dizaynlari','Дизайны бренда')}</h2><div class="grid">${items.map(g => `<a class="card" href="constructor.html?${g.tpl ? `template=${g.tpl.id}&product=${g.pid}&color=${g.color}` : `copy=${g.key}`}"><div class="shot">${mockTag(g.pid, g.color, '', g.key)}</div><b>${esc(g.name)}</b></a>`).join('') || `<p class="muted">${T('Hali dizayn yo\'q.','Дизайнов пока нет.')}</p>`}</div></section>`;
  paintMocks(root, pv);
});
