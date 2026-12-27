const CLAVE = BIB.clave;
const enArchivo = typeof DATOS !== 'undefined' ? DATOS : null;
const tLocal = +localStorage.getItem(CLAVE + '_t') || 0;
const db = enArchivo && enArchivo.t >= tLocal ? enArchivo.items : JSON.parse(localStorage.getItem(CLAVE) || '[]');
let tiempo = Math.max(tLocal, enArchivo?.t ?? 0);
let pendiente = !enArchivo || tLocal > enArchivo.t;
let items = [];

const miniatura = BIB.miniatura ?? (u => u);

// Separador de un campo lista
const sepLista = c => typeof c?.lista === 'object' ? c.lista : { split: ',', join: ', ' };

// Deja los campos con el tipo correcto
function normalizar() {
  for (const m of db) {
    for (const c of BIB.campos) {
      if (c.lista && !Array.isArray(m[c.n])) m[c.n] = typeof m[c.n] === 'string' ? m[c.n].split(sepLista(c).split).map(s => s.trim()).filter(Boolean) : m[c.n] || [];
      if (c.filas) m[c.n] ||= [];
    }
    BIB.normalizar?.(m);
  }
}

// Recalcula los valores derivados
function recalcular() {
  items = db.map(m => ({ ...m, rel: fechaOrden(BIB.fechaDe ? BIB.fechaDe(m) : m.estreno, m.anio), ...BIB.derivar(m) }));
  BIB.recalcular?.();
}

// Guarda en localStorage
const guardarLocal = () => {
  localStorage.setItem(CLAVE, JSON.stringify(db));
  localStorage.setItem(CLAVE + '_t', tiempo);
};

// Guarda y redibuja tras un cambio
function datosCambiaron(guardar = true) {
  normalizar();
  if (guardar) { tiempo = Date.now(); guardarLocal(); }
  recalcular();
  construirFiltros();
  dibujar();
  if (enGraficos()) dibujarGraficos();
  if (guardar) { guardarArchivo(); window.nube?.(); }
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
  let nuevos;
  try { nuevos = JSON.parse(await archivo.files[0].text()); } catch {}
  archivo.value = '';
  if (!Array.isArray(nuevos) || !nuevos.every(m => m?.titulo && m.id)) return alert('Ese archivo no es una librería válida.');
  const ids = new Set(db.map(m => m.id)), comunes = nuevos.filter(m => ids.has(m.id)).length;
  if (!confirm(`Se reemplazará ${BIB.nombre}: ${db.length} items actuales por ${nuevos.length} (${comunes} coinciden). ¿Continuar?`)) return;
  db.splice(0, db.length, ...nuevos);
  datosCambiaron();
});
