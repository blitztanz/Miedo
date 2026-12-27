(() => {
  const movil = matchMedia('(max-width:700px)');
  const q = document.querySelector('#filtros #q');
  if (q) {
    q.insertAdjacentHTML('afterend', '<button type="button" id="btnF" aria-expanded="false">Filtros</button>');
    if (!movil.matches) document.querySelector('#btnF').hidden = true;
    movil.onchange = () => document.querySelector('#btnF').hidden = !movil.matches;
    document.querySelector('#btnF').onclick = e => e.target.setAttribute('aria-expanded', q.parentElement.classList.toggle('abierto'));
  }
  if (typeof abrirEditor !== 'function') return;

  // En el celular, cada página es una cuadrícula de 3 x 10
  if (movil.matches) { BIB.porPagina = 30; dibujar(); }

  document.body.insertAdjacentHTML('beforeend', '<dialog id="visor"></dialog>');
  const visor = document.querySelector('#visor'), editar = abrirEditor;
  let tocada = false;
  document.querySelector('#grid').addEventListener('click', () => { tocada = true; setTimeout(() => tocada = false); }, true);

  // Ficha de solo lectura al tocar una portada en el celular
  window.abrirEditor = id => {
    if (!tocada || !movil.matches) return editar(id);
    const m = items.find(x => x.id === id);
    const nota = m.mia ?? m.comb;
    const datos = BIB.campos.filter(c => !['titulo', 'poster', 'mia'].includes(c.n)).map(c => {
      const v = m[c.n];
      let texto = Array.isArray(v) ? v.map(x => typeof x === 'object' ? Object.values(x).filter(Boolean).join(' ') : x) : v;
      if (Array.isArray(texto)) texto = texto.slice(0, 4).join(', ') + (texto.length > 4 ? ` +${texto.length - 4}` : '');
      if (texto === true) texto = 'Sí';
      if (texto == null || texto === false || texto === '') return '';
      const et = String(c.et || c.n).replace(/\s*\(.*?\)/g, '');
      return `<div${String(texto).length > 22 ? ' class="ancho"' : ''}><dt>${esc(et)}</dt><dd>${esc(texto)}</dd></div>`;
    }).join('');
    visor.innerHTML = `<div class="foto">${m.poster ? `<img src="${esc(m.poster)}" alt="" referrerpolicy="no-referrer">` : ''}</div>
      <h2>${esc(m.titulo || m.nombre)}</h2>
      ${nota != null ? `<p class="nota">★ ${+(+nota).toFixed(2)} <small>${m.mia != null ? 'mi nota' : 'combinada'}, de ${BIB.max}</small></p>` : ''}
      <dl${datos.split('<dt>').length > 13 ? ' class="denso"' : ''}>${datos}</dl>
      <div class="acciones"><button type="button" value="editar">Editar</button><button type="button" class="principal">Cerrar</button></div>`;
    visor.onclick = e => {
      const b = e.target.closest('button');
      if (b) { visor.close(); if (b.value) editar(id); }
    };
    visor.style.removeProperty('--f');
    visor.showModal();
    // Achica la letra hasta que todo quepa sin deslizar
    for (let f = 1; f > .6 && visor.scrollHeight > visor.clientHeight; f -= .05) visor.style.setProperty('--f', f);
  };
})();
