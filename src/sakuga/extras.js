// Tiras de 3 cuadros por clip (canvas) y visor del clip. Se engancha a nucleo/ con los ganchos de BIB.

const FR = [0.1, 0.5, 0.9];
const cache = new Map();

const cubrir = (cv, fuente, w, h) => {
  const k = Math.max(cv.width / w, cv.height / h);
  cv.getContext('2d').drawImage(fuente, (cv.width - w * k) / 2, (cv.height - h * k) / 2, w * k, h * k);
};

// Un <video> oculto salta a 3 momentos; dibujarlo en un canvas de otro sitio está permitido (solo no se puede leer de vuelta)
const desdeVideo = (url, poner) => new Promise((ok, mal) => {
  const v = document.createElement('video');
  let i = 0;
  const cierra = () => { v.removeAttribute('src'); v.load(); };
  const salta = () => { v.currentTime = v.duration * FR[i]; };
  v.muted = true; v.preload = 'auto';
  v.onerror = () => { cierra(); mal(); };
  v.onloadedmetadata = () => isFinite(v.duration) ? salta() : (cierra(), mal());
  v.onseeked = () => { poner(i, v, v.videoWidth, v.videoHeight); if (++i < FR.length) salta(); else { cierra(); ok(); } };
  setTimeout(() => { cierra(); mal(); }, 30000);
  v.src = url;
});

async function hacerTira(tira) {
  const url = tira.dataset.src, cvs = [...tira.querySelectorAll('canvas')], hecho = cache.get(url);
  if (hecho) { hecho.forEach((c, i) => cvs[i].getContext('2d').drawImage(c, 0, 0)); return tira.classList.add('lista'); }
  const copias = cvs.map(() => Object.assign(document.createElement('canvas'), { width: 320, height: 180 }));
  const poner = (i, fuente, w, h) => { cubrir(copias[i], fuente, w, h); cvs[i].getContext('2d').drawImage(copias[i], 0, 0); };
  try { await desdeVideo(url, poner); cache.set(url, copias); tira.classList.add('lista'); }
  catch { tira.classList.add('fallo'); }
}

// Cola: 3 tiras a la vez; las que ya salieron de pantalla se saltan
const cola = [];
let activas = 0;
function siguiente() {
  while (activas < 3 && cola.length) {
    const t = cola.shift();
    if (!t.isConnected) continue;
    activas++;
    hacerTira(t).finally(() => { activas--; siguiente(); });
  }
}

let animes = [];
const general = new Map(); // id de anime -> título de su serie (como la vista Series de anime)
const nm = x => String(x ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
const medioDe = f => ['Manga', 'Light Novel', 'Novel', 'One Shot', 'One-Shot'].includes(f) ? 'Manga' : 'Anime';
const fechaDe = m => Date.parse(m.inicio) || (m.anio ? Date.UTC(m.anio, 0) : Infinity);

// Series: entradas unidas por Sequel/Prequel; su nombre es el campo "serie" de alguna o la primera temporada
function agrupar() {
  general.clear();
  const porTitulo = new Map();
  for (const m of animes) for (const n of [m.titulo, m.ingles, m.nativo]) n && porTitulo.set(medioDe(m.formato) + '|' + nm(n), m);
  const padre = new Map(animes.map(m => [m.id, m.id]));
  const raiz = id => { while (padre.get(id) !== id) id = padre.get(id); return id; };
  for (const m of animes) for (const r of m.relaciones ?? []) {
    const o = r.tipo === 'Sequel' || r.tipo === 'Prequel' ? porTitulo.get(medioDe(r.formato || m.formato) + '|' + nm(r.titulo)) : null;
    if (o) padre.set(raiz(m.id), raiz(o.id));
  }
  const por = new Map();
  for (const m of animes) { const k = raiz(m.id); agregar(por, k, m); }
  for (const ms of por.values()) {
    ms.sort((a, b) => fechaDe(a) - fechaDe(b) || a.id - b.id);
    const t = ms.find(m => m.serie)?.serie || ms[0].titulo;
    for (const m of ms) general.set(m.id, t);
  }
}

async function cargarAnimes() {
  animes = await leerLibreria('datos/datos-anime.js', 'anime');
  agrupar();
  const opciones = lista => [...new Set(lista)].sort((p, q) => p.localeCompare(q)).map(x => `<option>${esc(x)}</option>`).join('');
  document.getElementById('obras').innerHTML = opciones(general.values());
  document.getElementById('animes').innerHTML = opciones(animes.map(a => a.titulo));
}

// Entrada de tu biblioteca con ese nombre -> { temporada: su título, serie: la serie completa } o null.
// Con season (S2, S3...) se sigue la cadena de secuelas: "my hero academia" + S2 = "Boku no Hero Academia 2".
BIB.buscarObra = (n, season = 1, explicita = true) => {
  const ks = [nm(n), nm(n.replace(/\s+series$/i, ''))];
  let a = animes.find(x => [x.titulo, x.ingles, x.nativo, ...[].concat(x.sinonimos ?? [])].some(t => t && ks.includes(nm(t))));
  for (let i = 1; a && i < season; i++) {
    const r = (a.relaciones ?? []).find(r => r.tipo === 'Sequel' && (!r.formato || r.formato === 'TV') && animes.some(x => nm(x.titulo) === nm(r.titulo)));
    if (!r) break;
    a = animes.find(x => nm(x.titulo) === nm(r.titulo));
  }
  if (!a) return null;
  // Si el paste no dice la season y esta tiene secuela en tu biblioteca, no se adivina: queda solo la Obra
  const sigue = a.relaciones?.some(r => r.tipo === 'Sequel' && (!r.formato || r.formato === 'TV') && animes.some(x => nm(x.titulo) === nm(r.titulo)));
  return { temporada: !explicita && sigue ? '' : a.titulo, serie: general.get(a.id) ?? a.titulo };
};

let idClip = null;
const rankear = v => {
  for (const b of crank.children) { const n = +b.dataset.n; b.classList.toggle('on', v != null && v >= n); b.classList.toggle('media', v != null && v === n - 0.5); }
  cnota.textContent = v == null ? '' : v;
};
const chip = (t, extra = '', clase = '') => `<span class="chip ${clase}"><button type="button" class="tg" data-q="${esc(t)}" title="Buscar «${esc(t)}» en tus clips">${esc(t)}</button>${extra}</span>`;
const grupo = (tit, chips) => chips.length ? `<h4>${tit}</h4><div class="chips">${chips.join('')}</div>` : '';
function abrirClip(id) {
  const m = items.find(x => x.id === id);
  idClip = id;
  cpantalla.innerHTML = m.video ? `<video src="${esc(m.video)}" controls autoplay loop muted playsinline></video>`
    : '<p class="vacio">Este clip no tiene link del video: edítalo para agregarlo.</p>';
  ctitulo.textContent = m.titulo;
  ctags.innerHTML = grupo('Animadores', m.artistas.map(a => chip(a)))
    + grupo('Obra', m.serie ? [chip(m.serie, `<a class="ira" href="paginas/anime.html?q=${encodeURIComponent(m.temporada || m.serie)}" title="Abrir en tu biblioteca de anime">↗</a>`)] : [])
    + grupo('Season', m.temporada && m.temporada !== m.serie ? [chip(m.temporada)] : [])
    + grupo('Técnica', m.tecnicas.map(t => chip(t, '', 'tec')))
    + grupo('Tags', m.etiquetas.map(t => chip(t)));
  ccol.innerHTML = grupo('Colecciones', m.pools.map(t => chip(t)));
  const lin = [[m.detalle], [m.fuente, m.tam, m.fps && m.fps + ' fps'], [m.score != null && 'Score ' + m.score, m.favs != null && m.favs + ' ♥'], [m.posteado || m.fecha]]
    .map(l => l.filter(Boolean).join(' · ')).filter(Boolean);
  cstats.innerHTML = lin.map(l => `<p>${esc(l)}</p>`).join('');
  cnotas.textContent = m.notas || '';
  cweb.hidden = !m.url; cweb.href = m.url || '#';
  rankear(m.mia);
  if (!dclip.open) dclip.showModal();
}

Object.assign(BIB, {
  // Season solo aparece con una Obra elegida; si esta cambia, la season elegida se limpia
  alBotones: () => {
    if (!estado.serie || !items.some(m => m.serie === estado.serie && m.temporada === estado.temporada)) estado.temporada = '';
    ftemporada.hidden = !estado.serie;
  },
  alIniciar: () => {
    combinada.hidden = true;
    cargarAnimes();
    new MutationObserver(() => grid.querySelectorAll('.tira:not([data-hecho])').forEach(t => { t.dataset.hecho = 1; t.dataset.src && cola.push(t); siguiente(); }))
      .observe(grid, { childList: true });

    // Clic en la mitad izquierda de una estrella = media estrella (4.5), en la derecha = entera; repetirlo la quita
    crank.addEventListener('click', ev => {
      const b = ev.target.closest('[data-n]');
      if (!b) return;
      const r = b.getBoundingClientRect(), mitad = ev.shiftKey || (ev.detail > 0 && ev.clientX - r.left < r.width / 2); // con teclado (Enter) cuenta entera
      const o = db.find(x => x.id === idClip), n = +b.dataset.n - (mitad ? 0.5 : 0);
      o.mia = o.mia === n ? null : n;
      datosCambiaron();
      rankear(o.mia);
    });
    ctags.addEventListener('click', ev => {
      const b = ev.target.closest('[data-q]');
      if (!b) return;
      q.value = b.dataset.q; dclip.close(); refrescar();
    });
    ceditar.addEventListener('click', () => { dclip.close(); abrirEditor(idClip); });
    ccerrar.addEventListener('click', () => dclip.close());
    dclip.addEventListener('close', () => { cpantalla.innerHTML = ''; }); // corta el video
    cerrarFuera(dclip);
  }
});
