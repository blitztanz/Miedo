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
    const autor = [m.artista, m.director, m.autor, m.desarrolladora, m.estudios].find(v => v?.length);
    const nota = m.mia ?? m.comb;
    visor.innerHTML = `${m.poster ? `<img src="${esc(m.poster)}" alt="">` : '<p></p>'}
      <h2>${esc(m.titulo || m.nombre)}</h2>
      <p>${esc([].concat(autor ?? []).join(' / '))}</p>
      <p>${esc(m.estreno || m.anio || '')}</p>
      ${nota != null ? `<p class="nota">★ ${+(+nota).toFixed(2)}</p><p>${m.mia != null ? 'Mi nota' : 'Nota combinada'} (de ${BIB.max})</p>` : ''}
      <div class="chips">${[].concat(m.generos ?? []).map(g => `<span>${esc(g)}</span>`).join('')}</div>
      <p>${esc(m.notas)}</p>
      <div class="acciones"><button type="button" value="editar">Editar</button><button type="button" class="principal">Cerrar</button></div>`;
    visor.onclick = e => {
      if (e.target === visor && e.clientY < visor.getBoundingClientRect().top) visor.close();
      const b = e.target.closest('button');
      if (b) { visor.close(); if (b.value) editar(id); }
    };
    visor.showModal();
  };
})();
