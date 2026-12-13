/* Kengaytirilgan katalog, stikerlar, shablonlar, narx qoidalari, namunaviy sharhlar */
const ONE = (name, rect, cm) => ({front: Z(name, rect, cm)});
const FRONT = ['Old tomon','Перед'], SURF = ['Yuza','Поверхность'];
const P = (id, cat, uz, ru, price, fuz, fru, method, days, pop, sizes, zones, extra = {}) => ({id, cat, n: [uz, ru], price, fabric: [fuz, fru], method, min: 1, days, pop, added: 20 + PRODUCTS.length, sizes, zones, ...extra});
[
  ['longsleeve','clothes','Uzun yengli futbolka','Лонгслив',89000,'100% paxta','100% хлопок','DTF',3,61,APPAREL,TOP_ZONES,{base:'sweatshirt'}],
  ['oversize','clothes','Oversize futbolka','Оверсайз футболка',98000,'Paxta, 220 g/m²','Хлопок, 220 г/м²','DTF',3,93,APPAREL,TOP_ZONES,{base:'tshirt'}],
  ['kids','clothes','Bolalar futbolkasi','Детская футболка',52000,'100% paxta','100% хлопок','DTF',3,64,['98','110','128','140'],TOP_ZONES,{base:'tshirt'}],
  ['tank','clothes','Mayka','Майка',55000,'100% paxta','100% хлопок','DTF',3,33,APPAREL,ONE(FRONT,[182,170,136,190],[26,36])],
  ['zip','clothes','Zamokli hudi','Худи на молнии',215000,'80% paxta, 320 g/m²','80% хлопок, 320 г/м²','DTF',5,57,APPAREL,{back:Z(['Orqa tomon','Спина'],[168,175,164,200],[30,37])},{base:'hoodie'}],
  ['apron','clothes','Fartuk','Фартук',65000,'Gabardin','Габардин','Termotransfer',3,31,['uni'],ONE(FRONT,[178,190,144,170],[24,28])],
  ['socks','clothes','Paypoq','Носки',30000,'Paxta aralash','Смесовый хлопок','Sublimatsiya',4,48,['36-40','41-45'],ONE(SURF,[190,90,80,200],[6,15])],
  ['beanie','accessory','Qishki qalpoq','Шапка бини',49000,'Akril','Акрил','Kashta',4,42,['uni'],ONE(FRONT,[190,285,120,60],[10,5])],
  ['backpack','accessory','Ryukzak','Рюкзак',125000,'Poliester 600D','Полиэстер 600D','Termotransfer',5,58,['18 L','25 L'],ONE(FRONT,[170,200,160,120],[24,18])],
  ['cosmetic','accessory','Kosmetichka','Косметичка',42000,'Kanvas','Канвас','Ipak-ekran',3,27,['22×15'],ONE(SURF,[130,215,240,130],[18,10])],
  ['mousepad','accessory','Sichqoncha gilamchasi','Коврик для мыши',35000,'Neopren','Неопрен','Sublimatsiya',2,46,['25×20','80×30'],ONE(SURF,[90,150,320,200],[24,18])],
  ['keychain','accessory','Brelok','Брелок',18000,'Akril','Акрил','UV chop',2,53,['5 sm'],ONE(SURF,[190,220,120,120],[5,5])],
  ['badge','accessory','Nishon (znachok)','Значок',7000,'Metall','Металл','Raqamli chop',1,39,['38 mm','58 mm'],ONE(SURF,[150,150,200,200],[5,5])],
  ['glass','home','Shisha stakan','Стеклянный стакан',38000,'Shisha, 400 ml','Стекло, 400 мл','UV chop',3,26,['400 ml'],ONE(SURF,[175,160,150,200],[8,10]),{base:'thermos2'}],
  ['bottle','home','Sport idishi','Спортивная бутылка',85000,'Alyuminiy, 600 ml','Алюминий, 600 мл','Sublimatsiya',4,49,['600 ml'],ONE(SURF,[205,200,90,180],[8,16]),{base:'thermos'}],
  ['notebook','home','Daftar','Блокнот',32000,'Qattiq muqova','Твёрдая обложка','UV chop',2,55,['A5','A6'],ONE(['Muqova','Обложка'],[160,100,200,290],[13,19])],
  ['towel','home','Sochiq','Полотенце',78000,'Mikrofibra','Микрофибра','Sublimatsiya',3,29,['70×140'],ONE(SURF,[180,120,140,260],[40,75])],
  ['canvas','home','Devor uchun kanvas','Холст на стену',90000,'Kanvas, yog\'och ramka','Холст на подрамнике','Raqamli chop',3,44,['30×40','50×70'],ONE(SURF,[100,110,300,280],[40,37])],
  ['puzzle','home','Pazl','Пазл',47000,'Karton, 120 bo\'lak','Картон, 120 деталей','Sublimatsiya',3,37,['A4'],ONE(SURF,[80,130,340,240],[28,20])],
  ['flag','home','Bayroqcha','Флажок',40000,'Atlas','Атлас','Sublimatsiya',2,22,['30×45'],ONE(SURF,[150,90,250,170],[40,27])]
].forEach(a => PRODUCTS.push(P(...a)));
Object.assign(SHAPES, {
  tank:'M188 62 L150 75 C155 140 145 175 125 200 L130 445 L370 445 L375 200 C355 175 345 140 350 75 L312 62 C305 135 195 135 188 62Z',
  apron:'M200 50 L300 50 L305 160 L385 195 L370 450 L130 450 L115 195 L195 160Z',
  socks:'M180 45 L285 45 L285 300 C285 330 300 345 330 365 L395 405 C440 440 405 475 355 455 L240 405 C195 385 180 355 180 320Z',
  beanie:'M110 350 C105 90 395 90 390 350 L398 355 L398 420 L102 420 L102 355Z',
  backpack:'M150 140 C150 75 200 70 210 70 C215 30 285 30 290 70 C300 70 350 75 350 140 L390 190 L395 440 C395 465 105 465 105 440 L110 190Z',
  cosmetic:'M110 180 L390 180 L420 370 C420 390 80 390 80 370Z',
  mousepad:'M75 125 L425 125 C445 125 445 135 445 150 L445 350 C445 375 435 375 425 375 L75 375 C55 375 55 365 55 350 L55 150 C55 135 60 125 75 125Z',
  keychain:'M250 40 C285 40 285 110 262 112 L262 190 L340 190 C360 190 365 200 365 215 L365 345 C365 365 355 370 340 370 L160 370 C140 370 135 360 135 345 L135 215 C135 195 145 190 160 190 L238 190 L238 112 C215 110 215 40 250 40Z M250 58 C233 58 233 92 250 92 C267 92 267 58 250 58Z',
  badge:'M250 90 C462 90 462 410 250 410 C38 410 38 90 250 90Z',
  thermos2:'M160 90 L340 90 L320 440 C318 460 182 460 180 440Z',
  notebook:'M135 60 L375 60 C385 60 390 68 390 75 L390 430 C390 440 385 445 375 445 L135 445Z',
  towel:'M165 40 L335 40 L335 460 L165 460Z',
  canvas:'M80 90 L420 90 L420 410 L80 410Z',
  puzzle:'M65 115 L220 115 C200 70 300 70 280 115 L435 115 L435 385 L65 385Z',
  flag:'M95 60 L115 60 L115 75 C200 45 300 120 430 75 L430 275 C300 320 200 245 115 275 L115 460 L95 460Z'
});

/* yangi stikerlar */
const S = (cat, n, body) => STICKERS.push({cat, n, src: svg(body)});
const word = (t, bg, fg) => `<rect x="2" y="26" width="96" height="48" rx="10" fill="${bg}"/><text x="50" y="58" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="${Math.min(26, 140 / t.length)}" fill="${fg}">${t}</text>`;
S('shapes','quyosh солнце sun','<circle cx="50" cy="50" r="22" fill="#FFC233"/><g stroke="#FFC233" stroke-width="7" stroke-linecap="round"><path d="M50 5v13M50 82v13M5 50h13M82 50h13M18 18l9 9M73 73l9 9M82 18l-9 9M27 73l-9 9"/></g>');
S('shapes','oy луна moon','<path fill="#5B3DF5" d="M65 8C35 10 14 30 14 54c0 26 22 40 42 40 17 0 30-8 36-22C62 82 36 62 40 40c2-14 12-26 25-32z"/>');
S('shapes','gul цветок flower','<g fill="#FF7BA5"><circle cx="50" cy="22" r="17"/><circle cx="77" cy="42" r="17"/><circle cx="66" cy="74" r="17"/><circle cx="34" cy="74" r="17"/><circle cx="23" cy="42" r="17"/></g><circle cx="50" cy="50" r="14" fill="#FFC233"/>');
S('shapes','toj корона crown','<path fill="#FFC233" d="M10 75L6 26l24 20L50 12l20 34 24-20-4 49z"/><rect x="10" y="79" width="80" height="10" fill="#FFC233"/>');
S('animals','panja лапа paw','<g fill="#1D1C22"><ellipse cx="50" cy="66" rx="24" ry="19"/><circle cx="20" cy="42" r="11"/><circle cx="40" cy="24" r="11"/><circle cx="63" cy="24" r="11"/><circle cx="82" cy="42" r="11"/></g>');
S('animals','baliq рыба fish','<path fill="#2E9BD6" d="M10 50c18-30 52-30 68-4l18-18v44L78 54c-16 26-50 26-68-4z"/><circle cx="30" cy="44" r="5" fill="#fff"/>');
S('sport','kubok кубок cup','<g fill="#FFC233"><path d="M28 10h44v30c0 30-44 30-44 0z"/><rect x="44" y="60" width="12" height="18"/><rect x="28" y="78" width="44" height="12"/></g><path fill="none" stroke="#FFC233" stroke-width="6" d="M28 18H12c0 20 8 28 20 28M72 18h16c0 20-8 28-20 28"/>');
S('emoji','kozoynak очки cool','<circle cx="50" cy="50" r="45" fill="#FFC233"/><path fill="#17151F" d="M14 36h72l-5 18H58l-4-10h-8l-4 10H19z"/><path fill="none" stroke="#17151F" stroke-width="6" stroke-linecap="round" d="M33 70c10 9 26 8 34-4"/>');
S('national','choynak чайник teapot','<path fill="#1F6FB2" d="M28 38h44c18 8 18 48-6 52H34C10 86 10 46 28 38z"/><path fill="none" stroke="#1F6FB2" stroke-width="7" d="M24 52C2 40 8 30 4 24M74 46c24-4 24 30 0 30"/><rect x="36" y="24" width="28" height="12" rx="6" fill="#1F6FB2"/><g fill="#fff"><circle cx="50" cy="64" r="9"/><circle cx="30" cy="64" r="4"/><circle cx="70" cy="64" r="4"/></g>');
S('national','anor гранат pomegranate','<circle cx="50" cy="58" r="36" fill="#C9303F"/><path fill="#C9303F" d="M36 26l4-18 10 10 10-10 4 18z"/><g fill="#FFD6DA"><circle cx="40" cy="52" r="5"/><circle cx="56" cy="48" r="5"/><circle cx="50" cy="66" r="5"/><circle cx="66" cy="64" r="5"/></g>');
S('text','navruz навруз', word('NAVRO‘Z','#1F7A5C','#fff'));
S('text','love любовь', word('LOVE','#C9303F','#fff'));
S('text','team команда', word('TEAM','#1D1C22','#FFC233'));
S('text','happy birthday с днём рождения', word('HAPPY B-DAY','#FFC233','#17151F'));

/* yangi shablonlar */
const sticker = n => STICKERS.findIndex(s => s.n.startsWith(n));
const Tp = (id, cat, uz, ru, top, st, bottom, color = '#5B3DF5') => TEMPLATES.push({id, cat, n: [uz, ru], items: [{text: top, y: .18, size: .18, fill: color}, {sticker: sticker(st), y: .5, size: .55}, {text: bottom, y: .84, size: .13, fill: '#1D1C22'}]});
Tp('t5','holiday','Navro\'z','Навруз','NAVRO‘Z','gul','muborak','#1F7A5C');
Tp('t6','holiday','Tug\'ilgan kun','День рождения','HAPPY','toj','birthday','#C9303F');
Tp('t7','sport','Chempion','Чемпион','CHAMPION','kubok','2026');
Tp('t8','city','Samarqand','Самарканд','SAMARQAND','naqsh','Registon','#1F6FB2');
Tp('t9','mood','Quyoshli kun','Солнечный день','SUNNY','quyosh','every day','#E8842C');
Tp('t10','family','Eng yaxshi ona','Лучшая мама','ONAJONIM','yurak','eng yaxshisi','#C9303F');
Tp('t11','school','Bitiruvchi','Выпускник','BITIRUVCHI','yulduz','2027');
Tp('t12','national','Choyxona','Чайхана','CHOY','choynak','damlandi','#1F6FB2');
Object.assign(TPL_CATS, {holiday:['Bayram','Праздник'], family:['Oila','Семья'], school:['Maktab','Школа'], national:['Milliy','Национальные']});

/* admin o'zgartiradigan narsalar: narx qoidalari, o'z mahsulotlari */
const DEFAULT_RULES = {zoneFee: 10000, cm2: 15, bulk10: 8, bulk50: 15, bulk100: 20, commission: 15, promos: {PRINT10: 10}};
const rules = () => ({...DEFAULT_RULES, ...store.get('rules', {})});
let BASE_PRODUCTS, BASE_STICKERS, BASE_TEMPLATES;
function applyOverrides() {
  BASE_PRODUCTS = BASE_PRODUCTS || PRODUCTS.map(p => ({...p}));
  PRODUCTS.splice(0, PRODUCTS.length, ...BASE_PRODUCTS.map(p => ({...p})));
  store.get('custom_products', []).forEach(c => { const b = PRODUCTS.find(p => p.id === c.base); if (b) PRODUCTS.push({...b, ...c, base: b.base || b.id, n: [c.name, c.name], added: 99, pop: 50}); });
  const o = store.get('overrides', {});
  PRODUCTS.forEach(p => Object.assign(p, o[p.id] || {}));
  const content = store.get('content', {});
  BASE_STICKERS = BASE_STICKERS || [...STICKERS];
  BASE_TEMPLATES = BASE_TEMPLATES || [...TEMPLATES];
  STICKERS.splice(0, STICKERS.length, ...BASE_STICKERS, ...(content.stickers || []).map(s => ({cat: s.cat, n: s.name.toLowerCase(), src: s.src, custom: s.id})));
  TEMPLATES.splice(0, TEMPLATES.length, ...BASE_TEMPLATES, ...(content.templates || []).map(t => ({id: t.id, n: [t.name, t.name], cat: 'mood', items: t.items})));
}
const visible = () => PRODUCTS.filter(p => !p.hidden);

/* reyting */
const reviews = () => store.get('reviews', []);
const ratingOf = list => list.length ? (list.reduce((s, r) => s + r.stars, 0) / list.length).toFixed(1) : '—';
const starStr = n => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));


/* 3-to'plam mahsulotlar */
Object.assign(SHAPES, {
  vest:'M190 62 L140 80 C145 150 135 190 110 215 L115 445 L385 445 L390 215 C365 190 355 150 360 80 L310 62 L250 170Z',
  shorts:'M140 110 L360 110 L395 410 L280 420 L250 240 L220 420 L105 410Z',
  pants:'M165 40 L335 40 L355 465 L280 465 L250 170 L220 465 L145 465Z',
  scarf:'M70 150 L430 150 L250 390Z',
  bucket:'M160 170 C170 120 330 120 340 170 L365 300 L440 360 C330 400 170 400 60 360 L135 300Z',
  drawbag:'M130 110 C200 135 300 135 370 110 L400 420 C400 450 100 450 100 420Z',
  wallet:'M100 140 L400 140 C420 140 420 160 420 175 L420 345 C420 370 405 370 390 370 L110 370 C80 370 80 355 80 335 L80 175 C80 150 90 140 100 140Z',
  sleevecase:'M90 120 L410 120 C425 120 430 130 430 145 L430 365 C430 385 420 390 405 390 L95 390 C75 390 70 380 70 365 L70 145 C70 128 80 120 90 120Z',
  earcase:'M170 150 C170 120 200 110 250 110 C300 110 330 120 330 150 L330 350 C330 385 300 390 250 390 C200 390 170 385 170 350Z',
  cup:'M130 140 L320 140 L320 165 C440 160 440 320 320 320 L310 390 C305 410 145 410 140 390Z M320 195 L320 290 C390 285 390 200 320 195Z',
  square:'M95 95 L405 95 L405 405 L95 405Z',
  card:'M60 160 L440 160 L440 340 L60 340Z',
  calendar:'M110 70 L390 70 L390 450 L110 450Z',
  postcard:'M70 120 L430 120 L430 380 L70 380Z',
  clock:'M250 60 C505 60 505 440 250 440 C-5 440 -5 60 250 60Z',
  bib:'M175 90 C175 190 325 190 325 90 C400 110 400 390 250 430 C100 390 100 110 175 90Z',
  onesie:'M200 65 L130 90 L75 170 L120 205 L150 180 L145 370 C190 375 205 405 215 440 L285 440 C295 405 310 375 355 370 L350 180 L380 205 L425 170 L370 90 L300 65 C285 100 215 100 200 65Z',
  jersey:'M195 62 L120 85 L60 165 L112 210 L140 190 L135 445 L365 445 L360 190 L388 210 L440 165 L380 85 L305 62 L250 115Z'
});
[
  ['jersey','clothes','Sport formasi','Спортивная форма',110000,'Coolmax','Coolmax','Sublimatsiya',5,72,APPAREL,TOP_ZONES,{base:'jersey'}],
  ['bomber','clothes','Bomber kurtka','Бомбер',320000,'Poliester, astarli','Полиэстер с подкладкой','Kashta',7,41,APPAREL,{back:Z(['Orqa tomon','Спина'],[168,135,164,210],[30,38]),front:Z(['Chap ko\'krak','Левая грудь'],[268,170,62,62],[10,10])},{base:'sweatshirt'}],
  ['vest','clothes','Jilet','Жилет',140000,'Poliester','Полиэстер','Termotransfer',5,24,APPAREL,{back:Z(['Orqa tomon','Спина'],[168,180,164,200],[30,36])},{base:'vest'}],
  ['shorts','clothes','Shortik','Шорты',85000,'Futer, 260 g/m²','Футер, 260 г/м²','DTF',4,36,APPAREL,ONE(FRONT,[145,150,85,110],[12,15])],
  ['joggers','clothes','Sport shimi','Джоггеры',145000,'Futer, 300 g/m²','Футер, 300 г/м²','DTF',4,47,APPAREL,ONE(FRONT,[178,110,50,170],[8,28]),{base:'pants'}],
  ['babysuit','clothes','Chaqaloq bodisi','Боди для малыша',48000,'Organik paxta','Органический хлопок','DTF',3,34,['56','68','80','92'],ONE(FRONT,[195,160,110,130],[14,16]),{base:'onesie'}],
  ['bib','clothes','Chaqaloq slyunyavchigi','Детский слюнявчик',22000,'Paxta','Хлопок','Termotransfer',2,18,['uni'],ONE(FRONT,[185,225,130,130],[13,13])],
  ['scarf','accessory','Bandana','Бандана',26000,'Satin','Сатин','Sublimatsiya',3,25,['55×55'],ONE(SURF,[180,165,140,110],[24,18]),{base:'scarf'}],
  ['bucket','accessory','Panama','Панама',52000,'Paxta','Хлопок','Kashta',3,56,['uni'],ONE(FRONT,[195,200,110,70],[11,7])],
  ['drawbag','accessory','Ip bog\'ichli sumka','Мешок-рюкзак',39000,'Poliester 210D','Полиэстер 210D','Ipak-ekran',3,38,['34×42'],ONE(SURF,[165,180,170,210],[24,30])],
  ['wallet','accessory','Hamyon','Кошелёк',68000,'Eko charm','Экокожа','UV chop',3,23,['uni'],ONE(SURF,[130,180,240,150],[18,9])],
  ['laptop','accessory','Noutbuk g\'ilofi','Чехол для ноутбука',95000,'Neopren','Неопрен','Sublimatsiya',3,43,['13"','15"'],ONE(SURF,[110,150,280,200],[30,21]),{base:'sleevecase'}],
  ['earcase','accessory','Quloqchin g\'ilofi','Чехол для наушников',32000,'Silikon','Силикон','UV chop',2,30,['AirPods','AirPods Pro'],ONE(SURF,[195,200,110,120],[4,5])],
  ['enamel','home','Emalli krujka','Эмалированная кружка',55000,'Emal, 350 ml','Эмаль, 350 мл','UV chop',3,45,['350 ml'],ONE(SURF,[150,185,150,160],[8,8]),{base:'cup'}],
  ['magnet','home','Magnit','Магнит',12000,'Vinil magnit','Магнитный винил','Raqamli chop',1,51,['7×7'],ONE(SURF,[110,110,280,280],[7,7]),{base:'square'}],
  ['coaster','home','Stakan tagligi','Подставка под кружку',16000,'Po\'kak','Пробка','UV chop',2,21,['9×9'],ONE(SURF,[120,120,260,260],[9,9]),{base:'square'}],
  ['clock','home','Devor soati','Настенные часы',115000,'MDF, 30 sm','МДФ, 30 см','UV chop',4,32,['30 sm'],ONE(SURF,[120,120,260,260],[26,26])],
  ['blanket','home','Adyol','Плед',190000,'Flis','Флис','Sublimatsiya',5,28,['130×150'],ONE(SURF,[115,115,270,270],[100,100]),{base:'square'}],
  ['cards','home','Tashrif qog\'ozi','Визитки',60000,'Karton, 350 g/m²','Картон, 350 г/м²','Raqamli chop',2,50,['100 dona'],ONE(SURF,[75,172,350,156],[9,5]),{base:'card'}],
  ['calendar','home','Devor taqvimi','Настенный календарь',42000,'Mat qog\'oz','Матовая бумага','Raqamli chop',3,27,['A3'],ONE(SURF,[130,90,240,340],[28,40])],
  ['postcard','home','Otkritka','Открытка',8000,'Dizayner qog\'ozi','Дизайнерская бумага','Raqamli chop',1,35,['A6'],ONE(SURF,[85,135,330,230],[14,10])]
].forEach(a => PRODUCTS.push(P(...a)));

/* kartalarda ko'rinadigan rang va namunaviy bezak */
const CARD_LOOK = ['white','black','violet','sky','white','amber','white','green','gray','red'];
const lookOf = id => { const n = PRODUCTS.findIndex(p => p.id === id); return {color: CARD_LOOK[n % CARD_LOOK.length], art: TEMPLATES[n % TEMPLATES.length].id}; };

/* administrator yuklagan shriftlar */
const customFonts = () => store.get('content', {}).fonts || [];
function loadFonts() {
  return Promise.all(customFonts().map(f => new FontFace(f.name, `url(${f.src})`).load().then(x => document.fonts.add(x)).catch(() => {})));
}
