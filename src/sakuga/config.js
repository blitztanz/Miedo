// Clips de sakuga: se llenan pegando la página del clip en Sakugabooru.
// La miniatura es una tira de 3 cuadros dibujada por sakuga/extras.js.

// "artist unknown" no es un animador: cuenta como vacío
const SIN_ARTISTA = /^(artist unknown|unknown artist|unknown( animator)?)$/i;
const mayus = s => s.replace(/(^|[\s:(\-\/])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());

const BIB = {
  clave: 'sakuga', // no cambiar: es la clave de localStorage
  nombre: 'Mi sakuga',
  archivo: 'datos/datos-sakuga.js',
  exporta: 'sakuga.json',
  max: 5,
  porPagina: 24,
  tema: { columnas: 3, aspecto: '16/9' },
  textos: {
    agregar: 'Agregar clip',
    buscar: 'Buscar clip, animador, obra o técnica',
    vacio: 'No hay clips para mostrar. Agrega el primero con el botón de arriba.',
    borrar: '¿Borrar este clip?',
    combinada: '',
    pegar: 'Abre el clip en Sakugabooru, Ctrl+A, Ctrl+C y pega aquí: animador, obra, season, técnicas, score y video se llenan solos (tu nota queda para ti)'
  },
  datalists: { obras: [], animes: [] }, // las llena extras.js con tu biblioteca de anime

  htmlEncabezado: `<a class="btn" href="paginas/anime.html">← Anime</a>`,
  htmlExtra: `
<dialog id="dclip">
  <div class="vis">
    <aside class="lado">
      <h2 id="ctitulo"></h2>
      <div class="crank"><span>Mi nota</span><div id="crank">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-n="${n}" aria-label="${n} estrellas">★</button>`).join('')}</div><b id="cnota"></b></div>
      <div id="ctags"></div>
    </aside>
    <div class="der">
      <div class="centro" id="cpantalla"></div>
      <div class="pie">
        <div class="datos"><div id="ccol"></div><div id="cstats"></div><p id="cnotas"></p></div>
        <div class="cierra">
          <a id="cweb" class="btn" target="_blank" rel="noopener">Sakugabooru ↗</a>
          <button type="button" id="ceditar">Editar</button>
          <button type="button" id="ccerrar">Cerrar</button>
        </div>
      </div>
    </div>
  </div>
</dialog>`,
  campos: [
    { n: 'titulo', et: 'Título (obra — animador, al pegar se sugiere uno)', ancho: true, req: true },
    { n: 'serie', et: 'Obra (la serie completa: así el filtro las junta)', sugerencias: 'obras' },
    { n: 'temporada', et: 'Season, arco o película (elige de tu biblioteca de anime)', sugerencias: 'animes' },
    { n: 'artistas', et: 'Animadores (separados por coma)', lista: true },
    { n: 'tecnicas', et: 'Técnica de animación (ej. umakoshi eye)', ancho: true, lista: true },
    { n: 'etiquetas', et: 'Tags (separados por coma)', ancho: true, lista: true },
    { n: 'pools', et: 'Colecciones de Sakugabooru (pools)', ancho: true, lista: true },
    { n: 'fuente', et: 'Fuente', ph: 'BD, TV, WEB...' },
    { n: 'detalle', et: 'Episodio, opening u otro detalle', ph: 'Ep. 23 (T2 ep. 10), Opening 11...' },
    { n: 'posteado', et: 'Posteado', ph: 'over 1 year ago · ken' },
    { n: 'score', et: 'Score en Sakugabooru', tipo: 'num', min: 0 },
    { n: 'favs', et: 'Favoritos en Sakugabooru', tipo: 'num', min: 0 },
    { n: 'tam', et: 'Tamaño', ph: '854x480' },
    { n: 'fps', et: 'Cuadros por segundo', tipo: 'num', step: 'any' },
    { n: 'url', et: 'Link de la página del clip', ancho: true, tipo: 'url' },
    { n: 'video', et: 'Link del video (mp4/webm; se llena al pegar)', ancho: true, tipo: 'url' },
    { n: 'mia', et: 'Mi nota (0 a 5)', tipo: 'num', min: 0, max: 5, step: '0.5' },
    { n: 'notas', et: 'Notas', ancho: true, tipo: 'area', rows: 2 }
  ],
  filtros: [
    { k: 'artistas', id: 'fartista', et: 'Animador', modo: 'unico', n: Infinity },
    { k: 'serie', id: 'fserie', et: 'Obra', modo: 'unico', n: 1 },
    { k: 'temporada', id: 'ftemporada', et: 'Season', modo: 'unico', n: 1 },
    { k: 'tecnicas', id: 'ftecnica', et: 'Técnica', modo: 'multi', n: Infinity, cant: true },
    { k: 'etiquetas', id: 'fetiqueta', et: 'Tag', modo: 'multi', n: Infinity, cant: true },
    { k: 'pools', id: 'fpool', et: 'Colección', modo: 'multi', n: Infinity },
    { k: 'fuente', id: 'ffuente', et: 'Fuente', modo: 'unico', n: 1 }
  ],
  // El ranking es "Mi nota"; el empate lo deshace el score de Sakugabooru
  orden: [['mia', 'Mi ranking'], ['score', 'Score en Sakugabooru'], ['favs', 'Favoritos en Sakugabooru'], ['id', 'Recién agregados'],
    ['titulo', 'Título (A a Z)'], ['artista', 'Animador (A a Z)']],
  ordenTexto: { titulo: m => m.titulo, artista: m => m.artistas.join(' / ') },
  // El score de Sakugabooru no está en la escala 0 a 5: solo desempata, no es nota pública
  derivar: m => ({ comb: null, texto: [m.titulo, m.serie, m.temporada, ...m.artistas, ...m.tecnicas, ...m.etiquetas, ...m.pools].join(' ').toLowerCase() }),
  // Pega la página de un clip de Sakugabooru. Con links reconoce al animador por su link;
  // en texto plano, la primera etiqueta es el animador.
  pegar: t => {
    const T = t.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
    const L = t.split(/\r?\n/), ini = L.findIndex(x => x.trim() === 'Tags'), fin = L.findIndex((x, j) => j > ini && x.trim() === 'Statistics');
    const conLinks = /\]\(https?:\/\/[^)]*sakugabooru/.test(t);
    const tags = [];
    for (const x of ini < 0 ? [] : L.slice(ini + 1, fin < 0 ? L.length : fin)) {
      const a = x.match(/^\s*\*?\s*\[\?\]\(([^)]*)\)\s*\[([^\]]+)\]\([^)]*\)\s*\d+\s*$/), b = !conLinks && x.match(/^\s*\*?\s*\??\s*(.+?)\s+\d+\s*$/);
      if (a) tags.push({ n: a[2].trim(), art: /\/artist\/show/.test(a[1]) });
      else if (b) tags.push({ n: b[1].trim(), art: false });
    }
    // Cada categoría (animador, obra, técnica...) reinicia el orden A-Z: así se separan en "tandas"
    const ab = x => x.replace(/[^\p{L}\p{N}]/gu, '');
    let artistas = tags.filter(x => x.art).map(x => x.n);
    const tandas = [];
    for (const x of tags.filter(x => !x.art && x.n !== 'animated')) {
      const u = tandas.at(-1);
      u && ab(x.n).localeCompare(ab(u.at(-1))) >= 0 ? u.push(x.n) : tandas.push([x.n]);
    }
    if (!conLinks && tandas.length > 1) artistas = tandas.shift();
    const generales = tandas.pop() ?? [], previas = tandas.flat(); // la última tanda son los tags generales; las anteriores, obras y técnicas

    const un = r => (T.match(r) || [])[1]?.trim() ?? '';
    const id = un(/\bId:\s*(\d+)/), linea = t.match(/Favorited by:\s*(.+)/)?.[1] ?? '';

    // Source "#023 (S2 #10) (BD)": la fuente es solo el medio; el resto va a "detalle".
    // NCOP/NCED = opening/ending sin créditos; "S2" = temporada de la obra.
    let src = un(/\bSource:\s*(.+)/), fuente = '';
    const med = [...src.matchAll(/\(([^()]+)\)/g)].map(m => m[1].trim()).filter(g => !/^(S\d+\b|#)/i.test(g)).at(-1);
    if (med) { fuente = med; src = src.replace(`(${med})`, ''); }
    else if (/^(BD|TV|WEB|DVD|LD|VHS|OVA|ONA|CD|PV|CM)$/i.test(src.trim())) { fuente = src.trim(); src = ''; }
    const temp = +(src.match(/\bS(\d+)\b/i) || [])[1] || 1, hayTemp = /\bS\d+\b/i.test(src);
    const detalle = src.replace(/NC?OP\s*0*(\d+)(?:v(\d+))?/gi, (_, n, v) => `Opening ${n}${v ? ' (v' + v + ')' : ''}`).replace(/NC?ED\s*0*(\d+)(?:v(\d+))?/gi, (_, n, v) => `Ending ${n}${v ? ' (v' + v + ')' : ''}`)
      .replace(/\bS(\d+)\s*#0*(\d+)/gi, 'T$1 ep. $2').replace(/#0*(\d+)/g, 'Ep. $1').replace(/\s+/g, ' ').trim();

    // Obra: la de tu biblioteca de anime (con su season); si no, la que tiene ":" o la primera.
    // Sus "hermanas" (dragon ball series...) se descartan; lo demás de la tanda es la técnica.
    const orden = [...previas].sort((p, q) => q.includes(':') - p.includes(':') || q.length - p.length);
    const enBib = orden.map(n => ({ n, hit: BIB.buscarObra?.(n, temp, hayTemp) })).find(x => x.hit);
    const base = enBib?.n ?? previas.find(x => x.includes(':')) ?? previas[0] ?? '', raiz = base.split(' ')[0];
    // Obra = serie completa (el filtro junta todo); Season = la entrada concreta (temporada, arco, película)
    const serie = enBib?.hit.serie ?? mayus(base), season = enBib?.hit.temporada ?? '';
    const tecnicas = previas.filter(x => x.split(' ')[0] !== raiz);
    artistas = artistas.map(mayus).filter(a => !SIN_ARTISTA.test(a));
    const video = (t.match(/https?:\/\/[^\s)\]]+\.(?:mp4|webm)/) || [''])[0];
    const mas = +(linea.match(/(\d+)\s+more/) || [])[1] || 0;
    const usuarios = conLinks ? (linea.match(/user\/show\//g) || []).length : linea.replace(/\(\d+\s+more\)/, '').split(',').filter(s => s.trim()).length;
    const fps = parseFloat(un(/Framerate:\s*([\d.]+)/));
    const titulo = [season || serie, artistas[0]].filter(Boolean).join(' — ') || (id ? 'Clip #' + id : '');
    return {
      titulo, serie, temporada: season, artistas: artistas.join(', '), tecnicas: tecnicas.join(', '), etiquetas: generales.join(', '),
      pools: [...T.matchAll(/in the (.+?) pool/g)].map(m => m[1].trim()).join(', '),
      fuente, detalle, posteado: (T.match(/Posted:\s*(.+?)\s+by\s+(\S+)/) || []).slice(1).join(' · '),
      score: un(/\bScore:\s*(\d+)/), favs: linea ? String(usuarios + mas) : '', tam: un(/\bSize:\s*(\d+x\d+)/), fps: isNaN(fps) ? '' : String(+fps.toFixed(2)),
      url: id ? 'https://www.sakugabooru.com/post/show/' + id : '',
      // el video solo se toca si el paste trae el link: al editar, uno existente no se borra
      ...(video ? { video } : {})
    };
  },
  tarjeta: m => `
  <article class="card sk" data-id="${m.id}" tabindex="0">
    <div class="tira" data-src="${esc(m.video || '')}">
      <canvas width="320" height="180"></canvas><canvas width="320" height="180"></canvas><canvas width="320" height="180"></canvas>
      <span class="play" aria-hidden="true">▶</span>${m.video ? '' : '<span class="sinlink">sin link</span>'}
    </div>
    <h3 title="${esc(m.titulo)}">${esc(m.titulo)}</h3>
    <p>${esc([m.artistas.join(' / '), m.score != null && 'score ' + m.score].filter(Boolean).join(' · '))}</p>
    ${estrellas(m.mia)}
  </article>`,
  clicTarjeta: card => { abrirClip(+card.dataset.id); return true; },
  graficos: {
    cosas: 'clips', alcance: () => items,
    dims: () => ({ Animador: m => L(m.artistas), Obra: m => L(m.serie), Season: m => L(m.temporada), Técnica: m => L(m.tecnicas), Tag: m => L(m.etiquetas), Colección: m => L(m.pools), Fuente: m => L(m.fuente) })
  }
};
