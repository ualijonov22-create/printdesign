/* Print-konstruktor (Fabric.js). Barcha koordinatalar 500x500 maket maydonida. */
const FONTS = ['Manrope','Unbounded','Arial','Georgia','Times New Roman','Courier New','Verdana','Impact','Comic Sans MS'];
const PROPS = ['name','locked','srcW','srcH','curve','curveType','selectable','evented','lockMovementX','lockMovementY','hasControls'];
const designs = () => store.get('designs', []);
/* bosmaxona muammo belgilagan buyurtmani tuzatish rejimi */
const FIX = (() => {
  const q = new URLSearchParams(location.search);
  return q.get('fix') ? {id: q.get('fix'), item: +q.get('item') || 0} : null;
})();

/* Fabric 5: IText egri chiziqni (path) qayta o'qimaydi, shuni to'g'rilaymiz */
if (window.fabric) {
  const fromObject = fabric.IText.fromObject;
  fabric.IText.fromObject = function (object, callback) {
    const {path, ...rest} = object;
    fromObject.call(this, rest, o => {
      if (path) { o.set('path', new fabric.Path(path.path, {fill: '', stroke: null, visible: false})); o.initDimensions(); o.setCoords(); }
      callback(o);
    });
  };
}

/* saqlanmagan qoralama yoki ochilayotgan dizayn */
function initialState() {
  if (FIX) {
    const item = orders().find(o => o.id === FIX.id && o.status === 'problem')?.items[FIX.item];
    if (item) return {id: null, name: '', pid: item.pid, color: item.color, size: item.size, sides: structuredClone(item.sides), previews: {...item.previews}};
  }
  const own = id => designs().find(d => d.id === id);
  const fromLink = own(qs.get('id')) || own(qs.get('copy'));
  if (fromLink) return {...structuredClone(fromLink), ...(qs.get('copy') ? {id: null, name: fromLink.name + ' (2)', public: false} : {})};
  const draft = store.get('draft');
  const fresh = qs.get('product') || qs.get('template') || qs.get('new');
  if (draft && !fresh) return draft;
  const pid = product(qs.get('product') || 'tshirt').id;
  return {id: null, name: '', pid, color: qs.get('color') || 'white', size: product(pid).sizes[Math.min(2, product(pid).sizes.length - 1)], sides: {}, previews: {}};
}

PAGES.constructor = () => page({active: 'constructor'}, async root => {
  const st = initialState();
  let side = firstSide(st.pid), zoom = 1, grid = false, snap = true, guides = {}, loading = false, exporting = false, hist = [], pos = 0, saveTimer;
  document.body.classList.add('has-dock');
  const b = (id, label, title = '') => `<button class="btn line sm" id="${id}" title="${title}">${label}</button>`;
  root.parentElement.style.paddingTop = '16px';
  root.parentElement.style.maxWidth = '1600px';
  root.innerHTML = `<div class="editor">
  <aside class="left-col panel"><div class="tabs" role="tablist">${[['product','Mahsulot','Товар'],['text','Matn','Текст'],['image','Rasm','Фото'],['art','Stiker','Стикеры'],['tpl','Shablon','Шаблоны']].map(([k,u,r],i) => `<button class="chip" data-tab="${k}" aria-pressed="${!i}">${T(u,r)}</button>`).join('')}</div><div id="tool" style="margin-top:10px"></div></aside>
  <section class="center-col">
    <div class="toolbar">${b('undo','↶',T('Bekor qilish','Отменить'))}${b('redo','↷',T('Qaytarish','Вернуть'))}${b('zo','−',T('Kichraytirish','Уменьшить'))}${b('zi','+',T('Kattalashtirish','Увеличить'))}
      <label class="check"><input type="checkbox" id="grid">${T('To\'r','Сетка')}</label><label class="check"><input type="checkbox" id="snap" checked>Snap</label></div>
    <div class="row" id="sides" style="margin-bottom:10px"></div>
    <div class="stage"><canvas id="c" width="500" height="500"></canvas></div>
    <div class="quick" id="quick"><b>${T('Nimadan boshlaymiz?','С чего начнём?')}</b><div class="row"><button class="btn sm" data-quick="text">${icon('text')} ${T('Matn yozish','Написать текст')}</button><button class="btn sm" data-quick="image">${icon('image')} ${T('Rasm yuklash','Загрузить фото')}</button><button class="btn sm" data-quick="art">${icon('star')} ${T('Stiker tanlash','Выбрать стикер')}</button><button class="btn line sm" data-quick="tpl">${T('Tayyor shablon','Готовый шаблон')}</button></div></div>
    <p class="muted small" id="cmInfo"></p>
    <div id="props" class="panel" hidden></div>
  </section>
  <aside class="right-col stack">
    <div class="panel"><b style="font-size:1.4rem;font-family:var(--display)" id="price"></b><div class="muted small" id="priceNote"></div>
      <label class="f" style="margin-top:12px">${T('Miqdor','Количество')}<input type="number" id="qty" min="1" value="${product(st.pid).min}"></label>
      <details id="bySizes" style="margin-bottom:12px"></details>
      <button class="btn amber block" id="toCart">${T('Savatchaga qo\'shish','В корзину')}</button>
      <div class="row" style="margin-top:10px">${b('save',T('Saqlash','Сохранить'))}${b('view',T('3D maket','3D макет'))}${b('export',T('Chop fayllari','Файлы печати'))}</div></div>
    <div class="panel"><h3>${T('Qatlamlar','Слои')}</h3><div id="layers"></div></div>
  </aside></div>`;

  fabric.Object.prototype.set({transparentCorners: false, cornerColor: '#5B3DF5', borderColor: '#5B3DF5', cornerStyle: 'circle', cornerSize: 11, touchCornerSize: 30});
  const cv = new fabric.Canvas('c', {preserveObjectStacking: true, controlsAboveOverlay: true, allowTouchScrolling: true, selectionKey: ['shiftKey','ctrlKey']});
  const zone = () => product(st.pid).zones[side];
  const zoneCenter = () => { const [x,y,w,h] = zone().rect; return {left: x + w/2, top: y + h/2, originX: 'center', originY: 'center'}; };
  const serialize = () => cv.toObject(PROPS).objects;

  /* ekran o'lchami va zoom */
  function fit() {
    const w = Math.min($('.stage').clientWidth || 500, 700) * zoom;
    cv.setDimensions({width: w + 'px', height: w + 'px'}, {cssOnly: true}); cv.calcOffset();
  }
  /* fon: mahsulot rasmi */
  function background() {
    const c = document.createElement('canvas'); c.width = c.height = 1000;
    const x = c.getContext('2d'); x.scale(2,2); drawProduct(x, st.pid, st.color, side);
    cv.setBackgroundImage(new fabric.Image(c, {scaleX: .5, scaleY: .5}), () => cv.requestRenderAll());
    const [zx,zy,w,h] = zone().rect;
    cv.clipPath = new fabric.Rect({left: zx, top: zy, width: w, height: h, absolutePositioned: true});
    // clipPath fonni qirqmasligi uchun faqat obyektlarga qo'llanadi
    cv.getObjects().forEach(o => o.clipPath = cv.clipPath); cv.clipPath = undefined;
    $('#cmInfo').textContent = `${L(zone().name)}: ${T('chop zonasi','зона печати')} ${zone().cm[0]} × ${zone().cm[1]} ${T('sm','см')}`;
    cv.requestRenderAll();
  }
  cv.on('after:render', () => {
    if (exporting) return;
    const ctx = cv.contextContainer, [x,y,w,h] = zone().rect, r = cv.getRetinaScaling();
    ctx.save(); ctx.setTransform(r,0,0,r,0,0);
    ctx.strokeStyle = colorHex(st.color) === '#FFFFFF' ? '#5B3DF5' : '#FFC233'; ctx.setLineDash([6,4]); ctx.lineWidth = 1.5; ctx.strokeRect(x,y,w,h);
    ctx.setLineDash([]); ctx.lineWidth = .6; ctx.strokeStyle = 'rgba(128,110,220,.6)'; ctx.beginPath();
    if (grid) { for (let i = x + 20; i < x + w; i += 20) { ctx.moveTo(i,y); ctx.lineTo(i,y+h); } for (let j = y + 20; j < y + h; j += 20) { ctx.moveTo(x,j); ctx.lineTo(x+w,j); } }
    ctx.stroke(); ctx.strokeStyle = '#E0325A'; ctx.beginPath();
    if (guides.v) { ctx.moveTo(x+w/2,y); ctx.lineTo(x+w/2,y+h); }
    if (guides.h) { ctx.moveTo(x,y+h/2); ctx.lineTo(x+w,y+h/2); }
    ctx.stroke(); ctx.restore();
  });
  cv.on('object:moving', ({target: o}) => {
    if (!snap) return;
    const [x,y,w,h] = zone().rect; o.setCoords();
    const c = o.getCenterPoint(), r = o.getBoundingRect(true, true);
    let dx = 0, dy = 0; guides = {};
    if (Math.abs(c.x - x - w/2) < 6) { dx = x + w/2 - c.x; guides.v = true; } else if (Math.abs(r.left - x) < 6) dx = x - r.left; else if (Math.abs(r.left + r.width - x - w) < 6) dx = x + w - r.left - r.width;
    if (Math.abs(c.y - y - h/2) < 6) { dy = y + h/2 - c.y; guides.h = true; } else if (Math.abs(r.top - y) < 6) dy = y - r.top; else if (Math.abs(r.top + r.height - y - h) < 6) dy = y + h - r.top - r.height;
    o.left += dx; o.top += dy; o.setCoords();
  });
  cv.on('mouse:up', () => { guides = {}; cv.requestRenderAll(); });

  /* ikki barmoq: kattalashtirish va aylantirish */
  let pinch;
  const two = e => { const [a,c] = e.touches; return {d: Math.hypot(c.clientX-a.clientX, c.clientY-a.clientY), a: Math.atan2(c.clientY-a.clientY, c.clientX-a.clientX) * 180/Math.PI}; };
  const wrap = cv.wrapperEl;
  wrap.addEventListener('touchstart', e => { const o = cv.getActiveObject(); if (e.touches.length === 2 && o && !o.locked) pinch = {...two(e), o, s: [o.scaleX, o.scaleY], angle: o.angle}; }, {passive: true});
  wrap.addEventListener('touchmove', e => {
    if (!pinch || e.touches.length !== 2) return;
    e.preventDefault(); e.stopPropagation();
    const n = two(e), k = n.d / pinch.d, c = pinch.o.getCenterPoint();
    pinch.o.set({scaleX: pinch.s[0]*k, scaleY: pinch.s[1]*k, angle: pinch.angle + n.a - pinch.a});
    pinch.o.setPositionByOrigin(c, 'center', 'center'); pinch.o.setCoords(); cv.requestRenderAll();
  }, {passive: false, capture: true});
  wrap.addEventListener('touchend', () => { if (pinch) { pinch = null; changed(); } });

  /* tarix, avtosaqlash, narx */
  /* zonani fon va chizgilarsiz rasmga olish */
  function snapshot(fn) {
    const bg = cv.backgroundImage; exporting = true; cv.backgroundImage = null;
    const out = fn();
    cv.backgroundImage = bg; exporting = false; cv.requestRenderAll();
    return out;
  }
  function preview() {
    if (!cv.getObjects().length) return null;
    const [left,top,width,height] = zone().rect;
    return snapshot(() => cv.toDataURL({left, top, width, height, multiplier: 2, enableRetinaScaling: false}));
  }
  function persist() {
    st.sides[side] = serialize();
    const p = preview(); if (p) st.previews[side] = p; else delete st.previews[side];
    if (!FIX) store.set('draft', st);
  }
  const usedZones = () => Object.keys(st.sides).filter(k => st.sides[k]?.length && product(st.pid).zones[k]);
  const sizeQty = () => bySize($$('[data-size]'));
  function sizeInputs() {
    const p = product(st.pid), el = $('#bySizes');
    el.hidden = p.sizes.length < 2;
    el.innerHTML = el.hidden ? '' : `<summary>${T('O\'lchamlar bo\'yicha miqdor','Количество по размерам')}</summary><div class="grid small-cards" style="margin-top:8px">${p.sizes.map(s => `<label class="f">${esc(s)}<input type="number" min="0" value="0" data-size="${esc(s)}"></label>`).join('')}</div>`;
    $$('[data-size]', el).forEach(i => i.oninput = price);
  }
  function price() {
    if (!$('#qty')) return;
    const p = product(st.pid), split = sizeQty().qty;
    $('#qty').disabled = split > 0;
    if (split) $('#qty').value = split;
    const q = Math.max(p.min, +$('#qty').value || p.min), u = unitPrice(st.pid, usedZones()), r = bulkRate(q);
    if (!$('#price')) return;
    $('#price').textContent = money(u * q * (1 - r));
    $('#priceNote').textContent = `${money(u)} × ${q}` + (r ? `, ${T('chegirma','скидка')} ${r*100}%` : '') + (p.min > 1 ? `. ${T('Minimal','Минимум')}: ${p.min}` : '');
  }
  function changed() {
    if (loading) return;
    cv.getObjects().forEach(o => { if (!o.clipPath) { const [x,y,w,h] = zone().rect; o.clipPath = new fabric.Rect({left:x, top:y, width:w, height:h, absolutePositioned:true}); o.dirty = true; } });
    hist = hist.slice(0, pos + 1); hist.push(JSON.stringify(serialize())); if (hist.length > 40) hist.shift(); pos = hist.length - 1;
    clearTimeout(saveTimer); saveTimer = setTimeout(persist, 250);
    st.sides[side] = serialize(); layers(); price();
  }
  ['object:added','object:removed','object:modified','text:changed'].forEach(e => cv.on(e, changed));
  addEventListener('beforeunload', persist);

  function restore(objects) {
    return new Promise(res => {
      loading = true; cv.discardActiveObject(); cv.remove(...cv.getObjects());
      fabric.util.enlivenObjects(objects || [], list => { list.forEach(o => cv.add(o)); loading = false; background(); layers(); price(); res(); });
    });
  }
  async function openSide(k) {
    side = k; await document.fonts.ready; await restore(st.sides[k]);
    hist = [JSON.stringify(serialize())]; pos = 0;
    $('#sides').innerHTML = Object.entries(product(st.pid).zones).map(([key, z]) => `<button class="chip" data-side="${key}" aria-pressed="${key === side}">${L(z.name)}${st.sides[key]?.length ? ' ●' : ''}</button>`).join('');
    $$('[data-side]').forEach(btn => btn.onclick = () => { persist(); openSide(btn.dataset.side); });
    showProps();
  }
  const step = async d => { if (!hist[pos + d]) return; pos += d; await restore(JSON.parse(hist[pos])); persist(); showProps(); };

  /* elementlar */
  function add(o, name) {
    o.set({name, ...zoneCenter(), ...(o.presetTop ? {top: o.presetTop} : {})});
    cv.add(o); cv.setActiveObject(o); cv.requestRenderAll();
  }
  const addText = (text, extra = {}) => { const o = new fabric.IText(text, {fontFamily: 'Unbounded', fontWeight: 'bold', fontSize: 26, fill: st.color === 'white' ? '#1D1C22' : '#FFFFFF', textAlign: 'center', ...extra}); const max = zone().rect[2] * .92; if (o.width > max) o.scaleToWidth(max); add(o, T('Matn','Текст')); return o; };
  function addImage(src, name, width = zone().rect[2] * .6) {
    return new Promise(res => fabric.Image.fromURL(src, img => { img.set({srcW: img.width, srcH: img.height}); img.scaleToWidth(width); add(img, name); quality(img); res(img); }));
  }
  /* chop o'lchami uchun aniqlik (DPI) */
  const dpiOf = o => { const z = zone(), cm = o.getScaledWidth() / z.rect[2] * z.cm[0]; return Math.round(o.width / (cm / 2.54)); };
  const isRaster = o => o.type === 'image' && !o.getSrc().startsWith('data:image/svg');
  const quality = o => { if (isRaster(o) && dpiOf(o) < 150) toast(T(`Rasm sifati past (${dpiOf(o)} DPI), chop etishda xira chiqishi mumkin`, `Низкое качество (${dpiOf(o)} DPI), печать может быть размытой`, `Low image quality (${dpiOf(o)} DPI), the print may look blurry`)); };
  cv.on('object:modified', ({target}) => quality(target));

  async function applyTemplate(t) {
    const [,y,w,h] = zone().rect;
    for (const it of t.items) {
      if (it.text) { const o = addText(it.text, {fontSize: it.size * w, fill: it.fill}); o.set('top', y + it.y * h); o.setCoords(); }
      else { const o = await addImage(STICKERS[it.sticker].src, 'Stiker', it.size * w); o.set('top', y + it.y * h); o.setCoords(); }
    }
    cv.discardActiveObject(); cv.requestRenderAll(); persist();
  }

  function readFile(file) {
    if (!file) return;
    if (!/^image\/(png|jpeg|svg\+xml)$/.test(file.type)) return toast(T('Faqat PNG, JPG yoki SVG','Только PNG, JPG или SVG'));
    if (file.size > 20 * 1048576) return toast(T('Fayl 20 MB dan katta','Файл больше 20 МБ'));
    const r = new FileReader();
    r.onload = async () => {
      let src = r.result;
      if (file.type === 'image/svg+xml') src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(await file.text());
      const img = await loadImage(src);
      if (!img) return toast(T('Faylni ochib bo\'lmadi','Не удалось открыть файл'));
      if (Math.max(img.width, img.height) > 1800 && file.type !== 'image/svg+xml') { // brauzer xotirasi uchun
        const k = 1800 / Math.max(img.width, img.height), c = document.createElement('canvas');
        c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        src = c.toDataURL('image/png');
      }
      store.set('files', [{src, name: file.name}, ...store.get('files', [])].slice(0, 6));
      await addImage(src, file.name); tool('image');
    };
    r.readAsDataURL(file);
  }

  /* chap panel */
  function tool(tab) {
    $$('[data-tab]').forEach(x => x.setAttribute('aria-pressed', x.dataset.tab === tab));
    const el = $('#tool'), p = product(st.pid);
    if (tab === 'product') {
      el.innerHTML = `<label class="f">${T('Mahsulot','Товар')}<select id="pid">${PRODUCTS.map(x => `<option value="${x.id}" ${x.id === st.pid ? 'selected' : ''}>${L(x.n)}</option>`).join('')}</select></label>
      <p class="small muted">${T('Mahsulotni almashtirsangiz, dizayn ko\'chib o\'tadi.','При смене товара дизайн переносится.')}</p>
      <div class="row" style="margin-bottom:12px">${COLORS.map(c => `<button class="sw" data-c="${c.id}" style="background:${c.hex}" aria-label="${L(c.n)}" aria-pressed="${c.id === st.color}"></button>`).join('')}</div>
      <label class="f">${T('O\'lcham','Размер')}<select id="size">${p.sizes.map(s => `<option ${s === st.size ? 'selected' : ''}>${s}</option>`).join('')}</select></label>`;
      $('#size').onchange = e => { st.size = e.target.value; persist(); };
      $$('[data-c]', el).forEach(x => x.onclick = () => { st.color = x.dataset.c; background(); persist(); tool('product'); });
      $('#pid').onchange = e => moveTo(e.target.value);
    }
    if (tab === 'text') {
      el.innerHTML = `<label class="f">${T('Matn (bir necha qator mumkin)','Текст (можно в несколько строк)')}<textarea id="tx" rows="3">${T('Matningiz','Ваш текст')}</textarea></label><button class="btn block" id="addTx">${T('Matn qo\'shish','Добавить текст')}</button><p class="small muted" style="margin-top:10px">${T('Qo\'shilgan matnni ikki marta bosib tahrirlang. Sozlamalar maket ostida chiqadi.','Дважды нажмите на текст для правки. Настройки появятся под макетом.')}</p>`;
      $('#addTx').onclick = () => $('#tx').value.trim() && addText($('#tx').value);
    }
    if (tab === 'image') {
      const files = store.get('files', []);
      el.innerHTML = `<label class="f">${T('Rasm yuklash (PNG, JPG, SVG; 20 MB gacha)','Загрузить (PNG, JPG, SVG; до 20 МБ)')}<input type="file" id="up" accept=".png,.jpg,.jpeg,.svg"></label>
      <label class="f">${T('Kameradan olish','Снять камерой')}<input type="file" id="cam" accept="image/png,image/jpeg" capture="environment"></label>
      <label class="check"><input type="checkbox" id="rights" checked>${T('Rasmdan foydalanish huquqim bor','У меня есть права на изображение')}</label>
      <h3 style="margin-top:14px">${T('Mening fayllarim','Мои файлы')}</h3><div class="stick">${files.map((f,i) => `<button data-file="${i}" title="${esc(f.name)}"><img src="${f.src}" alt="${esc(f.name)}"></button>`).join('')}</div>${files.length ? '' : `<p class="muted small">${T('Yuklagan rasmlaringiz shu yerda saqlanadi.','Здесь появятся загруженные изображения.')}</p>`}`;
      const onFile = e => $('#rights').checked ? readFile(e.target.files[0]) : toast(T('Avval huquqni tasdiqlang','Сначала подтвердите права'));
      $('#up').onchange = onFile; $('#cam').onchange = onFile;
      $$('[data-file]', el).forEach(x => x.onclick = () => addImage(files[x.dataset.file].src, files[x.dataset.file].name));
    }
    if (tab === 'art') {
      const shapes = [['rect','▭'],['circle','○'],['tri','△'],['star','☆'],['line','／']];
      el.innerHTML = `<h3>${T('Shakllar','Фигуры')}</h3><div class="row">${shapes.map(([k,i]) => `<button class="btn line sm" data-shape="${k}" aria-label="${k}">${i}</button>`).join('')}</div>
      <h3 style="margin-top:14px">${T('Stikerlar','Стикеры')}</h3><input type="search" id="sq" placeholder="${T('Qidirish','Поиск')}"><select id="sc" style="margin:8px 0"><option value="">${T('Barcha toifalar','Все категории')}</option>${Object.entries(STICKER_CATS).map(([k,v]) => `<option value="${k}">${L(v)}</option>`).join('')}</select><div class="stick" id="sl"></div>`;
      const list = () => { const q = $('#sq').value.toLowerCase(), c = $('#sc').value;
        $('#sl').innerHTML = STICKERS.map((s,i) => (!c || s.cat === c) && s.n.includes(q) ? `<button data-st="${i}" title="${s.n}"><img src="${s.src}" alt="${s.n}"></button>` : '').join('');
        $$('[data-st]', el).forEach(x => x.onclick = () => addImage(STICKERS[x.dataset.st].src, 'Stiker', zone().rect[2] * .45)); };
      $('#sq').oninput = list; $('#sc').onchange = list; list();
      $$('[data-shape]', el).forEach(x => x.onclick = () => {
        const f = {fill: '#5B3DF5', stroke: '#17151F', strokeWidth: 0, strokeUniform: true}, k = x.dataset.shape;
        const star = Array.from({length: 10}, (_,i) => { const r = i % 2 ? 17 : 40, a = Math.PI * i / 5 - Math.PI/2; return {x: r*Math.cos(a), y: r*Math.sin(a)}; });
        add(k === 'rect' ? new fabric.Rect({...f, width: 70, height: 50}) : k === 'circle' ? new fabric.Circle({...f, radius: 32}) : k === 'tri' ? new fabric.Triangle({...f, width: 65, height: 58}) : k === 'star' ? new fabric.Polygon(star, f) : new fabric.Line([0,0,80,0], {stroke: '#5B3DF5', strokeWidth: 5}), T('Shakl','Фигура'));
      });
    }
    if (tab === 'tpl') {
      el.innerHTML = `<div class="stick" style="grid-template-columns:1fr 1fr">${TEMPLATES.map((t,i) => `<button data-tpl="${i}" title="${L(t.n)}"><img alt="${L(t.n)}"></button>`).join('')}</div>`;
      $$('[data-tpl]', el).forEach(async x => { x.onclick = () => applyTemplate(TEMPLATES[x.dataset.tpl]); $('img', x).src = await templatePreview(TEMPLATES[x.dataset.tpl]); });
    }
  }

  /* dizaynni boshqa mahsulotga ko'chirish: zona ichidagi nisbiy joy saqlanadi */
  async function moveTo(pid) {
    persist();
    const from = product(st.pid).zones, to = product(pid).zones, sides = {}, previews = {};
    for (const [k, objs] of Object.entries(st.sides)) {
      if (!objs.length) continue;
      const dest = to[k] ? k : Object.keys(to).find(x => !st.sides[x]?.length && !sides[x]) || Object.keys(to)[0];
      const [ax,ay,aw,ah] = from[k].rect, [bx,by,bw,bh] = to[dest].rect, s = Math.min(bw/aw, bh/ah);
      sides[dest] = [...(sides[dest] || []), ...objs.map(o => ({...o, clipPath: undefined, left: bx + bw/2 + (o.left - ax - aw/2) * s, top: by + bh/2 + (o.top - ay - ah/2) * s, scaleX: o.scaleX * s, scaleY: o.scaleY * s}))];
    }
    st.pid = pid; st.sides = sides; st.previews = previews; st.id = null;
    st.size = product(pid).sizes[0]; $('#qty').value = product(pid).min; sizeInputs();
    for (const k of Object.keys(sides).reverse()) { await openSide(k); changed(); persist(); }
    await openSide(firstSide(pid)); tool('product');
  }

  /* tanlangan element sozlamalari */
  function showProps() {
    const o = cv.getActiveObject(), el = $('#props');
    el.hidden = !o; if (!o) return;
    const many = o.type === 'activeSelection', text = o.type === 'i-text', img = o.type === 'image', shape = !many && !text && !img && o.type !== 'group';
    const hex = v => /^#[0-9a-f]{6}$/i.test(v) ? v : '#000000';
    const range = (id, label, min, max, val, step = 1) => `<label class="f">${label}<input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
    const fl = n => o.filters?.find(f => f?.type === n);
    let html = `<div class="row" style="margin-bottom:10px">${b('dup',T('Nusxa','Копия'))}${b('del',T('O\'chirish','Удалить'))}${b('fw','↑',T('Oldinga','Вперёд'))}${b('bw','↓',T('Orqaga','Назад'))}
      ${many ? b('grp',T('Guruhlash','Сгруппировать')) : ''}${o.type === 'group' ? b('ungrp',T('Guruhdan chiqarish','Разгруппировать')) : ''}
      ${b('al','⇤',T('Chapga','Влево'))}${b('ac','↔',T('Markazga','По центру'))}${b('ar','⇥',T('O\'ngga','Вправо'))}${b('flip','⇋',T('Aks ettirish','Отразить'))}</div><div class="grid" style="gap:10px;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">`;
    if (text) html += `<label class="f">${T('Shrift','Шрифт')}<select id="ff">${FONTS.map(f => `<option ${f === o.fontFamily ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
      <label class="f">${T('O\'lcham','Размер')}<input type="number" id="fs" min="6" max="200" value="${Math.round(o.fontSize)}"></label>
      <label class="f">${T('Rang','Цвет')}<input type="color" id="fill" value="${hex(o.fill)}"></label>
      <label class="f">HEX / RGB<input id="hex" value="${esc(o.fill)}"></label>
      <div class="row">${b('bold','<b>B</b>')}${b('ital','<i>I</i>')}${b('und','<u>U</u>')}</div>
      <label class="f">${T('Tekislash','Выравнивание')}<select id="ta">${[['left','Chapga','Слева'],['center','Markazga','По центру'],['right','O\'ngga','Справа']].map(([v,u,r]) => `<option value="${v}" ${o.textAlign === v ? 'selected' : ''}>${T(u,r)}</option>`).join('')}</select></label>
      ${range('cs',T('Harflar oralig\'i','Интервал букв'),-50,500,o.charSpacing,10)}${range('lh',T('Qatorlar oralig\'i','Интервал строк'),.7,2.5,o.lineHeight,.05)}
      <label class="f">${T('Kontur rangi','Цвет обводки')}<input type="color" id="sk" value="${hex(o.stroke)}"></label>${range('sw',T('Kontur qalinligi','Толщина обводки'),0,4,o.stroke ? o.strokeWidth : 0,.2)}
      <label class="check"><input type="checkbox" id="sh" ${o.shadow ? 'checked' : ''}>${T('Soya','Тень')}</label>
      <label class="f">${T('Egri chiziq','По кривой')}<select id="ct">${[['','Yo\'q','Нет'],['arc','Yoy','Дуга'],['wave','To\'lqin','Волна']].map(([v,u,r]) => `<option value="${v}" ${(o.curveType || '') === v ? 'selected' : ''}>${T(u,r)}</option>`).join('')}</select></label>
      ${range('cur',T('Egrilik','Изгиб'),-60,60,o.curve || 30)}`;
    if (shape) html += `<label class="f">${T('Rang','Цвет')}<input type="color" id="fill" value="${hex(o.type === 'line' ? o.stroke : o.fill)}"></label>${o.type === 'line' ? '' : `<label class="f">${T('Kontur rangi','Цвет обводки')}<input type="color" id="sk" value="${hex(o.stroke)}"></label>`}${range('sw',T('Qalinlik','Толщина'),0,12,o.strokeWidth,.5)}`;
    if (img) html += `${range('br',T('Yorqinlik','Яркость'),-.6,.6,fl('Brightness')?.brightness || 0,.05)}${range('co',T('Kontrast','Контраст'),-.6,.6,fl('Contrast')?.contrast || 0,.05)}${range('op',T('Shaffoflik','Прозрачность'),.1,1,o.opacity,.05)}
      <label class="check"><input type="checkbox" id="gr" ${fl('Grayscale') ? 'checked' : ''}>${T('Qora-oq','Чёрно-белое')}</label><div class="row">${b('nobg',T('Fonni olib tashlash','Убрать фон'))}${b('crop',T('Kesish','Обрезать'))}</div>`;
    el.innerHTML = html + '</div>' + (img && isRaster(o) ? `<p class="small ${dpiOf(o) < 150 ? 'err' : 'ok'}">${dpiOf(o)} DPI</p>` : '');
    const on = (id, fn, ev = 'oninput') => { const e = $('#' + id, el); if (e) e[ev] = () => fn(e.value, e); };
    const set = props => { o.set(props); o.setCoords(); cv.requestRenderAll(); changed(); };
    on('del', () => { const list = cv.getActiveObjects(); cv.discardActiveObject(); cv.remove(...list); }, 'onclick');
    on('dup', () => duplicate(), 'onclick');
    on('fw', () => { cv.bringForward(o); changed(); }, 'onclick'); on('bw', () => { cv.sendBackwards(o); changed(); }, 'onclick');
    on('grp', () => { o.toGroup(); cv.getActiveObject().name = T('Guruh','Группа'); cv.requestRenderAll(); changed(); showProps(); }, 'onclick');
    on('ungrp', () => { o.toActiveSelection(); cv.requestRenderAll(); changed(); showProps(); }, 'onclick');
    const align = kind => {
      const [x,,w] = zone().rect;
      const list = cv.getActiveObjects(); cv.discardActiveObject();
      list.forEach(i => { i.setCoords(); const r = i.getBoundingRect(true,true); i.left += kind === 'l' ? x - r.left : kind === 'r' ? x + w - r.left - r.width : x + w/2 - r.left - r.width/2; i.setCoords(); });
      cv.setActiveObject(list.length > 1 ? new fabric.ActiveSelection(list, {canvas: cv}) : list[0]); cv.requestRenderAll(); changed();
    };
    on('al', () => align('l'), 'onclick'); on('ac', () => align('c'), 'onclick'); on('ar', () => align('r'), 'onclick');
    on('flip', () => set({flipX: !o.flipX}), 'onclick');
    on('ff', async v => { await document.fonts.load(`700 20px "${v}"`); fabric.util.clearFabricFontCache(v); set({fontFamily: v}); curve(); });
    on('fs', v => { set({fontSize: Math.max(6, +v || 6)}); curve(); });
    on('fill', v => { set(o.type === 'line' ? {stroke: v} : {fill: v}); if ($('#hex', el)) $('#hex', el).value = v; });
    on('hex', v => CSS.supports('color', v) && set({fill: v}), 'onchange');
    on('bold', () => set({fontWeight: o.fontWeight === 'bold' ? 'normal' : 'bold'}), 'onclick');
    on('ital', () => set({fontStyle: o.fontStyle === 'italic' ? 'normal' : 'italic'}), 'onclick');
    on('und', () => set({underline: !o.underline}), 'onclick');
    on('ta', v => set({textAlign: v})); on('cs', v => { set({charSpacing: +v}); curve(); }); on('lh', v => set({lineHeight: +v}));
    on('sk', v => set({stroke: v, strokeWidth: o.strokeWidth || 1, paintFirst: 'stroke'}));
    on('sw', v => set({strokeWidth: +v, stroke: +v ? $('#sk', el)?.value || o.stroke : o.type === 'line' ? o.stroke : null, paintFirst: 'stroke'}));
    on('sh', (_, e) => set({shadow: e.checked ? new fabric.Shadow({color: 'rgba(0,0,0,.45)', blur: 5, offsetX: 3, offsetY: 3}) : null}), 'onchange');
    function curve() {
      const type = $('#ct', el)?.value; if (!text) return;
      const amt = +$('#cur', el).value;
      o.curveType = type; o.curve = amt;
      if (!type) { o.set({path: null}); o.initDimensions(); return set({}); }
      o.set({path: null, text: o.text.replace(/\n/g, ' ')}); o.initDimensions();
      const w = o.width * 1.02, h = amt * w / 150;
      const d = type === 'arc' ? `M 0 0 Q ${w/2} ${-h*2} ${w} 0` : `M 0 0 C ${w*.25} ${-h} ${w*.25} ${-h} ${w*.5} 0 S ${w*.75} ${h} ${w} 0`;
      o.set({path: new fabric.Path(d, {fill: '', stroke: null, visible: false})}); o.initDimensions(); o.dirty = true; set({});
    }
    on('ct', curve); on('cur', curve);
    const filter = (type, f) => { o.filters = (o.filters || []).filter(x => x && x.type !== type); if (f) o.filters.push(f); o.applyFilters(); set({}); };
    on('br', v => filter('Brightness', +v && new fabric.Image.filters.Brightness({brightness: +v})));
    on('co', v => filter('Contrast', +v && new fabric.Image.filters.Contrast({contrast: +v})));
    on('gr', (_, e) => filter('Grayscale', e.checked && new fabric.Image.filters.Grayscale()), 'onchange');
    on('op', v => set({opacity: +v}));
    on('nobg', () => removeBg(o), 'onclick');
    on('crop', () => cropDialog(o), 'onclick');
  }
  function duplicate() {
    const o = cv.getActiveObject(); if (!o) return;
    o.clone(c => {
      cv.discardActiveObject(); c.set({left: c.left + 10, top: c.top + 10});
      if (c.type === 'activeSelection') { c.canvas = cv; c.forEachObject(i => cv.add(i)); c.setCoords(); } else cv.add(c);
      cv.setActiveObject(c); cv.requestRenderAll();
    }, PROPS);
  }
  const imageData = o => { const e = o._originalElement, c = document.createElement('canvas'); c.width = e.naturalWidth || e.width; c.height = e.naturalHeight || e.height; c.getContext('2d').drawImage(e, 0, 0, c.width, c.height); return c; };
  const replaceSrc = (o, canvas) => o.setSrc(canvas.toDataURL('image/png'), () => { o.set({width: canvas.width, height: canvas.height}); o.applyFilters(); o.setCoords(); cv.requestRenderAll(); changed(); showProps(); });
  /* oddiy fon: burchak rangiga o'xshash, chetdan tutashgan piksellar shaffof bo'ladi */
  function removeBg(o) {
    const c = imageData(o), x = c.getContext('2d'), d = x.getImageData(0,0,c.width,c.height), p = d.data, W = c.width, H = c.height;
    const base = [p[0],p[1],p[2]], seen = new Uint8Array(W*H), stack = [];
    for (let i = 0; i < W; i++) stack.push(i, i + W*(H-1));
    for (let j = 0; j < H; j++) stack.push(j*W, j*W + W-1);
    while (stack.length) {
      const i = stack.pop(); if (seen[i]) continue; seen[i] = 1;
      const k = i*4; if (p[k+3] && Math.abs(p[k]-base[0]) + Math.abs(p[k+1]-base[1]) + Math.abs(p[k+2]-base[2]) > 70) continue;
      p[k+3] = 0;
      if (i % W) stack.push(i-1); if (i % W < W-1) stack.push(i+1); if (i >= W) stack.push(i-W); if (i < W*(H-1)) stack.push(i+W);
    }
    x.putImageData(d,0,0); replaceSrc(o, c);
  }
  function cropDialog(o) {
    const d = modal(`<h2>${T('Rasmni kesish','Обрезка')}</h2>${[['l','Chapdan','Слева'],['r','O\'ngdan','Справа'],['t','Tepadan','Сверху'],['bt','Pastdan','Снизу']].map(([k,u,r]) => `<label class="f">${T(u,r)} (%)<input type="range" id="${k}" min="0" max="45" value="0"></label>`).join('')}<button class="btn" id="do">${T('Kesish','Обрезать')}</button>`);
    $('#do', d).onclick = () => {
      const s = imageData(o), v = k => +$('#' + k, d).value / 100, c = document.createElement('canvas');
      c.width = s.width * (1 - v('l') - v('r')); c.height = s.height * (1 - v('t') - v('bt'));
      c.getContext('2d').drawImage(s, s.width*v('l'), s.height*v('t'), c.width, c.height, 0, 0, c.width, c.height);
      d.close(); replaceSrc(o, c);
    };
  }

  /* qatlamlar paneli: tepadagi element birinchi */
  function layers() {
    const list = cv.getObjects(), active = cv.getActiveObjects();
    $('#quick').hidden = list.length > 0;
    $('#layers').innerHTML = list.length ? list.map((o,i) => `<div class="layer ${active.includes(o) ? 'sel' : ''}" data-i="${i}"><span data-a="sel">${esc(o.text || o.name || o.type)}</span>
      <button data-a="up" title="${T('Oldinga','Вперёд')}">↑</button><button data-a="down" title="${T('Orqaga','Назад')}">↓</button><button data-a="eye" title="${T('Yashirish','Скрыть')}">${o.visible ? '👁' : '—'}</button><button data-a="lock" title="${T('Qulflash','Заблокировать')}">${o.locked ? '🔒' : '🔓'}</button><button data-a="ren" title="${T('Nomlash','Переименовать')}">✎</button></div>`).reverse().join('') : `<p class="muted small">${T('Hozircha bo\'sh. Matn, rasm yoki stiker qo\'shing.','Пока пусто. Добавьте текст, фото или стикер.')}</p>`;
    $$('.layer button, .layer span').forEach(x => x.onclick = () => {
      const o = list[x.parentElement.dataset.i], a = x.dataset.a;
      if (a === 'sel') { if (!o.locked && o.visible) cv.setActiveObject(o); }
      if (a === 'up') cv.bringForward(o); if (a === 'down') cv.sendBackwards(o);
      if (a === 'eye') { o.visible = !o.visible; cv.discardActiveObject(); }
      if (a === 'lock') { const v = !o.locked; o.set({locked: v, selectable: !v, evented: !v}); cv.discardActiveObject(); }
      if (a === 'ren') { const n = prompt(T('Qatlam nomi','Название слоя'), o.text || o.name); if (n) o.name = n; }
      cv.requestRenderAll(); if (a !== 'sel') changed(); else layers();
    });
  }
  ['selection:created','selection:updated','selection:cleared'].forEach(e => cv.on(e, () => { showProps(); layers(); }));

  /* saqlash, ulashish, chop fayllari */
  function saveDesign() {
    persist();
    const user = me();
    if (!user) { toast(T('Saqlash uchun kiring. Dizayningiz yo\'qolmaydi.','Войдите, чтобы сохранить. Дизайн не пропадёт.')); setTimeout(() => location.href = 'auth.html?next=constructor.html', 1200); return false; }
    const d = modal(`<h2>${T('Dizaynni saqlash','Сохранить дизайн')}</h2><label class="f">${T('Nomi','Название')}<input id="nm" value="${esc(st.name)}" maxlength="40"></label><label class="check"><input type="checkbox" id="pub" ${st.public ? 'checked' : ''}>${T('Galereyaga joylash (boshqalar buyurtma qila oladi)','Опубликовать в галерее (другие смогут заказать)')}</label><p><button class="btn" id="ok">${T('Saqlash','Сохранить')}</button></p>`);
    $('#ok', d).onclick = async () => {
      st.name = $('#nm', d).value.trim() || T('Nomsiz dizayn','Без названия'); st.public = $('#pub', d).checked;
      const r = await api('designs/save', st);
      if (!r) return;
      st.id = r.id; st.owner = user.id;
      if (store.set('draft', st)) { d.close(); toast(T('Saqlandi','Сохранено')); }
    };
  }
  async function inlineImages(svgText) {
    const links = [...new Set([...svgText.matchAll(/xlink:href="([^"]*\/media\/[0-9a-f]{40})"/g)].map(m => m[1]))];
    for (const link of links) svgText = svgText.split(link).join(await readDataURL(await (await fetch(link)).blob()));
    return svgText;
  }
  /* har bir zona uchun 300 DPI PNG va SVG, hamda ishlab chiqarish varag'i */
  async function exportFiles() {
    persist();
    const zones = usedZones(); if (!zones.length) return toast(T('Avval dizayn qo\'shing','Сначала добавьте дизайн'));
    const current = side, files = [], warnings = [];
    for (const k of zones) {
      await openSide(k);
      const [x,y,w,h] = zone().rect, mult = zone().cm[0] / 2.54 * 300 / w;
      cv.getObjects().forEach(o => {
        const r = o.getBoundingRect(true,true);
        if (r.left < x-1 || r.top < y-1 || r.left+r.width > x+w+1 || r.top+r.height > y+h+1) warnings.push(T('Element zonadan chiqib ketgan','Элемент выходит за зону'));
        if (isRaster(o) && dpiOf(o) < 150) warnings.push(T('Past aniqlikdagi rasm','Изображение низкого разрешения'));
        if (o.type === 'i-text' && o.fontSize * o.scaleY / w * zone().cm[0] < .4) warnings.push(T('Juda mayda matn','Слишком мелкий текст'));
        if (o.strokeWidth && o.strokeWidth * o.scaleY / w * zone().cm[0] < .03) warnings.push(T('Juda yupqa chiziq','Слишком тонкая линия'));
      });
      const [png, svgText] = snapshot(() => [
        cv.toDataURL({left:x, top:y, width:w, height:h, multiplier: mult, enableRetinaScaling: false}),
        cv.toSVG({viewBox: {x, y, width:w, height:h}, width: zone().cm[0] + 'cm', height: zone().cm[1] + 'cm'})
      ]);
      files.push({k, png, svgText: await inlineImages(svgText), z: zone()});
    }
    await openSide(current);
    const sheet = `PrintDesign tech pack\n${L(product(st.pid).n)}, ${L(COLORS.find(c => c.id === st.color).n)}, ${st.size}, ${$('#qty').value} ${T('dona','шт.')}\n${T('Usul','Метод')}: ${product(st.pid).method}\n` + files.map(f => `${L(f.z.name)}: ${f.z.cm[0]} x ${f.z.cm[1]} cm, ${T('zonaning yuqori chetidan boshlanadi','от верхнего края зоны')}`).join('\n') + `\n${T('Rang rejimi: RGB (CMYK ga serverda o\'tkaziladi)','Цвет: RGB (перевод в CMYK на сервере)')}`;
    const d = modal(`<h2>${T('Chop etish fayllari','Файлы для печати')}</h2>${warnings.length ? `<div class="note">${[...new Set(warnings)].join('<br>')}</div>` : `<p class="ok">${T('Tekshiruvdan o\'tdi','Проверка пройдена')}</p>`}${files.map((f,i) => `<div class="row" style="margin:8px 0"><b style="flex:1">${L(f.z.name)}</b><button class="btn sm" data-png="${i}">PNG 300 DPI</button><button class="btn line sm" data-svg="${i}">SVG</button></div>`).join('')}<button class="btn line sm" id="tp">${T('Tech pack yuklab olish','Скачать tech pack')}</button>`);
    $$('[data-png]', d).forEach(x => x.onclick = () => { const f = files[x.dataset.png]; download(`${st.pid}-${f.k}.png`, f.png); });
    $$('[data-svg]', d).forEach(x => x.onclick = () => { const f = files[x.dataset.svg]; downloadText(`${st.pid}-${f.k}.svg`, f.svgText, 'image/svg+xml'); });
    $('#tp', d).onclick = () => downloadText('tech-pack.txt', sheet, 'text/plain;charset=utf-8');
  }

  $$('[data-tab]').forEach(x => x.onclick = () => tool(x.dataset.tab));
  $$('[data-quick]').forEach(x => x.onclick = () => {
    const k = x.dataset.quick; tool(k);
    if (k === 'text') { const o = addText(T('Matningiz','Ваш текст')); o.enterEditing(); o.selectAll(); }
    if (k === 'image') $('#up').click();
    if (k !== 'image' && k !== 'text') $('.left-col').scrollIntoView({behavior: 'smooth', block: 'nearest'});
  });
  $('#undo').onclick = () => step(-1); $('#redo').onclick = () => step(1);
  $('#zi').onclick = () => { zoom = Math.min(2.5, zoom + .25); fit(); }; $('#zo').onclick = () => { zoom = Math.max(.5, zoom - .25); fit(); };
  $('#grid').onchange = e => { grid = e.target.checked; cv.requestRenderAll(); }; $('#snap').onchange = e => snap = e.target.checked;
  $('#qty').oninput = price;
  $('#save').onclick = saveDesign;
  $('#view').onclick = () => { persist(); location.href = 'mockup.html'; };
  $('#export').onclick = exportFiles;
  $('#toCart').onclick = () => {
    persist();
    if (!usedZones().length) return toast(T('Avval dizayn qo\'shing','Сначала добавьте дизайн'));
    const p = product(st.pid), split = sizeQty();
    if (split.qty && split.qty < p.min) return toast(T(`Minimal miqdor: ${p.min}`, `Минимум: ${p.min}`, `Minimum quantity: ${p.min}`));
    const amount = split.qty ? split : {size: st.size, qty: Math.max(p.min, +$('#qty').value || p.min)};
    addToCart({pid: st.pid, color: st.color, ...amount, price: unitPrice(st.pid, usedZones()), previews: {...st.previews}, sides: structuredClone(st.sides)});
  };
  document.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || cv.getActiveObject()?.isEditing) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); step(e.shiftKey ? 1 : -1); }
    if (e.key === 'Delete' || e.key === 'Backspace') { const l = cv.getActiveObjects(); cv.discardActiveObject(); if (l.length) cv.remove(...l); }
  });
  addEventListener('resize', fit);

  sizeInputs(); FONTS.push(...customFonts().map(f => f.name).filter(n => !FONTS.includes(n)));
  fit(); tool('product'); await openSide(side);
  if (FIX) {
    // mahsulot, rang va o'lcham o'zgarmaydi: faqat dizayn tuzatiladi
    $('.right-col .panel').innerHTML = `<h3>${esc(FIX.id)}: ${T('dizaynni tuzatish','исправление дизайна')}</h3><p class="note">${esc(orders().find(o => o.id === FIX.id)?.problem || '')}</p><button class="btn amber block" id="sendFix">${T('Tuzatilganini yuborish','Отправить исправление')}</button>`;
    $('[data-tab=product]').hidden = true; tool('text');
    $('#sendFix').onclick = async () => {
      persist();
      if (await api('orders/fix', {...FIX, sides: st.sides, previews: st.previews})) location.href = 'order.html?id=' + FIX.id;
    };
  }
  if (qs.get('template')) { const t = TEMPLATES.find(t => t.id === qs.get('template')); if (t) await applyTemplate(t); }
  const word = (qs.get('text') || '').slice(0, 14);
  if (word) { const [, y, , h] = zone().rect, o = addText(word, {fill: ['black','violet','red','green'].includes(st.color) ? '#FFC233' : '#5B3DF5'}); o.set('top', y + h * .28); o.setCoords(); }
  if (qs.get('sticker') && STICKERS[qs.get('sticker')]) { const [, y, w, h] = zone().rect, o = await addImage(STICKERS[qs.get('sticker')].src, 'Stiker', Math.min(w, h) * .45); if (word) { o.set('top', y + h * .66); o.setCoords(); } }
  cv.discardActiveObject(); cv.requestRenderAll();
  if (location.search && !FIX) history.replaceState(null, '', location.pathname); // yangilanganda takror qo'shilmasin
  if (!FIX) { price(); persist(); }
});
