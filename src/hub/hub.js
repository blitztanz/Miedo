// Una tarjeta por librería con previsualización (portadas, cantidad, nota media, datos por completar).

function resumir(lib, items) {
  const notas = items.map(m => m.mia).filter(n => typeof n === 'number' && n > 0);
  const media = notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null;
  const conPoster = items.filter(m => m.poster);
  // Vitrina: las mejor puestas por ti; a igual nota, las más recientes
  const top = [...conPoster].sort((a, b) => (b.mia || 0) - (a.mia || 0) || (b.id || 0) - (a.id || 0)).slice(0, 5);
  const ultimo = [...items].sort((a, b) => (b.id || 0) - (a.id || 0))[0];
  const ign = leerIgnorados();
  const falta = faltantes(lib, items).reduce((s, x) => s + cuentaPend(x, ign), 0);
  return { n: items.length, media, top, ultimo, falta };
}

function tarjeta(lib, r) {
  const portadas = Array.from({ length: 5 }, (_, i) => r.top[i]
    ? `<div class="port"><img src="${esc(chica(r.top[i].poster))}" alt="${esc(tituloDe(r.top[i]))}" loading="lazy" onerror="this.parentNode.classList.add('vacio');this.remove()"></div>`
    : '<div class="port vacio"></div>').join('');
  const unidad = lib.unidad[r.n === 1 ? 0 : 1];
  const datos = r.n
    ? `<div><b>${r.n}</b><small>${unidad}</small></div>` +
      (r.media != null ? `<div><b>${r.media.toFixed(1).replace('.0', '')}<span style="color:var(--c)"> ★</span></b><small>mi nota media (de ${lib.max})</small></div>` : '')
    : `<div><small>Aún sin ${lib.unidad[1]}. Agrega la primera.</small></div>`;
  return `<a class="tarjeta" href="${esc(lib.href)}" style="--c:${lib.color};--asp:${lib.aspecto}">
    <div class="tit"><span class="ico" aria-hidden="true">${lib.icono}</span><h2>${esc(lib.nombre)}</h2></div>
    <p class="desc">${esc(lib.descripcion)}</p>
    <div class="tira">${portadas}</div>
    <div class="datos">${datos}</div>
    ${r.n ? `<p class="estado ${r.falta ? 'avisa' : 'ok'}">${r.falta ? `${r.falta} ${r.falta === 1 ? 'dato por completar' : 'datos por completar'}` : 'Todo completo ✓'}</p>` : ''}
    ${r.ultimo ? `<p class="ultimo">Último agregado: <em>${esc(tituloDe(r.ultimo))}</em></p>` : ''}
    <span class="ir">Abrir <span>→</span></span>
  </a>`;
}

(async () => {
  const cont = document.getElementById('tarjetas');
  const todo = await Promise.all(LIBRERIAS.map(async l => resumir(l, await leer(l))));
  cont.innerHTML = LIBRERIAS.map((l, i) => tarjeta(l, todo[i])).join('') +
    `<div class="nueva"><b>＋</b><span>Espacio para otra librería</span><span>Libros, juegos, series…<br>Agrégala en <code>hub/librerias.js</code></span></div>`;
  const total = todo.reduce((s, r) => s + r.n, 0);
  const falta = todo.reduce((s, r) => s + r.falta, 0);
  document.getElementById('resumen').textContent = `${LIBRERIAS.length} librerías · ${total} títulos en total`;
  document.getElementById('revisar').textContent = falta ? `Revisar datos (${falta})` : 'Revisar datos ✓';
})();
