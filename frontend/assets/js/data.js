/* Namunaviy ma'lumotlar. Keyin Django API'dan keladi. */
const LANG = ['ru', 'en'].includes(localStorage.getItem('pd_lang')) ? localStorage.getItem('pd_lang') : 'uz';
/* T(o'zbekcha, ruscha, inglizcha?) — inglizchasi en.js lug'atidan olinadi */
const T = (uz, ru, en) => LANG === 'ru' ? ru : LANG === 'en' ? (en ?? EN[uz] ?? uz) : uz;

const COLORS = [
  {id:'white',hex:'#FFFFFF',n:['Oq','Белый']},{id:'black',hex:'#1D1C22',n:['Qora','Чёрный']},
  {id:'violet',hex:'#5B3DF5',n:['Binafsha','Фиолетовый']},{id:'amber',hex:'#FFC233',n:['Sariq','Жёлтый']},
  {id:'red',hex:'#C9303F',n:['Qizil','Красный']},{id:'green',hex:'#1F7A5C',n:['Yashil','Зелёный']},
  {id:'sky',hex:'#9CCBEA',n:['Havorang','Голубой']},{id:'gray',hex:'#A9A8B0',n:['Kulrang','Серый']}
];
const colorHex = id => (COLORS.find(c => c.id === id) || COLORS[0]).hex;

/* zona: [x, y, kenglik, balandlik] 500x500 maydonda; cm: haqiqiy chop o'lchami */
const APPAREL = ['S','M','L','XL','XXL','110','128','140'];
const Z = (name, rect, cm) => ({name, rect, cm});
const TOP_ZONES = {
  front: Z(['Old tomon','Перед'],[168,150,164,218],[30,40]),
  back:  Z(['Orqa tomon','Спина'],[168,130,164,218],[30,40]),
  sleeve:Z(['Yeng','Рукав'],[205,170,90,120],[9,12])
};
const PRODUCTS = [
  {id:'tshirt',cat:'clothes',n:['Futbolka','Футболка'],price:65000,fabric:['100% paxta, 180 g/m²','100% хлопок, 180 г/м²'],method:'DTF',min:1,days:3,pop:98,added:2,sizes:APPAREL,zones:TOP_ZONES},
  {id:'polo',cat:'clothes',n:['Polo','Поло'],price:95000,fabric:['Paxta pike, 210 g/m²','Хлопок пике, 210 г/м²'],method:'Kashta',min:5,days:5,pop:54,added:5,sizes:APPAREL,zones:{front:Z(['Chap ko\'krak','Левая грудь'],[262,165,60,60],[10,10]),back:TOP_ZONES.back}},
  {id:'hoodie',cat:'clothes',n:['Hudi','Худи'],price:185000,fabric:['80% paxta, 320 g/m²','80% хлопок, 320 г/м²'],method:'DTF',min:1,days:4,pop:91,added:6,sizes:APPAREL,zones:{front:Z(['Old tomon','Перед'],[180,170,140,130],[28,26]),back:Z(['Orqa tomon','Спина'],[168,175,164,200],[30,37]),sleeve:TOP_ZONES.sleeve}},
  {id:'sweatshirt',cat:'clothes',n:['Sviter','Свитшот'],price:150000,fabric:['Futer, 300 g/m²','Футер, 300 г/м²'],method:'DTF',min:1,days:4,pop:70,added:3,sizes:APPAREL,zones:TOP_ZONES},
  {id:'jacket',cat:'clothes',n:['Kurtka','Куртка'],price:260000,fabric:['Poliester','Полиэстер'],method:'Termotransfer',min:10,days:7,pop:28,added:9,sizes:APPAREL,zones:{front:Z(['Chap ko\'krak','Левая грудь'],[268,170,62,62],[10,10]),back:TOP_ZONES.back}},
  {id:'cap',cat:'accessory',n:['Kepka','Кепка'],price:45000,fabric:['Paxta tvil','Хлопковый твил'],method:'Kashta',min:1,days:3,pop:66,added:4,sizes:['uni'],zones:{front:Z(['Old tomon','Перед'],[190,180,120,75],[11,7])}},
  {id:'bag',cat:'accessory',n:['Sumka (shopper)','Сумка-шопер'],price:55000,fabric:['Kanvas, 240 g/m²','Канвас, 240 г/м²'],method:'Ipak-ekran',min:1,days:3,pop:75,added:7,sizes:['38×42'],zones:{front:Z(['Old tomon','Перед'],[165,215,170,190],[28,32]),back:Z(['Orqa tomon','Обратная сторона'],[165,215,170,190],[28,32])}},
  {id:'mug',cat:'home',n:['Krujka','Кружка'],price:40000,fabric:['Keramika, 330 ml','Керамика, 330 мл'],method:'Sublimatsiya',min:1,days:2,pop:88,added:1,sizes:['330 ml'],zones:{front:Z(['Old tomon','Лицевая сторона'],[135,170,170,170],[9,9])}},
  {id:'thermos',cat:'home',n:['Termos','Термос'],price:110000,fabric:['Zanglamas po\'lat','Нержавеющая сталь'],method:'Sublimatsiya',min:5,days:5,pop:35,added:11,sizes:['500 ml'],zones:{front:Z(['Korpus','Корпус'],[205,200,90,180],[8,16])}},
  {id:'phonecase',cat:'accessory',n:['Telefon g\'ilofi','Чехол для телефона'],price:50000,fabric:['Silikon','Силикон'],method:'Sublimatsiya',min:1,days:2,pop:62,added:8,sizes:['iPhone 15','Galaxy S24','Redmi 13'],zones:{back:Z(['Orqa tomon','Задняя панель'],[182,195,136,230],[7,12])}},
  {id:'pillow',cat:'home',n:['Yostiq jildi','Наволочка'],price:60000,fabric:['Mikrofibra','Микрофибра'],method:'Sublimatsiya',min:1,days:3,pop:40,added:10,sizes:['40×40'],zones:{front:Z(['Old tomon','Лицевая сторона'],[110,110,280,280],[36,36])}},
  {id:'poster',cat:'home',n:['Plakat','Постер'],price:30000,fabric:['Mat qog\'oz, 200 g/m²','Матовая бумага, 200 г/м²'],method:'Raqamli chop',min:1,days:1,pop:45,added:12,sizes:['A3','A2'],zones:{front:Z(['Yuza','Лист'],[121,60,258,365],[29,41])}}
];
const product = id => PRODUCTS.find(p => p.id === id) || PRODUCTS[0];
const CATS = {clothes:['Kiyim','Одежда'],accessory:['Aksessuar','Аксессуары'],home:['Uy buyumlari','Для дома']};

/* stikerlar: SVG, 100x100 */
const svg = body => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="600" height="600">' + body + '</svg>');
const STICKERS = [
  {cat:'shapes',n:'yulduz звезда',src:svg('<path fill="#FFC233" d="M50 4l13 30 33 3-25 22 8 33-29-18-29 18 8-33L4 37l33-3z"/>')},
  {cat:'shapes',n:'yurak сердце',src:svg('<path fill="#C9303F" d="M50 90C-10 52 8 8 35 14c8 2 13 8 15 13 2-5 7-11 15-13 27-6 45 38-15 76z"/>')},
  {cat:'shapes',n:'chaqmoq молния',src:svg('<path fill="#5B3DF5" d="M56 3L18 56h27l-7 41 44-58H54z"/>')},
  {cat:'animals',n:'mushuk кот',src:svg('<path fill="#1D1C22" d="M18 12l22 16h20l22-16v45c0 45-64 45-64 0z"/><circle cx="38" cy="52" r="6" fill="#FFC233"/><circle cx="62" cy="52" r="6" fill="#FFC233"/><path fill="#FF9BB0" d="M45 66h10l-5 6z"/>')},
  {cat:'sport',n:'to\'p мяч',src:svg('<circle cx="50" cy="50" r="45" fill="#E8842C"/><path fill="none" stroke="#1D1C22" stroke-width="3" d="M5 50h90M50 5v90M18 18c22 18 22 46 0 64M82 18c-22 18-22 46 0 64"/>')},
  {cat:'emoji',n:'kulgi смайл',src:svg('<circle cx="50" cy="50" r="45" fill="#FFC233"/><circle cx="35" cy="40" r="6"/><circle cx="65" cy="40" r="6"/><path fill="none" stroke="#17151F" stroke-width="7" stroke-linecap="round" d="M29 62c11 18 31 18 42 0"/>')},
  {cat:'national',n:'naqsh girih узор',src:svg('<g fill="#1F6FB2"><path d="M22 22h56v56H22z"/><path d="M50 10l40 40-40 40-40-40z"/></g><circle cx="50" cy="50" r="24" fill="#fff"/><path fill="#1F6FB2" d="M50 30l6 14 14 6-14 6-6 14-6-14-14-6 14-6z"/>')},
  {cat:'national',n:'paxta хлопок',src:svg('<g fill="#fff" stroke="#A9A8B0" stroke-width="2"><circle cx="50" cy="30" r="19"/><circle cx="31" cy="46" r="19"/><circle cx="69" cy="46" r="19"/><circle cx="50" cy="55" r="19"/></g><path fill="#7A5230" d="M28 62l22 34 22-34-22 12z"/>')},
  {cat:'text',n:'salom привет',src:svg('<rect x="3" y="26" width="94" height="48" rx="24" fill="#5B3DF5"/><text x="50" y="60" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="27" fill="#fff">SALOM</text>')},
  {cat:'text',n:'toshkent ташкент',src:svg('<rect x="2" y="30" width="96" height="40" fill="#1D1C22"/><text x="50" y="57" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="17" fill="#FFC233">TOSHKENT</text>')}
];
const STICKER_CATS = {shapes:['Shakllar','Фигуры'],animals:['Hayvonlar','Животные'],sport:['Sport','Спорт'],emoji:['Emoji','Эмодзи'],national:['Milliy','Национальные'],text:['Yozuvlar','Надписи']};

const TEMPLATES = [
  {id:'t1',n:['Toshkent 2026','Ташкент 2026'],cat:'city',items:[{text:'TOSHKENT',y:.22,size:.2,fill:'#5B3DF5'},{sticker:6,y:.55,size:.55},{text:'2026',y:.85,size:.14,fill:'#1D1C22'}]},
  {id:'t2',n:['Yaxshi kayfiyat','Хорошее настроение'],cat:'mood',items:[{sticker:5,y:.4,size:.6},{text:'Kayfiyat a\'lo',y:.8,size:.13,fill:'#C9303F'}]},
  {id:'t3',n:['Jamoa','Команда'],cat:'sport',items:[{text:'JAMOA',y:.18,size:.24,fill:'#1D1C22'},{sticker:2,y:.52,size:.42},{text:'07',y:.82,size:.25,fill:'#1D1C22'}]},
  {id:'t4',n:['Mushukparvar','Кошатнику'],cat:'mood',items:[{sticker:3,y:.42,size:.65},{text:'miyov',y:.82,size:.16,fill:'#5B3DF5'}]}
];
const TPL_CATS = {city:['Shahar','Город'],mood:['Kayfiyat','Настроение'],sport:['Sport','Спорт']};

const STATUSES = [
  ['new','Yangi','Новый'],['await','To\'lov kutilmoqda','Ожидает оплаты'],['paid','To\'landi','Оплачен'],
  ['check','Fayl tekshirilmoqda','Проверка файла'],['sent','Bosmaxonaga yuborildi','Отправлен в типографию'],
  ['making','Ishlab chiqarilmoqda','В производстве'],['qc','Sifat nazorati','Контроль качества'],
  ['shipped','Jo\'natildi','Отправлен'],['done','Yetkazildi','Доставлен']
];
const EXTRA_STATUSES = [['problem','Dizaynda muammo','Проблема с дизайном'],['cancel','Bekor qilindi','Отменён'],['return','Qaytarildi','Возвращён']];
const statusName = id => { const s = [...STATUSES, ...EXTRA_STATUSES].find(x => x[0] === id); return s ? T(s[1], s[2]) : id; };

const USERS = [
  {id:'u1',role:'user',name:'Aziza Karimova',phone:'+998901112233',email:'user@demo.uz'},
  {id:'u2',role:'brand',name:'Chinor Brand',phone:'+998902223344',email:'brend@demo.uz'},
  {id:'p1',role:'print',name:'Rangin Bosmaxona',phone:'+998903334455',email:'bosma@demo.uz',approved:true},
  {id:'a1',role:'admin',name:'Administrator',phone:'+998904445566',email:'admin@demo.uz'},
  {id:'p2',role:'print',name:'Samarqand Print',phone:'+998905556677',email:'sam@demo.uz',approved:false}
];
