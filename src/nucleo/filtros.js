// Estado de los filtros (BIB.filtros), resultados y conteos; los paneles viven en selectores.js.
// modo: unico | multi (la entrada debe tener TODOS) | anio | bool (un clic, sin panel).
// n: cuántos valores del campo cuentan. cant: el panel parte ordenado por cantidad.
const cfg = Object.fromEntries(BIB.filtros.map(f => [f.k, { boton: document.getElementById(f.id), modo: f.modo, n: f.n, cant: f.cant }]));
const claves = Object.keys(cfg);
const estado = Object.fromEntries(claves.map(k => [k, cfg[k].modo === 'multi' ? new Set() : cfg[k].modo === 'bool' ? false : '']));
Object.assign(estado, BIB.estadoExtra?.());
const valoresDe = {};

const colador = new Intl.Collator().compare;
const claveOrden = v => v.match(/\[(.+)\]/)?.[1] ?? v;
const esLatino = v => !/[^\u0000-\u024F]/.test(v.replace(/\s*\[.*\]/, ''));
const ordenarValores = vs => vs.map(v => ({ v, lat: esLatino(v), k: claveOrden(v) })).sort((a, b) => b.lat - a.lat || colador(a.k, b.k)).map(x => x.v);

const valoresDeEntrada = (m, k) => { const v = m[k], n = cfg[k].n; return Array.isArray(v) ? (v.length > n ? v.slice(0, n) : v) : [v]; };

function construirFiltros() {
  for (const k of claves) {
    if (cfg[k].modo === 'anio') { valoresDe[k] = [...new Set(items.map(m => m[k]).filter(Boolean))].sort((a, b) => a - b); continue; }
    if (cfg[k].modo === 'bool') continue;
    valoresDe[k] = ordenarValores([...new Set(items.flatMap(m => valoresDeEntrada(m, k)))].filter(Boolean));
    const hay = new Set(valoresDe[k]);
    if (estado[k] instanceof Set) { for (const v of estado[k]) hay.has(v) || estado[k].delete(v); }
    else if (!hay.has(estado[k])) estado[k] = '';
  }
  actualizarBotones();
}

function actualizarBotones() {
  BIB.alBotones?.();
  for (const [k, c] of Object.entries(cfg)) {
    const e = estado[k], multi = e instanceof Set;
    const on = multi ? e.size : e;
    const txt = multi ? (e.size <= 2 ? [...e].join(' + ') : e.size + ' elegidos') : e + (k === 'anio' && BIB.textoAnio ? BIB.textoAnio() : '');
    c.boton.textContent = on && c.modo !== 'bool' ? `${c.boton.dataset.label}: ${txt}` : c.boton.dataset.label;
    c.boton.classList.toggle('activo', !!on);
  }
}

const hayFiltros = () => !!q.value || !!BIB.hayExtra?.() || claves.some(k => estado[k] instanceof Set ? estado[k].size : estado[k]);

function limpiarFiltros() {
  q.value = '';
  for (const k of claves) estado[k] instanceof Set ? estado[k].clear() : (estado[k] = cfg[k].modo === 'bool' ? false : '');
  BIB.alLimpiar?.();
  actualizarBotones();
}

function regla(k) {
  const e = estado[k];
  if (cfg[k].modo === 'anio') {
    if (!e) return null;
    if (e.endsWith('s')) { const d = parseInt(e); return m => m[k] && Math.floor(m[k] / 10) * 10 === d; }
    const y = +e;
    return m => m[k] === y;
  }
  if (cfg[k].modo === 'bool') return e ? m => !!m[k] : null;
  if (e instanceof Set) {
    if (!e.size) return null;
    const pedidos = [...e];
    return m => { const v = valoresDeEntrada(m, k); return pedidos.every(x => v.includes(x)); };
  }
  return e ? m => valoresDeEntrada(m, k).includes(e) : null;
}

// Entradas que cumplen búsqueda y filtros; `excluir` ignora filtros (para contar sus opciones)
function filtrar(...excluir) {
  const txt = q.value.toLowerCase(), condicion = BIB.condicion;
  const reglas = claves.filter(k => !excluir.includes(k)).map(regla).filter(Boolean);
  return items.filter(m => (!txt || m.texto.includes(txt)) && (!condicion || condicion(m, excluir)) && reglas.every(r => r(m)));
}

function conteos(k) {
  const c = new Map();
  // En multi se cuenta con lo elegido incluido: cada opción muestra cuántas quedarían al sumarla
  for (const m of cfg[k].modo === 'multi' ? filtrar() : filtrar(k)) for (const v of new Set(valoresDeEntrada(m, k))) c.set(v, (c.get(v) || 0) + 1);
  return c;
}

function aplicarFiltros() {
  const vis = filtrar();
  const k = orden.value, asc = ordenDir === 'asc', dir = asc ? 1 : -1;
  const txt = BIB.ordenTexto[k];
  const lista = BIB.unidades ? BIB.unidades(new Set(vis.map(m => m.id))) : vis;
  if (txt) {
    const r = lista.map(m => ({ m, t: txt(m) })).sort((a, b) => colador(a.t, b.t)).map(x => x.m);
    return asc ? r : r.reverse();
  }
  const v = m => m[k] ?? (k === 'mod' ? 0 : null); // sin modificación = la más antigua; sin valor, siempre al final
  return lista.sort((a, b) => {
    const x = v(a), y = v(b);
    if (x == null || y == null) return (x == null) - (y == null);
    return (x - y) * dir || (k === 'mia' ? (a.comb ?? -1) - (b.comb ?? -1) : BIB.desempate?.(k, a, b) ?? 0) * dir;
  });
}
