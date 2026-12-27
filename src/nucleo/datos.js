// Única fuente de verdad: localStorage, archivo, importar y exportar.
// Los elementos con id (q, grid, fgenero...) se usan como variables globales.
const CLAVE = BIB.clave;
// Se usa el archivo de datos salvo que localStorage tenga algo más nuevo
const enArchivo = typeof DATOS !== 'undefined' ? DATOS : null;
const tLocal = +localStorage.getItem(CLAVE + '_t') || 0;
const db = enArchivo && enArchivo.t >= tLocal ? enArchivo.items : JSON.parse(localStorage.getItem(CLAVE) || '[]');
let tiempo = Math.max(tLocal, enArchivo?.t ?? 0);
let pendiente = !enArchivo || tLocal > enArchivo.t;
let items = [];

const miniatura = BIB.miniatura ?? (u => u);

const sepLista = c => typeof c?.lista === 'object' ? c.lista : { split: ',', join: ', ' };

function normalizar() {
  for (const m of db) {
    for (const c of BIB.campos) {
      if (c.lista && !Array.isArray(m[c.n])) m[c.n] = typeof m[c.n] === 'string' ? m[c.n].split(sepLista(c).split).map(s => s.trim()).filter(Boolean) : m[c.n] || [];
      if (c.filas) m[c.n] ||= [];
    }
    BIB.normalizar?.(m);
  }
}

function recalcular() {
  items = db.map(m => ({ ...m, rel: fechaOrden(BIB.fechaDe ? BIB.fechaDe(m) : m.estreno, m.anio), ...BIB.derivar(m) }));
  BIB.recalcular?.();
}

const guardarLocal = () => {
  localStorage.setItem(CLAVE, JSON.stringify(db));
  localStorage.setItem(CLAVE + '_t', tiempo);
};

// Llamar solo cuando cambian los datos
function datosCambiaron(guardar = true) {
  normalizar();
  if (guardar) { tiempo = Date.now(); guardarLocal(); }
  recalcular();
  construirFiltros();
  dibujar();
  if (enGraficos()) dibujarGraficos();
  if (guardar) { guardarArchivo(); window.nube?.(); }
  // al abrir, la copia local se guarda en tiempo libre y sin pisar lo que otra pestaña haya guardado
  else (window.requestIdleCallback || setTimeout)(() => { if ((+localStorage.getItem(CLAVE + '_t') || 0) <= tiempo) guardarLocal(); });
}

exportar.addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(db, null, 1)], { type: 'application/json' }));
  a.download = BIB.exporta;
  a.click();
});

importar.addEventListener('click', () => archivo.click());
archivo.addEventListener('change', async () => {
  db.splice(0, db.length, ...JSON.parse(await archivo.files[0].text()));
  datosCambiaron();
});
