// Cuadrícula, paginación y piezas de tarjeta comunes (foto, estrellas, marco).
let pagina = 1;

const textoMod = m => {
  if (!m?.mod) return 'sin registro (anterior al control de modificaciones)';
  const d = new Date(m.mod), dias = Math.floor((Date.now() - m.mod) / 864e5);
  const hace = dias < 1 ? 'hoy' : dias < 31 ? `hace ${dias} día${dias === 1 ? '' : 's'}` : dias < 365 ? `hace ${Math.floor(dias / 30)} mes${dias < 60 ? '' : 'es'}` : `hace ${Math.floor(dias / 365)} año${dias < 730 ? '' : 's'}`;
  return `${d.toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' })} (${hace})`;
};

// Pide la versión chica; si falla usa el link original y, si tampoco carga, se quita
const foto = m => {
  if (!m.poster) return '';
  const chica = miniatura(m.poster);
  return `<img referrerpolicy="no-referrer" src="${esc(chica)}"${chica !== m.poster ? ` data-o="${esc(m.poster)}"` : ''} alt="" loading="lazy" decoding="async" onerror="if(this.dataset.o&&!this.dataset.t){this.dataset.t=1;this.src=this.dataset.o}else this.remove()">`;
};
const estrellas = v => `<div class="stars" style="--v:${(v ?? 0) / (BIB.max / 5)}" title="Mi nota: ${v == null ? 'sin nota' : +v.toFixed(2) + ' de ' + BIB.max}">★★★★★</div>`;
const marco = (u, { atributo = `data-id="${u.id}"`, clase = '', insignia = '', info }) => `
  <article class="card${clase}" ${atributo} tabindex="0">
    <div class="poster"><span>${esc(u.titulo)}</span>${foto(u)}${insignia}
      <div class="info">${info}</div>
    </div>
  </article>`;

// Primera, última y 2 a cada lado de la actual; "…" donde se salta más de una
const numerosPagina = (p, n) => {
  const ver = new Set([1, n]);
  for (let i = p - 2; i <= p + 2; i++) if (i >= 1 && i <= n) ver.add(i);
  const sal = [];
  let prev = 0;
  for (const i of [...ver].sort((a, b) => a - b)) {
    if (i - prev === 2) sal.push(prev + 1); else if (i - prev > 2) sal.push('…');
    sal.push(i); prev = i;
  }
  return sal;
};

function dibujar() {
  const vis = aplicarFiltros();
  const paginas = Math.max(1, Math.ceil(vis.length / BIB.porPagina));
  pagina = Math.min(pagina, paginas);

  cuenta.textContent = `${vis.length} de ${BIB.total ? BIB.total() : db.length}`;
  infopag.innerHTML = numerosPagina(pagina, paginas).map(x => x === '…' ? '<span class="puntos">…</span>'
    : `<button type="button" class="pg${x === pagina ? ' on' : ''}" data-p="${x}"${x === pagina ? ' aria-current="page"' : ''} title="Ir a la página ${x}">${x}</button>`).join('');
  ant.disabled = pagina === 1;
  sig.disabled = pagina === paginas;
  pager.hidden = paginas === 1;
  limpiar.disabled = !hayFiltros();

  grid.innerHTML = vis.length
    ? vis.slice((pagina - 1) * BIB.porPagina, pagina * BIB.porPagina).map(BIB.tarjeta).join('')
    : `<p class="vacio">${BIB.textos.vacio}</p>`;
}
