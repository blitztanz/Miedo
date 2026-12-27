// Entradas con datos importantes faltantes, por librería (reglas en hub/librerias.js, campo `revisar`).
// La ✕ marca un dato como "no cuenta" y se guarda en este navegador.

let ignorados = leerIgnorados();
let verOcultos = false;
const filtro = {};
let datos = [];

const hrefDe = (lib, m) => `${lib.href}?q=${encodeURIComponent(tituloDe(m))}`;

function seccion({ lib, total, lista }) {
  const vistas = lista.map(x => ({ ...x, faltan: x.faltan.filter(f => verOcultos || !ignorados.has(f.clave)) })).filter(x => x.faltan.length);
  const pendientes = vistas.reduce((s, x) => s + cuentaPend(x, ignorados), 0);
  const porCampo = new Map();
  vistas.forEach(x => x.faltan.forEach(f => porCampo.set(f.campo, { et: f.et, n: (porCampo.get(f.campo)?.n || 0) + 1 })));
  const sel = porCampo.has(filtro[lib.id]) ? filtro[lib.id] : null;
  const filas = (sel ? vistas.filter(x => x.faltan.some(f => f.campo === sel)) : vistas);
  const cab = `<div class="sec-cab"><h2>${esc(lib.nombre)}</h2><span class="cuenta">${total} ${lib.unidad[total === 1 ? 0 : 1]} · ${pendientes} por completar</span><a href="${esc(lib.href)}">Abrir →</a></div>`;
  let cuerpo;
  if (!total) cuerpo = `<p class="vacia">Aún no hay ${lib.unidad[1]} guardadas.</p>`;
  else if (!vistas.length) cuerpo = '<p class="todo-ok">Todo completo ✓</p>';
  else cuerpo = `<div class="filtros">
      <button data-lib="${lib.id}" data-campo="" class="${sel ? '' : 'on'}">Todos (${vistas.length})</button>
      ${[...porCampo].map(([c, v]) => `<button data-lib="${lib.id}" data-campo="${esc(c)}" class="${sel === c ? 'on' : ''}">Sin ${esc(v.et.toLowerCase())} (${v.n})</button>`).join('')}
    </div>
    <ul class="lista">${filas.map(x => `<li class="fila">
      <div class="mini">${x.m.poster ? `<img src="${esc(chica(x.m.poster))}" alt="" loading="lazy" onerror="this.remove()">` : ''}</div>
      <div><h3><a href="${esc(hrefDe(lib, x.m))}" title="Abrir en ${esc(lib.nombre)} ya buscada">${esc(tituloDe(x.m))}</a></h3>
      <div class="chips">${x.faltan.map(f => ignorados.has(f.clave)
        ? `<span class="falta apagada">${esc(f.et)}<button type="button" data-clave="${esc(f.clave)}" title="Volver a avisar">↺</button></span>`
        : `<span class="falta">Sin ${esc(f.et.toLowerCase())}<button type="button" data-clave="${esc(f.clave)}" title="No cuenta: no avisar más de esto">✕</button></span>`).join('')}</div></div>
    </li>`).join('')}</ul>`;
  return `<section class="sec" style="--c:${lib.color};--asp:${lib.aspecto}">${cab}${cuerpo}</section>`;
}

function dibujar() {
  const pend = datos.reduce((s, d) => s + d.lista.reduce((t, x) => t + cuentaPend(x, ignorados), 0), 0);
  const entradas = datos.reduce((s, d) => s + d.lista.filter(x => cuentaPend(x, ignorados)).length, 0);
  document.getElementById('resumen').textContent = pend
    ? `${pend} datos por completar en ${entradas} ${entradas === 1 ? 'entrada' : 'entradas'}.` : 'Todo está completo ✓';
  document.getElementById('nocuenta').textContent = ignorados.size ? `(${ignorados.size})` : '';
  document.getElementById('secciones').innerHTML = datos.map(seccion).join('');
}

document.getElementById('verocultos').addEventListener('change', e => { verOcultos = e.target.checked; dibujar(); });
document.getElementById('secciones').addEventListener('click', e => {
  const f = e.target.closest('[data-campo]');
  if (f) { filtro[f.dataset.lib] = f.dataset.campo || null; return dibujar(); }
  const b = e.target.closest('[data-clave]');
  if (!b) return;
  ignorados.has(b.dataset.clave) ? ignorados.delete(b.dataset.clave) : ignorados.add(b.dataset.clave);
  guardarIgnorados(ignorados);
  dibujar();
});

(async () => {
  datos = await Promise.all(LIBRERIAS.map(async lib => { const items = await leer(lib); return { lib, total: items.length, lista: faltantes(lib, items) }; }));
  dibujar();
})();
