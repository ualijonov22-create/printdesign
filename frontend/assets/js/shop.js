/* Savatcha, buyurtma berish, buyurtmalar va kuzatuv */
const cartTotals = (promo) => {
  const items = cart();
  const sub = items.reduce((s, i) => s + i.price * i.qty, 0);
  const bulk = items.reduce((s, i) => s + i.price * i.qty * bulkRate(i.qty), 0);
  const off = (sub - bulk) * (rules().promos[promo] || 0) / 100;
  return {sub, bulk, off, total: sub - bulk - off};
};
/* o'lcham maydonlaridan: {sizes, size: 'S×2, M×3', qty} */
function bySize(inputs) {
  const sizes = Object.fromEntries(inputs.map(i => [i.dataset.size, parseInt(i.value) || 0]).filter(([,n]) => n > 0));
  return {sizes, size: Object.entries(sizes).map(([s,n]) => `${s}×${n}`).join(', '), qty: Object.values(sizes).reduce((a,n) => a + n, 0)};
}
const summaryRows = (t, ship = 0) => `<div class="table"><table><tr><th>${T('Mahsulotlar','Товары')}</th><td>${money(t.sub)}</td></tr>${t.bulk ? `<tr><th>${T('Ulgurji chegirma','Оптовая скидка')}</th><td class="ok">−${money(t.bulk)}</td></tr>` : ''}${t.off ? `<tr><th>${T('Promokod','Промокод')}</th><td class="ok">−${money(t.off)}</td></tr>` : ''}<tr><th>${T('Yetkazish','Доставка')}</th><td>${money(ship)}</td></tr><tr><th>${T('Jami','Итого')}</th><td><b>${money(t.total + ship)}</b></td></tr></table></div>`;
const itemRow = (i, extra = '') => `<div class="panel row" style="margin-bottom:12px"><div style="width:96px;height:96px;background:var(--stage);border-radius:var(--r-s)"><canvas data-mock="${i.pid}|${i.color}||${i.key || i.pid}" style="width:100%;height:100%"></canvas></div><div style="flex:1;min-width:160px"><b>${L(product(i.pid).n)}</b><div class="muted small">${L(COLORS.find(c => c.id === i.color).n)}, ${esc(i.size)}, ${i.qty} ${T('dona','шт.')}</div>${extra}</div></div>`;
const previewMap = items => Object.fromEntries(items.map(i => [i.key || i.pid, i.previews?.[firstSide(i.pid)]]));

const REGIONS = ['Toshkent','Samarqand','Buxoro', 'Farg\'ona', 'Andijon', 'Namangan', 'Xorazm', 'Navoiy', 'Qashqadaryo', 'Surxondaryo', 'Jizzax', 'Sirdaryo', 'Qoraqalpog\'iston'];
PAGES.cart = () => page({}, root => {
  const draw = () => {
    const items = cart(), promo = store.get('promo', ''), t = cartTotals(promo);
    if (!items.length) { root.innerHTML = `<h1>${T('Savatcha','Корзина')}</h1>` + emptyBox(T('Savatcha bo\'sh. Avval dizayn yarating.','Корзина пуста. Сначала создайте дизайн.'), 'constructor.html', T('Dizayn yaratish','Создать дизайн')); return updateBadge(); }
    root.innerHTML = `<h1>${T('Savatcha','Корзина')}</h1><div class="side right"><div>${items.map(i => itemRow(i, `<div class="row" style="margin-top:6px">${i.sizes ? '' : `<input type="number" min="${product(i.pid).min}" value="${i.qty}" data-qty="${i.key}" style="width:90px" aria-label="${T('Miqdor','Количество')}">`}<b>${money(i.price * i.qty * (1 - bulkRate(i.qty)))}</b><button class="btn line sm" data-del="${i.key}">${T('O\'chirish','Удалить')}</button></div>`)).join('')}</div>
      <div class="panel"><label class="f">${T('Promokod (sinov: PRINT10)','Промокод (тест: PRINT10)')}<input id="promo" value="${esc(promo)}"></label>${summaryRows(t)}<p><a class="btn amber block" href="checkout.html">${T('Buyurtma berish','Оформить заказ')}</a></p></div></div>`;
    paintMocks(root, previewMap(items)); updateBadge();
    $$('[data-del]', root).forEach(b => b.onclick = () => { store.set('cart', cart().filter(i => i.key !== b.dataset.del)); draw(); });
    $$('[data-qty]', root).forEach(n => n.onchange = () => { store.set('cart', cart().map(i => i.key === n.dataset.qty ? {...i, qty: Math.max(product(i.pid).min, parseInt(n.value) || 1)} : i)); draw(); });
    $('#promo').onchange = e => { const v = e.target.value.trim().toUpperCase(); store.set('promo', v); if (v && !rules().promos[v]) toast(T('Bunday promokod yo\'q','Нет такого промокода')); draw(); };
  };
  draw();
});

PAGES.checkout = () => page({roles: ['user', 'brand']}, (root, user) => {
  const items = cart();
  if (!items.length) return root.innerHTML = emptyBox(T('Buyurtma uchun savatcha bo\'sh.','Корзина пуста.'), 'catalog.html', T('Katalogga o\'tish','В каталог'));
  const SHIP = {courier: 30000, post: 20000, pickup: 0};
  root.innerHTML = `<h1>${T('Buyurtma berish','Оформление заказа')}</h1><div class="side right"><form class="panel" id="f">
    <label class="f">${T('Hudud','Регион')}<select name="region">${REGIONS.map(r => `<option>${esc(r)}</option>`).join('')}</select></label>
    <label class="f">${T('Manzil','Адрес')}<input name="address" required></label>
    <label class="f">${T('Yetkazish usuli','Способ доставки')}<select name="delivery"><option value="courier">${T('Kuryer, 1–2 kun','Курьер, 1–2 дня')}</option><option value="post">${T('Pochta, 3–5 kun','Почта, 3–5 дней')}</option><option value="pickup">${T('Bosmaxonadan olib ketish','Самовывоз из типографии')}</option></select></label>
    <label class="f">${T('To\'lov usuli','Способ оплаты')}<select name="pay"><option>Click</option><option>Payme</option><option>Uzcard / Humo</option>${user.role === 'brand' ? `<option>${T('Bank o\'tkazmasi (hisob-faktura)','Банковский перевод (счёт)')}</option>` : ''}</select></label>
    <label class="check"><input type="checkbox" required>${T('Dizayndagi rasm va logotiplardan foydalanish huquqim borligini tasdiqlayman.','Подтверждаю права на изображения и логотипы в дизайне.')}</label>
    <p class="note">${T('Buyurtmadan keyin to\'lov rekvizitlari chiqadi. Chek yuborasiz, administrator tasdiqlagach ishlab chiqarish boshlanadi.','После оформления появятся реквизиты. Отправьте чек: производство начнётся после подтверждения администратором.')}</p>
    <button class="btn amber">${T('Buyurtma berish','Оформить заказ')}</button></form><div class="panel" id="sum"></div></div>`;
  const f = $('#f'), t = cartTotals(store.get('promo', ''));
  const sum = () => $('#sum').innerHTML = summaryRows(t, SHIP[f.delivery.value]);
  f.delivery.onchange = sum; sum();
  f.onsubmit = async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f)), button = e.submitter;
    button.disabled = true;
    const r = await api('orders/create', {...d, items, promo: store.get('promo', '')});
    button.disabled = false;
    if (!r) return;
    store.del('cart'); store.del('promo');
    location.href = 'order.html?id=' + r.id;
  };
});

PAGES.orders = () => page({roles: ['user', 'brand'], active: 'orders'}, (root, user) => {
  root.innerHTML = `<h1>${T('Mening buyurtmalarim','Мои заказы')}</h1><div class="row" style="margin-bottom:14px"><input id="q" type="search" placeholder="${T('Raqam yoki mahsulot','Номер или товар')}" style="max-width:260px"><select id="s" style="width:auto"><option value="">${T('Barcha holatlar','Все статусы')}</option>${[...STATUSES, ...EXTRA_STATUSES].map(s => `<option value="${s[0]}">${statusName(s[0])}</option>`).join('')}</select><input id="d" type="date" style="width:auto" aria-label="${T('Sanadan boshlab','С даты')}"></div><div id="list"></div>`;
  const draw = () => {
    const q = $('#q').value.toLowerCase(), s = $('#s').value, d = $('#d').value;
    const list = orders().filter(o => o.owner === user.id && (!s || o.status === s) && (!d || o.created >= new Date(d).getTime()) && (o.id + o.items.map(i => product(i.pid).n.join(' ')).join(' ')).toLowerCase().includes(q));
    $('#list').innerHTML = list.length ? `<div class="table panel"><table><tr><th>№</th><th>${T('Sana','Дата')}</th><th>${T('Mahsulot','Товар')}</th><th>${T('Summa','Сумма')}</th><th>${T('Holat','Статус')}</th></tr>${list.map(o => `<tr><td><a href="order.html?id=${o.id}">${o.id}</a></td><td>${when(o.created)}</td><td>${o.items.map(i => `${L(product(i.pid).n)} × ${i.qty}`).join('<br>')}</td><td>${money(o.total)}</td><td>${statusTag(o.status)}</td></tr>`).join('')}</table></div>` : emptyBox(T('Buyurtma topilmadi.','Заказы не найдены.'), 'constructor.html', T('Dizayn yaratish','Создать дизайн'));
  };
  $('#q').oninput = draw; $('#s').onchange = draw; $('#d').onchange = draw; draw();
});

PAGES.order = () => page({roles: ['user', 'brand', 'admin'], active: 'orders'}, (root, user) => {
  const draw = () => {
    const o = orders().find(o => o.id === qs.get('id') && (user.role === 'admin' || o.owner === user.id));
    if (!o) return root.innerHTML = emptyBox(T('Buyurtma topilmadi.','Заказ не найден.'), 'orders.html', T('Buyurtmalarim','Мои заказы'));
    const idx = STATUSES.findIndex(s => s[0] === o.status);
    const eta = new Date(o.created + Math.max(...o.items.map(i => product(i.pid).days)) * 864e5).toLocaleDateString(locale());
    const reviewed = reviews().some(r => r.order === o.id);
    const mine = o.owner === user.id, pay = store.get('payment', {}), complaints = store.get('complaints', []).filter(c => c.order === o.id);
    const payBox = o.status !== 'await' || !mine ? '' : `<div class="panel section"><h3>${T('To\'lov','Оплата')}: ${money(o.total)}</h3>
      ${pay.card ? `<p>${esc(o.pay)}. ${T('Quyidagi kartaga o\'tkazing','Переведите на карту')}: <b>${esc(pay.card)}</b> (${esc(pay.holder)})</p>${pay.note ? `<p class="muted small">${esc(pay.note)}</p>` : ''}` : `<p class="muted">${T('Rekvizitlarni administrator kiritadi.','Реквизиты укажет администратор.')}</p>`}
      ${o.payNote ? `<p class="note">${T('To\'lov tasdiqlanmadi','Оплата не подтверждена')}: ${esc(o.payNote)}</p>` : ''}
      ${o.receipt ? `<p class="ok">${T('Chek yuborildi. Administrator tekshiryapti.','Чек отправлен, администратор проверяет.')}</p>` : ''}
      <label class="f">${o.receipt ? T('Chekni almashtirish','Заменить чек') : T('To\'lov cheki (skrinshot)','Чек об оплате (скриншот)')}<input type="file" id="receipt" accept="image/png,image/jpeg"></label></div>`;
    root.innerHTML = `<h1>${T('Buyurtma','Заказ')} ${o.id}</h1><p>${statusTag(o.status)} &nbsp; ${T('Taxminiy tayyor bo\'lish','Ориентировочная готовность')}: <b>${eta}</b>${o.track ? ` &nbsp; ${T('Trek-kod','Трек-код')}: <b>${esc(o.track)}</b>` : ''}</p>
    ${o.problem && o.status === 'problem' ? `<div class="note">${T('Bosmaxona izohi','Комментарий типографии')}: ${esc(o.problem)}</div>` : ''}
    ${payBox}<div class="side right" style="margin-top:18px"><div>${o.items.map((i, n) => itemRow(i, o.status === 'problem' && mine ? `<a class="btn sm" style="margin-top:6px" href="constructor.html?fix=${o.id}&item=${n}">${T('Dizaynni tuzatib yuborish','Исправить и отправить')}</a>` : '')).join('')}
      <div class="row"><button class="btn line" id="again">${T('Takroriy buyurtma','Повторить заказ')}</button><a class="btn line" href="messages.html?order=${o.id}">${T('Bosmaxonaga yozish','Написать в типографию')}</a>${['new','await','paid','check','sent','problem'].includes(o.status) && mine ? `<button class="btn line" id="cancel">${T('Bekor qilish','Отменить')}</button>` : ''}${o.status === 'done' ? `<button class="btn line" id="ret">${T('Nuqson bo\'yicha qaytarish','Вернуть из-за брака')}</button>` : ''}${o.status === 'done' && !reviewed && Date.now() - o.history.at(-1).at < 14 * 864e5 ? `<button class="btn amber" id="rev">${T('Baho qoldirish','Оставить отзыв')}</button>` : ''}${mine && !['await','cancel'].includes(o.status) && !complaints.some(c => !c.resolved) ? `<button class="btn line" id="complain">${T('Shikoyat qilish','Пожаловаться')}</button>` : ''}</div>
      ${complaints.map(c => `<div class="panel section"><b>${T('Shikoyat','Жалоба')}</b> <span class="tag ${c.resolved ? 'good' : 'warn'}">${c.resolved ? T('Javob berildi','Есть ответ') : T('Ko\'rib chiqilmoqda','Рассматривается')}</span><p>${esc(c.text)}</p>${c.answer ? `<p class="note">${esc(c.answer)}</p>` : ''}</div>`).join('')}</div>
      <div class="panel"><ol class="steps">${STATUSES.map((s, i) => { const h = o.history.find(x => x.s === s[0]); return `<li class="${idx >= 0 && i < idx || o.status === 'done' ? 'done' : i === idx ? 'now' : ''}"><b>${statusName(s[0])}</b>${h ? `<div class="muted small">${when(h.at)}</div>` : ''}</li>`; }).join('')}</ol></div></div>`;
    paintMocks(root, previewMap(o.items));
    $('#again').onclick = () => { o.items.forEach(i => addToCart({...i, key: undefined, ...{key: uid()}})); location.href = 'cart.html'; };
    $('#cancel') && ($('#cancel').onclick = () => { if (confirm(T('Buyurtma bekor qilinsinmi?','Отменить заказ?'))) api('orders/status', {id: o.id, status: 'cancel'}).then(draw); });
    $('#ret') && ($('#ret').onclick = () => { if (confirm(T('Qaytarish faqat ishlab chiqarish nuqsoni uchun. Davom etasizmi?','Возврат только при производственном браке. Продолжить?'))) api('orders/status', {id: o.id, status: 'return'}).then(draw); });
    $('#receipt') && ($('#receipt').onchange = async e => {
      const receipt = e.target.files[0] && await shrink(e.target.files[0], 1400);
      if (receipt && await api('orders/pay', {id: o.id, receipt})) { toast(T('Chek yuborildi','Чек отправлен')); draw(); }
    });
    $('#complain') && ($('#complain').onclick = () => {
      const d = modal(`<h2>${T('Shikoyat','Жалоба')}</h2><label class="f">${T('Nima bo\'ldi?','Что случилось?')}<textarea id="ct" rows="4"></textarea></label><button class="btn" id="send">${T('Yuborish','Отправить')}</button>`);
      $('#send', d).onclick = async () => { if (await api('complaints/create', {order: o.id, text: $('#ct', d).value})) { d.close(); draw(); } };
    });
    $('#rev') && ($('#rev').onclick = () => {
      const crit = [['Chop sifati','Качество печати'],['Mato sifati','Качество ткани'],['Yetkazish tezligi','Скорость доставки'],['Dizaynga mosligi','Соответствие дизайну']];
      const d = modal(`<h2>${T('Baholang','Оцените')}</h2>${crit.map(c => `<label class="f">${L(c)}<select class="r">${[5,4,3,2,1].map(n => `<option value="${n}">${'★'.repeat(n)}</option>`).join('')}</select></label>`).join('')}<label class="f">${T('Sharh','Отзыв')}<textarea id="rt" rows="3"></textarea></label><label class="f">${T('Tayyor mahsulot rasmi (ixtiyoriy)','Фото готового товара (по желанию)')}<input type="file" id="rp" accept="image/png,image/jpeg"></label><button class="btn" id="send">${T('Yuborish','Отправить')}</button>`);
      $('#send', d).onclick = async () => {
        const stars = Math.round($$('.r', d).reduce((s, e) => s + +e.value, 0) / crit.length);
        const file = $('#rp', d).files[0], photo = file ? await shrink(file) : '';
        if (!await api('reviews/create', {order: o.id, stars, text: $('#rt', d).value, photo})) return;
        d.close(); toast(T('Sharh qabul qilindi','Отзыв принят')); draw();
      };
    });
  };
  draw();
  live(['orders','complaints'], draw);
});
