/* Mahsulot maketi: shakllar 500x500 maydonda chiziladi */
const SHAPES = {
  tee:'M190 62 L120 88 L42 172 L92 222 L130 190 L130 440 L370 440 L370 190 L408 222 L458 172 L380 88 L310 62 C296 98 204 98 190 62Z',
  long:'M190 62 L118 90 L72 170 L44 380 L98 392 L130 230 L130 440 L370 440 L370 230 L402 392 L456 380 L428 170 L382 90 L310 62 C296 98 204 98 190 62Z',
  hood:'M190 110 C170 20 330 20 310 110 L382 130 L428 200 L456 400 L402 412 L370 262 L370 450 L130 450 L130 262 L98 412 L44 400 L72 200 L118 130Z',
  sleeve:'M178 70 L322 70 C355 120 352 200 330 430 L170 430 C148 200 145 120 178 70Z',
  cap:'M105 300 C100 190 170 130 250 130 C330 130 400 190 395 300 C470 310 478 355 440 365 C350 325 150 325 60 365 C22 355 30 310 105 300Z',
  bag:'M110 180 L180 180 C180 30 320 30 320 180 L390 180 L405 450 L95 450Z M200 180 L300 180 C300 68 200 68 200 180Z',
  mug:'M115 130 L325 130 L325 150 C450 135 450 330 325 330 L325 380 C325 400 115 400 115 380Z M325 190 L325 290 C390 290 390 185 325 190Z',
  thermos:'M215 50 L285 50 L285 105 C310 130 312 150 312 170 L312 440 C312 465 188 465 188 440 L188 170 C188 150 190 130 215 105Z',
  phonecase:'M190 60 L310 60 C335 60 345 72 345 95 L345 420 C345 445 335 455 310 455 L190 455 C165 455 155 445 155 420 L155 95 C155 72 165 60 190 60Z',
  pillow:'M70 70 C160 95 340 95 430 70 C405 160 405 340 430 430 C340 405 160 405 70 430 C95 340 95 160 70 70Z',
  poster:'M115 45 L385 45 L385 440 L115 440Z'
};
const baseOf = pid => product(pid).base || pid;
const shapeFor = (pid, side) => side === 'sleeve' ? 'sleeve' : (SHAPES[baseOf(pid)] ? baseOf(pid) : {tshirt:'tee',polo:'tee',sweatshirt:'long',jacket:'long',hoodie:'hood',cap:'cap',bag:'bag',mug:'mug',thermos:'thermos',phonecase:'phonecase',pillow:'pillow',poster:'poster'}[baseOf(pid)]);

function drawProduct(ctx, pid, color, side) {
  const hex = colorHex(color), shape = new Path2D(SHAPES[shapeFor(pid, side)]);
  ctx.save(); // yumshoq soya
  ctx.shadowColor = 'rgba(30,20,70,.22)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 18;
  ctx.fillStyle = hex; ctx.fill(shape, 'evenodd');
  ctx.restore();
  ctx.save();
  ctx.clip(shape, 'evenodd');
  const shade = (g, stops) => { stops.forEach(([p, c]) => g.addColorStop(p, c)); ctx.fillStyle = g; ctx.fillRect(0, 0, 500, 500); };
  const dark = a => `rgba(18,8,45,${a})`, light = a => `rgba(255,255,255,${a})`;
  // hajm: chetlar qoraroq, o'rtasi yorug'roq
  shade(ctx.createLinearGradient(30, 0, 470, 0), [[0,dark(.28)],[.2,dark(.03)],[.36,light(.1)],[.55,dark(0)],[.76,dark(.07)],[1,dark(.3)]]);
  shade(ctx.createRadialGradient(190, 150, 10, 190, 150, 260), [[0,light(.22)],[1,light(0)]]);
  shade(ctx.createLinearGradient(0, 300, 0, 480), [[0,dark(0)],[1,dark(.14)]]);
  // mato burmalari
  ctx.lineCap = 'round'; ctx.filter = 'blur(6px)';
  [[150,210,175,300,160,400],[345,200,325,310,350,420],[215,380,250,395,300,385]].forEach(([a,b,c,d,e,f]) => {
    ctx.beginPath(); ctx.moveTo(a,b); ctx.quadraticCurveTo(c,d,e,f); ctx.strokeStyle = dark(.09); ctx.lineWidth = 9; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(a+12,b); ctx.quadraticCurveTo(c+12,d,e+12,f); ctx.strokeStyle = light(.12); ctx.lineWidth = 7; ctx.stroke();
  });
  ctx.filter = 'none';
  // chok chizig'i
  ctx.setLineDash([4, 4]); ctx.lineWidth = 13; ctx.strokeStyle = 'rgba(128,120,150,.35)'; ctx.stroke(shape);
  ctx.setLineDash([]); ctx.lineWidth = 10; ctx.strokeStyle = hex; ctx.globalAlpha = .75; ctx.stroke(shape); ctx.globalAlpha = 1;
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(60,50,90,.35)'; ctx.lineWidth = 2; ctx.stroke(shape);
  ctx.strokeStyle = 'rgba(128,120,150,.45)'; ctx.beginPath();
  ctx.restore();
  ctx.save(); ctx.strokeStyle = 'rgba(128,120,150,.55)'; ctx.lineWidth = 2; ctx.beginPath();
  pid = baseOf(pid);
  ctx.save();
  ctx.strokeStyle = 'rgba(60,50,90,.35)'; ctx.lineWidth = 2; ctx.stroke(shape);
  ctx.strokeStyle = 'rgba(128,120,150,.45)'; ctx.beginPath();
  if (side !== 'sleeve') {
    if (['tshirt','polo','sweatshirt','jacket'].includes(pid)) { if (side === 'back') { ctx.moveTo(192,66); ctx.quadraticCurveTo(250,84,308,66); } else { ctx.moveTo(196,64); ctx.bezierCurveTo(215,112,285,112,304,64); } }
    if (pid === 'polo' && side === 'front') { ctx.moveTo(250,100); ctx.lineTo(250,160); ctx.moveTo(190,62); ctx.lineTo(225,108); ctx.lineTo(250,92); ctx.lineTo(275,108); ctx.lineTo(310,62); }
    if (pid === 'jacket' && side === 'front') { ctx.moveTo(250,92); ctx.lineTo(250,440); }
    if (pid === 'hoodie') { ctx.moveTo(190,110); ctx.bezierCurveTo(205,170,295,170,310,110); if (side === 'front') { ctx.moveTo(172,400); ctx.lineTo(195,325); ctx.lineTo(305,325); ctx.lineTo(328,400); } }
    if (pid === 'cap') { ctx.moveTo(105,300); ctx.quadraticCurveTo(250,265,395,300); ctx.moveTo(250,130); ctx.lineTo(250,170); }
    if (pid === 'phonecase') { ctx.roundRect ? ctx.roundRect(178,80,80,80,18) : ctx.rect(178,80,80,80); }
    if (pid === 'thermos') { ctx.moveTo(215,105); ctx.lineTo(285,105); }
  }
  ctx.stroke();
  ctx.restore();
}
const loadImage = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

/* canvasga mahsulot + dizayn (zona ichidagi PNG) */
async function renderMockup(canvas, pid, color, side, preview) {
  const size = canvas.width, ctx = canvas.getContext('2d');
  const img = preview ? await loadImage(preview) : null;
  ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,size,size); ctx.scale(size/500, size/500);
  drawProduct(ctx, pid, color, side);
  const zone = product(pid).zones[side];
  if (img && zone) {
    const [x, y, w, h] = zone.rect, k = Math.min(w / img.width, h / img.height);
    ctx.drawImage(img, x + (w - img.width * k) / 2, y + (h - img.height * k) / 2, img.width * k, img.height * k);
  }
}
const firstSide = pid => Object.keys(product(pid).zones)[0];

/* HTML ichidagi <canvas data-mock="pid|color|side|designKey"> larni chizadi */
const tplCache = {};
function paintMocks(root = document, previews = {}) {
  $$('canvas[data-mock]', root).forEach(async c => {
    const [pid, color, side, key] = c.dataset.mock.split('|');
    c.width = c.height = 440;
    let art = previews[key];
    const tpl = !art && TEMPLATES.find(t => t.id === key);
    if (tpl) { // to'q rangli mahsulotda yozuv oq bo'ladi
      const light = ['black','violet','red','green'].includes(color) ? '#FFFFFF' : null;
      art = await (tplCache[key + light] = tplCache[key + light] || templatePreview(tpl, 328, 436, light));
    }
    renderMockup(c, pid, color, side || firstSide(pid), art);
  });
}
const mockTag = (pid, color = 'white', side = '', key = '') => `<canvas data-mock="${pid}|${color}|${side}|${key}" aria-label="${esc(L(product(pid).n))}" role="img"></canvas>`;

/* shablonni alohida rasmga aylantirish (katalog va galereya uchun) */
async function templatePreview(tpl, w = 328, h = 436, textColor) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); await document.fonts.ready; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const it of tpl.items) {
    if (it.text) { ctx.fillStyle = textColor || it.fill; let fs = it.size * w; ctx.font = `700 ${fs}px Unbounded`; const tw = ctx.measureText(it.text).width; if (tw > w*.94) ctx.font = `700 ${fs*w*.94/tw}px Unbounded`; ctx.fillText(it.text, w/2, it.y*h); }
    else { const img = await loadImage(STICKERS[it.sticker].src), s = it.size * w; ctx.drawImage(img, (w-s)/2, it.y*h - s/2, s, s); }
  }
  return c.toDataURL('image/png');
}
