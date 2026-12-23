// The map library is heavy, so it is fetched only when the map is near the screen
const css = document.createElement('link'), lib = document.createElement('script');
css.rel = 'stylesheet'; css.href = 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css';
lib.src = 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js'; lib.onload = start;
new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); document.head.append(css, lib); } }, { rootMargin: '1200px 0px' }).observe(document.getElementById('map'));

function start() {
// Objects from the reference list on a calm map of Kyiv; choosing one flies to it in 3D
// c: 0 office, 1 residential, 2 commercial. p: [lat, lng] from the addresses in the reference letter
const objs = [
  { n: 'Офіс Climate Systems', t: 'Наш офіс', a: 'вул. Шолуденка, 1А', c: 0, p: [50.45123, 30.47677] },
  { s: 'project', n: 'ЖК White Lines', t: 'Житловий комплекс', a: 'Голосіївський просп., 76', w: 'Опалення, кондиціювання, вентиляція', c: 1, p: [50.39627, 30.50840], img: 'whitelines.webp', pos: '50% 30%' },
  { s: 'edeldorf', n: 'ЖК Edeldorf Hills', t: 'Житловий комплекс', a: 'вул. Старонаводницька, 42–44', w: 'Вентиляція й СПДЗ: будинки 1, 2, стилобат, паркінги', c: 1, p: [50.42619, 30.55507], img: 'edeldorf.webp', pos: '62% 45%' },
  { s: 'edelweiss', n: 'ЖК «Едельвейс»', t: 'Житловий комплекс', a: 'вул. Звіринецька, 72', w: 'Вентиляція й СПДЗ: будинки 1, 2, стилобат, паркінги', c: 1, p: [50.40527, 30.55431] },
  { s: 'naddnipryanske', n: 'Комплекс на Наддніпрянському шосе, 2-А', t: 'Житло, готель, офіси, торгівля', a: 'Наддніпрянське шосе, 2-А', w: 'Вентиляція й СПДЗ: 8 будинків і паркінг', c: 1, p: [50.40541, 30.56583] },
  { s: 'pravdy', n: 'Житловий район на проспекті Правди', t: 'Житловий район', a: 'навпроти перетину з просп. Василя Порика', w: 'Вентиляція й СПДЗ: будинки 7.2, 7.3', c: 1, p: [50.51148, 30.42189] },
  { s: 'orangerie', n: 'ЖК «Оранжерея»', t: 'Житловий комплекс', a: 'вул. Миколи Василенка, 2', w: 'Вентиляція й СПДЗ: будинки 2, 3 і паркінг', c: 1, p: [50.45512, 30.41694] },
  { s: 'vyshneve', n: 'ЖК у Вишневому', t: 'Житловий комплекс', a: 'Вишневе, вул. Остапа Вишні, 1', w: 'Вентиляція й СПДЗ будинків з паркінгом', c: 1, p: [50.38959, 30.37341] },
  { s: 'retroville', n: 'ТРЦ Ретровіль', t: 'Торговельний центр', a: 'просп. Європейського Союзу, 47', c: 2, p: [50.50360, 30.41662], img: 'retroville.webp', pos: '35% 60%' },
  { s: 'arsenal', n: 'Стадіон «Арсенал» і падел-корти', t: 'Спорт', a: 'вул. Михайла Грушевського, 36', w: 'Вентиляція кортів і будівель', c: 2, p: [50.44408, 30.54207] },
  { s: 'mazepy', n: 'Торговельний комплекс на Івана Мазепи, 1', t: 'Торговельний комплекс', a: 'вул. Івана Мазепи, 1', w: 'Протидимний захист', c: 2, p: [50.44464, 30.54476] },
];
const ll = o => [o.p[1], o.p[0]];
const map = new maplibregl.Map({
  container: 'map', style: 'https://tiles.openfreemap.org/styles/positron',
  center: [30.49, 50.44], zoom: 10.6, minZoom: 9, maxZoom: 18, maxBounds: [[29.6, 50.05], [31.4, 50.8]], cooperativeGestures: true, attributionControl: { compact: true }
});
map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');

// The base map in the brand's calm greys, water in a pale Cold Blue, labels in Ukrainian
map.on('load', () => {
  const set = (id, k, v) => map.getLayer(id) && map.setPaintProperty(id, k, v);
  set('background', 'background-color', '#eef0f2');
  set('water', 'fill-color', '#cfe7f8');
  set('waterway', 'line-color', '#cfe7f8');
  set('park', 'fill-color', '#e2e7e3');
  set('landcover_wood', 'fill-color', '#e2e7e3');
  set('landuse_residential', 'fill-color', '#e9ebee');
  set('building', 'fill-color', '#e1e3e6');
  map.getStyle().layers.forEach(l => {
    if (l.type === 'symbol' && map.getLayoutProperty(l.id, 'text-field'))
      map.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name:uk'], ['get', 'name']]);
    if (l.type === 'symbol') { set(l.id, 'text-color', '#6e6f72'); set(l.id, 'text-halo-color', '#eef0f2'); }
  });
  // buildings rise in 3D when you come close
  map.addLayer({
    id: 'b3d', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', minzoom: 14,
    paint: {
      'fill-extrusion-color': '#d9dcdf',
      'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 10],
      'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
      'fill-extrusion-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 15, .9]
    }
  }, 'waterway_line_label');
  overview(false);
});

const list = document.getElementById('list');
let num = 0, cur = null;
objs.forEach(o => {
  o.k = o.c ? ++num : '';
  // MapLibre moves the outer element with its own transform; the pin inside can scale freely
  const wrap = document.createElement('div'); wrap.className = 'mk';
  const el = document.createElement('button');
  el.type = 'button'; el.className = `pin c${o.c}`; el.setAttribute('aria-label', o.n);
  el.innerHTML = o.c ? o.k : '<img src="img/mark.svg" alt="">';
  wrap.append(el); o.pin = el;
  o.pop = new maplibregl.Popup({ offset: 22, maxWidth: '280px', focusAfterOpen: false })
    .setHTML(`<div class="pop">${o.img ? `<img src="img/${o.img}" alt="" style="object-position:${o.pos}">` : ''}<div><b>${o.n}</b><p>${o.a}</p>${o.w ? `<p>${o.w}</p>` : ''}${o.s ? `<a href="${o.s === 'project' ? 'project' : 'project-' + o.s}.html">Про проєкт</a>` : ''}</div></div>`);
  o.m = new maplibregl.Marker({ element: wrap }).setLngLat(ll(o)).setPopup(o.pop);
  const li = document.createElement('li');
  li.innerHTML = `<button type="button" class="c${o.c}"><i>${o.c ? o.k : '★'}</i><div><b>${o.n}</b><span>${o.a}</span></div></button>`;
  o.li = li; o.btn = li.firstChild;
  const go = () => { map.flyTo({ center: ll(o), zoom: 16.2, pitch: 58, bearing: -20, duration: 2200, essential: true, offset: innerWidth > 900 ? [160, 60] : [0, 60] }); if (!o.pop.isOpen()) o.m.togglePopup(); };
  o.btn.addEventListener('click', go);
  o.pop.on('open', () => { cur && cur !== o && cur.pop.isOpen() && cur.pop.remove(); cur = o; o.btn.classList.add('on'); el.classList.add('on'); o.btn.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
  o.pop.on('close', () => { o.btn.classList.remove('on'); el.classList.remove('on'); });
  list.append(li); o.m.addTo(map);
});

function overview(fly = true) {
  const b = new maplibregl.LngLatBounds();
  objs.forEach(o => b.extend(ll(o)));
  const side = document.querySelector('.mx').getBoundingClientRect();
  map.fitBounds(b, { padding: innerWidth > 900 ? { top: 70, bottom: 60, left: side.right + 50, right: 70 } : 40, pitch: 0, bearing: 0, duration: fly ? 1600 : 0 });
}
document.getElementById('all').addEventListener('click', () => { cur?.pop.remove(); overview(); });
}
