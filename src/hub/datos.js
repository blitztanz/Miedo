
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
// Escapa HTML
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESCAPES[c]);
// Título o nombre de un item
const tituloDe = m => m.titulo || m.nombre || '';

// Portada en tamaño chico
const chica = u => String(u || '')
  .replace(/(anilistcdn\/media\/\w+\/cover\/)extraLarge\//, '$1large/')
  .replace(/(image\.tmdb\.org\/t\/p\/)(original|w1280|w780|w500)/, '$1w342')
  .replace(/(e\.snmc\.io\/i\/)\d+\//, '$1300/');

// Lee una librería
const leer = lib => leerLibreria(lib.archivo, lib.clave);

// Indica si un campo está vacío
const vacio = v => v == null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length);

// Lee los avisos ignorados
const leerIgnorados = () => { try { return new Set(JSON.parse(localStorage.getItem('hub_ignorados') || '[]')); } catch { return new Set(); } };
// Guarda los avisos ignorados
const guardarIgnorados = set => { try { localStorage.setItem('hub_ignorados', JSON.stringify([...set])); } catch {} };

// Datos que faltan en un item
const faltantes = (lib, items) => items
  .map(m => ({ m, faltan: lib.revisar(m).filter(([, , v]) => vacio(v)).map(([campo, et]) => ({ campo, et, clave: `${lib.id}|${m.id ?? m.titulo}|${campo}` })) }))
  .filter(x => x.faltan.length);
// Cuenta los pendientes
const cuentaPend = (x, ign) => x.faltan.filter(f => !ign.has(f.clave)).length;
