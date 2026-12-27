// Panel flotante de cada filtro: lista con buscador, chips y cuadrícula de años.
const panel = document.querySelector('#panel');
const MAX = 80;
let abierto = null, decadaVista = null, ultimoAbierto = null;
let cuentas = null; // conteos del filtro abierto; no se recalculan por letra del buscador

function abrir(k) {
  if (k !== ultimoAbierto) decadaVista = null;
  ultimoAbierto = k;
  abierto = k;
  cuentas = null;
  const modo = cfg[k].modo;
  panel.innerHTML = (modo === 'anio' ? '' : '<div class="ph"><input id="pbusca" type="search" placeholder="Buscar..." autocomplete="off"><button type="button" id="porden"></button></div>')
    + `<div id="plista" class="${modo === 'multi' ? 'chips' : modo === 'anio' ? 'anio' : 'lista'}"></div>`;
  panel.hidden = false;
  const r = cfg[k].boton.getBoundingClientRect();
  panel.style.top = r.bottom + scrollY + 6 + 'px';
  panel.style.left = Math.max(8, Math.min(r.left + scrollX, innerWidth - panel.offsetWidth - 8)) + 'px';
  if (modo !== 'anio') { pintarOrden(); if (matchMedia('(hover:hover)').matches) pbusca.focus(); }
  pintar();
}

function cerrar() { abierto = null; panel.hidden = true; }
const pintarOrden = () => { porden.textContent = cfg[abierto].cant ? 'Por cantidad' : 'A a Z'; };
const pintar = () => cfg[abierto].modo === 'anio' ? pintarAnios() : pintarLista();

const opcion = (attr, valor, texto, n, on, extra = '') =>
  `<button type="button" class="op${on ? ' on' : ''}${extra}" data-${attr}="${esc(valor)}"${n || on ? '' : ' disabled'}>${esc(texto)} <small>${n}</small></button>`;

function pintarLista() {
  const k = abierto, sel = estado[k], multi = sel instanceof Set;
  const c = cuentas ??= conteos(k), txt = pbusca.value.toLowerCase();
  const vs = valoresDe[k].filter(v => (!txt || v.toLowerCase().includes(txt)) && (c.get(v) || (multi ? sel.has(v) : sel === v)));
  if (cfg[k].cant) vs.sort((a, b) => (c.get(b) || 0) - (c.get(a) || 0)); // sort estable: a igual cantidad queda A a Z
  const scroll = plista.scrollTop;
  plista.innerHTML = vs.slice(0, MAX).map(v => opcion('v', v, v, c.get(v) || 0, multi ? sel.has(v) : sel === v)).join('')
    + (vs.length > MAX ? `<p class="mas">+${vs.length - MAX} más: sigue escribiendo para acotar</p>` : '')
    || '<p class="mas">Sin resultados</p>';
  plista.scrollTop = scroll;
}

function pintarAnios() {
  const k = abierto;
  const c = new Map();
  for (const m of filtrar(k, 'estacion')) if (m[k]) c.set(m[k], (c.get(m[k]) || 0) + 1);
  const decs = [...new Set(valoresDe[k].map(a => Math.floor(a / 10) * 10))];
  if (!decs.length) { plista.innerHTML = '<p class="mas">Sin datos</p>'; return; }
  const d = decadaVista ?? (estado[k] ? Math.floor(parseInt(estado[k]) / 10) * 10 : decs.at(-1));
  const nDec = x => [...c].reduce((s, [y, n]) => Math.floor(y / 10) * 10 === x ? s + n : s, 0);
  plista.innerHTML = `<div class="dec">${decs.map(x => opcion('y', x + 's', x + 's', nDec(x), estado[k] === x + 's', x === d ? ' vista' : '')).join('')}</div>`
    + `<div class="anios">${Array.from({ length: 10 }, (_, i) => d + i).map(y => opcion('y', y, y, c.get(y) || 0, estado[k] === String(y))).join('')}</div>`
    + (BIB.anioExtra?.() ?? '');
}

function aplicar() { cuentas = null; actualizarBotones(); refrescar(); if (abierto) pintar(); }

panel.addEventListener('click', ev => {
  if (ev.target.id === 'porden') { cfg[abierto].cant = !cfg[abierto].cant; pintarOrden(); return pintar(); }
  const b = ev.target.closest('.op');
  if (!b) return;
  const k = abierto, e = estado[k];
  if (b.dataset.y) {
    const y = b.dataset.y;
    estado[k] = estado[k] === y ? '' : y;
    BIB.alElegirAnio?.();
    if (y.endsWith('s')) decadaVista = parseInt(y); else if (!BIB.anioExtra) cerrar();
  } else if (BIB.anioClic?.(b)) {
  } else if (e instanceof Set) {
    e.has(b.dataset.v) ? e.delete(b.dataset.v) : e.add(b.dataset.v);
  } else {
    estado[k] = e === b.dataset.v ? '' : b.dataset.v;
    cerrar();
  }
  aplicar();
});
panel.addEventListener('input', ev => ev.target.id === 'pbusca' && pintarLista());

for (const k of claves) cfg[k].boton.addEventListener('click', () => {
  if (cfg[k].modo === 'bool') { cerrar(); estado[k] = !estado[k]; return aplicar(); }
  abierto === k ? cerrar() : abrir(k);
});
// composedPath: el botón clicado puede haberse redibujado ya
document.addEventListener('click', ev => { if (abierto && !ev.composedPath().includes(panel) && !ev.target.closest('.filtro')) cerrar(); });
document.addEventListener('keydown', ev => ev.key === 'Escape' && abierto && cerrar());

if (window.masbtn) {
  const contar = () => { const n = mas.querySelectorAll('.activo').length; masbtn.textContent = n ? `Más filtros (${n})` : 'Más filtros'; masbtn.classList.toggle('activo', n > 0); };
  new MutationObserver(contar).observe(mas, { subtree: true, attributes: true, attributeFilter: ['class'] });
  masbtn.addEventListener('click', () => { mas.hidden = !mas.hidden; masbtn.setAttribute('aria-expanded', !mas.hidden); });
  document.addEventListener('click', ev => { if (!mas.hidden && !ev.target.closest('.masbox') && !ev.composedPath().includes(panel)) mas.hidden = true; });
  document.addEventListener('keydown', ev => ev.key === 'Escape' && !abierto && (mas.hidden = true));
  contar();
}
