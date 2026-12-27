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
    const anio = m.anio || String(m.estreno || m.inicio || '').match(/\d{4}/)?.[0];
    const linea = [anio, m.duracion && m.director && `${m.duracion} min`, m.paginas && `${m.paginas} págs.`, m.episodios && `${m.episodios} eps.`, [].concat(m.tipo ?? [])[0], m.estado].filter(Boolean).join('  ·  ');
    const img = m.poster ? `<img src="${esc(m.poster)}" alt="" referrerpolicy="no-referrer">` : '';
    visor.innerHTML = `<div class="fondo">${img}</div>
      <div class="portada">${img}</div>
      <h2>${esc(m.titulo || m.nombre)}</h2>
      <p class="autor">${esc([].concat(autor ?? []).join(', '))}</p>
      <p class="linea">${esc(linea)}</p>
      <div class="notas">
        ${m.mia != null ? `<div><span class="estrellas" style="--p:${m.mia / BIB.max * 100}%">★★★★★</span><small>Mi nota · ${+(+m.mia).toFixed(2)}</small></div>` : ''}
        ${m.comb != null ? `<div><b>${(+m.comb).toFixed(2)}</b><small>Público</small></div>` : ''}
      </div>
      <div class="chips">${[].concat(m.generos ?? []).slice(0, 4).map(g => `<span>${esc(g)}</span>`).join('')}</div>
      ${m.notas ? `<p class="resena">${esc(m.notas)}</p>` : ''}
      <div class="acciones"><button type="button" value="editar">Editar</button><button type="button" class="principal">Cerrar</button></div>`;
    visor.onclick = e => {
      const b = e.target.closest('button');
      if (b) { visor.close(); if (b.value) editar(id); }
    };
    visor.showModal();
  };
})();
