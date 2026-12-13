// Frontend katalogidan server uchun backend/shop/catalog.json yaratadi:  node tools/export_catalog.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const code = ['data', 'mockup', 'extra'].map(n => fs.readFileSync(path.join(root, `frontend/assets/js/${n}.js`), 'utf8')).join('\n');
const out = vm.runInNewContext(code + `;({
  colors: COLORS.map(c => c.id),
  products: PRODUCTS.map(p => ({id: p.id, price: p.price, min: p.min, days: p.days, sizes: p.sizes,
    method: p.method, zones: Object.fromEntries(Object.entries(p.zones).map(([k, z]) => [k, z.cm]))}))
})`, {localStorage: {getItem: () => null}, EN: {}, document: {}, encodeURIComponent, structuredClone});
fs.writeFileSync(path.join(root, 'backend/shop/catalog.json'), JSON.stringify(out));
console.log(out.products.length, 'mahsulot');
