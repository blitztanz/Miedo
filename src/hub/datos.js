// Lectura de cada librería y detección de datos faltantes (hub.js y revision.js).

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESCAPES[c]);
const tituloDe = m => m.titulo || m.nombre || '';

// Portada chica, igual que cada BIB.miniatura
const chica = u => String(u || '')
  .replace(/(anilistcdn\/media\/\w+\/cover\/)extraLarge\//, '$1large/')
  .replace(/(image\.tmdb\.org\/t\/p\/)(original|w1280|w780|w500)/, '$1w342')
  .replace(/(e\.snmc\.io\/i\/)\d+\//, '$1300/');

const leer = lib => leerLibreria(lib.archivo, lib.clave);

const vacio = v => v == null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length);

const leerIgnorados = () => { try { return new Set(JSON.parse(localStorage.getItem('hub_ignorados') || '[]')); } catch { return new Set(); } };
const guardarIgnorados = set => { try { localStorage.setItem('hub_ignorados', JSON.stringify([...set])); } catch {} };

// Entradas con datos faltantes: [{ m, faltan: [{ campo, et, clave }] }]
const faltantes = (lib, items) => items
  .map(m => ({ m, faltan: lib.revisar(m).filter(([, , v]) => vacio(v)).map(([campo, et]) => ({ campo, et, clave: `${lib.id}|${m.id ?? m.titulo}|${campo}` })) }))
  .filter(x => x.faltan.length);
const cuentaPend = (x, ign) => x.faltan.filter(f => !ign.has(f.clave)).length;
