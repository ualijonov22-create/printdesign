/* 2D va 3D maket (Three.js) */
PAGES.mockup = () => page({active: 'constructor'}, async root => {
  const st = store.get('draft') || {pid: 'tshirt', color: 'white', previews: {}};
  const p = product(st.pid);
  let color = st.color;
  const sides = p.zones.back && p.zones.front ? ['front', 'back'] : [firstSide(p.id)];
  root.innerHTML = `<h1>${T('Maket','Макет')}: ${L(p.n)}</h1><div class="two">
    <div><div class="viewer3d marks" id="v"></div><p class="muted small">${T('Sichqoncha yoki barmoq bilan aylantiring. Kattalashtirish: g\'ildirak yoki pastdagi surgich.','Вращайте мышью или пальцем. Масштаб: колесо или ползунок.')}</p><input type="range" id="z" min="0.7" max="1.8" step="0.05" value="1" aria-label="${T('Masshtab','Масштаб')}">
      <div class="row">${COLORS.map(c => `<button class="sw" data-c="${c.id}" style="background:${c.hex}" aria-label="${L(c.n)}" aria-pressed="${c.id === color}"></button>`).join('')}</div></div>
    <div><h2>${T('2D ko\'rinish','2D вид')}</h2><div class="grid small-cards" style="grid-template-columns:repeat(2,1fr)">${Object.entries(p.zones).map(([k,z]) => `<div class="card"><div class="shot"><canvas data-side="${k}" width="800" height="800"></canvas></div><b>${L(z.name)}</b><span class="muted small">${z.cm[0]} × ${z.cm[1]} ${T('sm','см')}</span><br><button class="btn line sm" data-dl="${k}">${T('Rasmni yuklab olish','Скачать картинку')}</button></div>`).join('')}</div>
      <p style="margin-top:16px"><a class="btn" href="constructor.html">${T('Tahrirlashga qaytish','Вернуться к редактору')}</a></p></div></div>
    <section class="section"><h2>${T('To\'plamda ko\'rish','Смотреть набором')}</h2><div class="grid" id="set">${['tshirt','bag','mug'].map(id => `<div class="card"><div class="shot"><canvas data-set="${id}" width="500" height="500"></canvas></div><b>${L(product(id).n)}</b></div>`).join('')}</div></section>`;

  const box = $('#v'), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 100);
  let renderer, group = new THREE.Group(), rotY = -.35, rotX = .05;
  try { renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true}); }
  catch (e) { box.innerHTML = `<p style="padding:30px">${T('Brauzeringizda 3D (WebGL) ishlamadi. 2D ko\'rinishdan foydalaning.','3D (WebGL) недоступен. Используйте 2D вид.')}</p>`; }
  scene.add(group, new THREE.HemisphereLight(0xffffff, 0x8a849c, 1.02));
  const sun = new THREE.DirectionalLight(0xffffff, .35); sun.position.set(2, 3, 4); scene.add(sun);
  const sun2 = sun.clone(); sun2.position.set(-3, 1, -4); scene.add(sun2);
  camera.position.z = 7.8;

  const canvasFor = async side => { const c = document.createElement('canvas'); c.width = c.height = 1024; await renderMockup(c, p.id, color, p.zones[side] ? side : firstSide(p.id), st.previews[side]); return c; };
  const texture = c => { const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };

  /* shakldan hajmli sirt: chetdan uzoqlashgan sari qalinlashadi, mato burmasi qo'shiladi */
  function puffy(c, depth) {
    const N = 160, small = document.createElement('canvas'); small.width = small.height = N + 1;
    const x = small.getContext('2d'); x.drawImage(c, 0, 0, N + 1, N + 1);
    const a = x.getImageData(0, 0, N + 1, N + 1).data, W = N + 1, dist = new Float32Array(W*W);
    for (let i = 0; i < W*W; i++) dist[i] = a[i*4+3] > 100 ? 1e4 : 0;
    for (let y = 1; y < N; y++) for (let X = 1; X < N; X++) { const i = y*W+X; dist[i] = Math.min(dist[i], dist[i-1]+1, dist[i-W]+1); }
    for (let y = N-1; y > 0; y--) for (let X = N-1; X > 0; X--) { const i = y*W+X; dist[i] = Math.min(dist[i], dist[i+1]+1, dist[i+W]+1); }
    const g = new THREE.PlaneGeometry(4, 4, N, N), pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const d = Math.min(dist[i] / 22, 1), fold = Math.sin(pos.getX(i)*7 + Math.sin(pos.getY(i)*3)) * .004 * d;
      pos.setZ(i, depth * Math.sqrt(d * (2 - d)) + fold);
    }
    g.computeVertexNormals(); return g;
  }
  async function build() {
    while (group.children.length) { const m = group.children.pop(); m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); }
    const mat = (map, extra = {}) => new THREE.MeshLambertMaterial({map, color: map ? 0xffffff : new THREE.Color(colorHex(color)), ...extra});
    const kind = p.base || p.id;
    if (['mug', 'thermos', 'thermos2'].includes(kind)) {
      const wrap = document.createElement('canvas'); wrap.width = 2048; wrap.height = 1024;
      const x = wrap.getContext('2d'); x.fillStyle = colorHex(color); x.fillRect(0, 0, 2048, 1024);
      const img = st.previews.front && await loadImage(st.previews.front);
      const mug = kind === 'mug', r = mug ? .95 : kind === 'thermos2' ? .8 : .62, h = mug ? 2.2 : kind === 'thermos2' ? 2.6 : 3.1;
      if (img) { const [,,zw,zh] = p.zones.front.rect, ih = 1024 * .8, iw = ih * zw / zh * (h / (2*Math.PI*r)) * 2; x.drawImage(img, 1024 - iw/2, 100, iw, ih); }
      const t = texture(wrap); t.offset.x = .5; t.wrapS = THREE.RepeatWrapping;
      group.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64, 1, true), mat(t, {side: THREE.DoubleSide})));
      const bottom = new THREE.Mesh(new THREE.CircleGeometry(r, 64), mat(null, {side: THREE.DoubleSide})); bottom.rotation.x = -Math.PI/2; bottom.position.y = -h/2; group.add(bottom);
      if (mug) { const handle = new THREE.Mesh(new THREE.TorusGeometry(.6, .13, 16, 48, Math.PI), mat(null)); handle.rotation.z = -Math.PI/2; handle.position.x = r; group.add(handle); }
      else if (kind === 'thermos') { const cap = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .45, 40), mat(null)); cap.position.y = h/2 + .2; group.add(cap); const top = new THREE.Mesh(new THREE.RingGeometry(.34, r, 40), mat(null, {side: THREE.DoubleSide})); top.rotation.x = -Math.PI/2; top.position.y = h/2; group.add(top); }
    } else {
      const depth = {poster: .02, phonecase: .12, pillow: .55, cap: .6, bag: .25, canvas: .08, puzzle: .03, mousepad: .03, flag: .02, towel: .05, notebook: .12, keychain: .08, badge: .2, backpack: .6, beanie: .55, cosmetic: .4, socks: .15}[kind] ?? .34;
      const front = await canvasFor('front' in p.zones ? 'front' : firstSide(p.id)), back = await canvasFor('back');
      const m = c => mat(texture(c), {alphaTest: .5});
      if (p.id === 'phonecase') { group.add(new THREE.Mesh(puffy(back, depth), m(back))); const inner = new THREE.Mesh(puffy(back, .02), mat(null)); inner.rotation.y = Math.PI; inner.material.map = texture(back); inner.material.color.set(0x777777); inner.material.alphaTest = .5; group.add(inner); }
      else {
        group.add(new THREE.Mesh(puffy(front, depth), m(front)));
        const b = new THREE.Mesh(puffy(back, depth), m(back)); b.rotation.y = Math.PI; group.add(b);
      }
    }
  }
  const draw = () => { if (!renderer) return; group.rotation.set(rotX, rotY, 0); renderer.render(scene, camera); };
  if (renderer) {
    box.append(renderer.domElement);
    const size = () => { renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(box.clientWidth, box.clientWidth); draw(); };
    addEventListener('resize', size); size();
    let drag;
    box.onpointerdown = e => { drag = [e.clientX, e.clientY]; box.setPointerCapture(e.pointerId); };
    box.onpointermove = e => { if (!drag) return; rotY += (e.clientX - drag[0]) * .01; rotX = Math.max(-.7, Math.min(.7, rotX + (e.clientY - drag[1]) * .005)); drag = [e.clientX, e.clientY]; draw(); };
    box.onpointerup = box.onpointercancel = () => drag = null;
    const zoomTo = z => { camera.zoom = Math.max(.7, Math.min(1.8, z)); camera.updateProjectionMatrix(); $('#z').value = camera.zoom; draw(); };
    box.addEventListener('wheel', e => { e.preventDefault(); zoomTo(camera.zoom - e.deltaY * .001); }, {passive: false});
    $('#z').oninput = e => zoomTo(+e.target.value);
    if (p.id === 'phonecase') rotY = -.3;
  }
  async function flat() {
    for (const c of $$('canvas[data-side]')) await renderMockup(c, p.id, color, c.dataset.side, st.previews[c.dataset.side]);
    const art = st.previews[firstSide(p.id)];
    for (const c of $$('canvas[data-set]')) await renderMockup(c, c.dataset.set, color, 'front', art);
  }
  const all = async () => { await flat(); if (renderer) { await build(); draw(); } };
  $$('[data-c]').forEach(b => b.onclick = () => { color = b.dataset.c; $$('[data-c]').forEach(s => s.setAttribute('aria-pressed', s === b)); all(); });
  $$('[data-dl]').forEach(b => b.onclick = () => download(`${p.id}-${b.dataset.dl}-maket.png`, $(`canvas[data-side="${b.dataset.dl}"]`).toDataURL()));
  await all();
});
