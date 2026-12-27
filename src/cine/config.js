// Países en inglés (los del navegador más apodos de RYM), para reconocerlos entre los descriptores
const PAISES = (() => {
  const s = new Set(['USA', 'UK', 'Russia', 'South Korea', 'North Korea', 'Hong Kong', 'Taiwan', 'Czech Republic', 'Czechoslovakia', 'Soviet Union', 'East Germany', 'West Germany', 'Yugoslavia', 'Macedonia', 'Palestine', 'Iran', 'Vietnam', 'Syria', 'Laos', 'Bolivia', 'Venezuela', 'Tanzania', 'Moldova']);
  try { const dn = new Intl.DisplayNames('en', { type: 'region' }); for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) { const c = String.fromCharCode(a, b), n = dn.of(c); if (n && n !== c) s.add(n); } } catch (e) {}
  return s;
})();

const BIB = {
  clave: 'peliculas', // no cambiar: es la clave de localStorage
  nombre: 'Mi cine',
  archivo: 'datos/datos-cine.js',
  exporta: 'peliculas.json',
  max: 5,
  porPagina: 32,
  tema: { columnas: 8, aspecto: '2/3' },
  textos: {
    agregar: 'Agregar película',
    buscar: 'Buscar título, director o reparto',
    vacio: 'No hay películas para mostrar. Agrega la primera con el botón de arriba.',
    borrar: '¿Borrar esta película?',
    combinada: 'promedio de RYM y Letterboxd',
    pegar: 'Abre la película en RateYourMusic, Ctrl+A, Ctrl+C y pega aquí: título, director, estreno, duración, nota y votos, ranking, idioma, país, géneros, reparto, guion, fotografía, música, montaje, animación, estudios y productoras se llenan solos'
  },
  miniatura: url => url.replace(/(image\.tmdb\.org\/t\/p\/)(original|w1280|w780|w500)/, '$1w342'),
  // Formulario: n = nombre, et = etiqueta, ancho = fila completa, lista = varios valores (coma por defecto),
  // tipo = num | fecha | url | area | check | select | casillas
  campos: [
    { n: 'titulo', et: 'Título (idioma original)', ancho: true, req: true },
    { n: 'alterno', et: 'Título en inglés (solo para buscar)', ancho: true },
    { n: 'director', et: 'Director', lista: { split: '/', join: ' / ' } },
    { n: 'estreno', et: 'Fecha de estreno', ph: '7 September 2001' },
    { n: 'duracion', et: 'Duración (minutos)', tipo: 'num' },
    { n: 'visto', et: 'Fecha en que la viste', tipo: 'fecha' },
    { n: 'paises', et: 'Países (separados por coma)', lista: true },
    { n: 'idiomas', et: 'Idiomas', lista: true },
    { n: 'generos', et: 'Géneros', ancho: true, lista: true },
    { n: 'subgeneros', et: 'Subgéneros', ancho: true, lista: true },
    { n: 'reparto', et: 'Reparto principal (separado por coma)', ancho: true, lista: true },
    { n: 'guion', et: 'Guion', lista: true },
    { n: 'fotografia', et: 'Fotografía', lista: true },
    { n: 'musica', et: 'Música (compositor)', lista: true },
    { n: 'montaje', et: 'Montaje', lista: true },
    { n: 'animacion', et: 'Animación y arte (dirección de animación, dirección de arte, diseño de personajes)', ancho: true, lista: true },
    { n: 'estudios', et: 'Estudios', ancho: true, lista: true },
    { n: 'productoras', et: 'Productoras', ancho: true, lista: true },
    { n: 'rymVotos', et: 'Votos en RYM', tipo: 'num', min: 0 },
    { n: 'ranking', et: 'Ranking RYM (general)', tipo: 'num', min: 1 },
    { n: 'poster', et: 'Link de la portada', ancho: true, tipo: 'url' },
    { n: 'rym', et: 'Nota RYM (0 a 5)', tipo: 'num', min: 0, max: 5, step: 'any' },
    { n: 'lb', et: 'Nota Letterboxd (0 a 5)', tipo: 'num', min: 0, max: 5, step: 'any' },
    { n: 'mia', et: 'Mi nota (0 a 5)', tipo: 'num', min: 0, max: 5, step: '0.5' },
    { n: 'notas', et: 'Notas', ancho: true, tipo: 'area', rows: 2 }
  ],
  // Filtros: k = campo, id = id del botón, modo = unico | multi | anio | bool, mas = dentro de "Más filtros"
  filtros: [
    { k: 'paises', id: 'fpais', et: 'País', modo: 'unico', n: 1 },
    { k: 'idiomas', id: 'fidioma', et: 'Idioma', modo: 'unico', n: 1 },
    { k: 'generos', id: 'fgenero', et: 'Género', modo: 'multi', n: Infinity, cant: true },
    { k: 'subgeneros', id: 'fsub', et: 'Subgénero', modo: 'multi', n: Infinity, cant: true },
    { k: 'director', id: 'fdirector', et: 'Director', modo: 'unico', n: Infinity },
    { k: 'anio', id: 'fanio', et: 'Año', modo: 'anio' },
    { k: 'reparto', id: 'freparto', et: 'Reparto', modo: 'unico', n: Infinity, cant: true, mas: true },
    { k: 'guion', id: 'fguion', et: 'Guion', modo: 'unico', n: Infinity, cant: true, mas: true },
    { k: 'fotografia', id: 'ffoto', et: 'Fotografía', modo: 'unico', n: Infinity, cant: true, mas: true },
    { k: 'musica', id: 'fmusica', et: 'Música', modo: 'unico', n: Infinity, cant: true, mas: true },
    { k: 'montaje', id: 'fmontaje', et: 'Montaje', modo: 'unico', n: Infinity, cant: true, mas: true },
    { k: 'animacion', id: 'fanimacion', et: 'Animación y arte', modo: 'unico', n: Infinity, cant: true, mas: true },
    { k: 'estudios', id: 'festudio', et: 'Estudio', modo: 'unico', n: Infinity, cant: true, mas: true }
  ],
  orden: [['id', 'Recién agregadas'], ['mia', 'Mi nota'], ['comb', 'Nota combinada'], ['rym', 'Nota RYM'], ['lb', 'Nota Letterboxd'],
    ['rel', 'Released'], ['titulo', 'Título (A a Z)'], ['director', 'Director (A a Z)']],
  ordenTexto: { titulo: m => m.alterno || m.titulo, director: m => m.director.join(' / ') },
  derivar: m => {
    const r = [m.rym, m.lb].filter(x => x != null);
    return { comb: r.length ? r.reduce((a, b) => a + b) / r.length : null, texto: [m.titulo, m.alterno ?? '', ...m.director, ...(m.reparto ?? []), ...(m.guion ?? []), ...(m.fotografia ?? []), ...(m.musica ?? []), ...(m.montaje ?? []), ...(m.animacion ?? [])].join(' ').toLowerCase() };
  },
  alGuardar: o => { o.anio = +(o.estreno.match(/\d{4}/) || [])[0] || null; },
  pegar: t => {
    const reglas = [['director', /^[ \t]*Directed by[ \t]+(.+)/m], ['estreno', /^[ \t]*Release date[ \t]+(.+)/m], ['duracion', /^[ \t]*Runtime[ \t]+(\d+)/m],
      ['rym', /^[ \t]*RYM Rating[ \t]+([\d.]+)/m], ['rymVotos', /^[ \t]*RYM Rating[ \t]+[\d.]+\s*\/\s*[\d.]+\s+from\s+([\d,]+)/m],
      ['ranking', /^[ \t]*Ranked[ \t]+.*?#([\d,]+)\s+overall/m],
      ['idiomas', /^[ \t]*Languages?[ \t]+(.+)/m], ['generos', /^[ \t]*Genres?[ \t]+(.+)/m],
      ['subgeneros', /^[ \t]*Genres?[ \t]+.+\n+([^\t\r\n]+)[ \t]*(?=\r?\n|$)/m], ['subgeneros', /^[ \t]*Subgenres[ \t]+(.+)/m],
      ['paises', /^[ \t]*Countr(?:y|ies)[ \t]+(.+)/m]];
    const lineas = t.split(/\r?\n/).map(x => x.trim());
    // Título: la línea anterior a [Film1234]; si no hay, la primera con texto
    const iCod = lineas.findIndex(x => /^\[Film\d+\]$/.test(x));
    const linea = (iCod > 0 ? lineas[iCod - 1] : lineas.find(x => x && !/^Search\.*$/i.test(x))) || '';
    const par = linea.match(/^(.*[^\u0000-\u024F])\s+([\u0000-\u024F].*)$/);
    const dato = { titulo: par ? par[1] : linea, alterno: par ? par[2] : '', subgeneros: '', paises: '', reparto: '', guion: '', fotografia: '', musica: '', montaje: '', animacion: '', estudios: '', productoras: '', rymVotos: '', ranking: '' }; // vacía lo que el bloque no trae, para no arrastrar lo anterior
    for (const [k, r] of reglas) { const m = t.match(r); if (m) dato[k] = k === 'rymVotos' || k === 'ranking' ? m[1].replace(/,/g, '') : m[1].trim(); }

    // Secciones de dos líneas por persona (nombre y papel): Cast y Crew
    const seccion = (ini, fines) => {
      const i = lineas.indexOf(ini);
      if (i < 0) return [];
      const l = []; for (let j = i + 1; j < lineas.length && !fines.includes(lineas[j]); j++) if (lineas[j]) l.push(lineas[j]);
      return Array.from({ length: Math.floor(l.length / 2) }, (_, k) => ({ nombre: l[2 * k], papel: l[2 * k + 1] }));
    };
    dato.reparto = seccion('Cast', ['Compact cast', 'Crew', 'Details']).slice(0, 10).map(p => p.nombre).join(', ');
    const equipo = seccion('Crew', ['Compact crew', 'Details']);
    const con = r => [...new Set(equipo.filter(p => r.test(p.papel)).map(p => p.nombre))].join(', ');
    Object.assign(dato, { guion: con(/Screenwriter/), fotografia: con(/Cinematograph/), musica: con(/Composer/), montaje: con(/Editor/), animacion: con(/Animation Director|Art Director|Character Design/) });

    const empresas = k => [...new Set((t.match(new RegExp('^[ \\t]*' + k + '[ \\t]+(.+)', 'm'))?.[1] ?? '').split(/\t|,\s*/).map(x => x.trim()).filter(Boolean))].join(', ');
    dato.estudios = empresas('Studios');
    dato.productoras = empresas('Production Companies');

    // Sin "Country": el país está entre los descriptores ("Japan, Color, Dolby Stereo")
    if (!dato.paises) {
      const desc = (t.match(/^[ \t]*Descriptors[ \t]+(.+)/m)?.[1] ?? '').split(',').map(x => x.trim());
      dato.paises = desc.filter(x => PAISES.has(x)).join(', ');
    }
    return dato;
  },
  tarjeta: m => marco(m, { info: `
        <h3 title="${esc(m.titulo)}">${esc(m.titulo)}</h3>
        <p>${esc(m.director.join(' / '))}</p>
        <p>${esc(m.estreno || m.anio || '')}</p>
        <div class="notas" title="Combinada: ${m.comb === null ? 'sin nota' : m.comb.toFixed(2)}"><span>RYM ${m.rym ?? '–'}</span><span>Letterboxd ${m.lb ?? '–'}</span></div>
        ${estrellas(m.mia)}` }),
  graficos: {
    cosas: 'películas', alcance: () => items,
    dims: () => ({ Género: m => L(m.generos), Subgénero: m => L(m.subgeneros), Director: m => L(m.director), País: m => L(m.paises), Idioma: m => L(m.idiomas), Reparto: m => L(m.reparto), Guion: m => L(m.guion), Fotografía: m => L(m.fotografia), Música: m => L(m.musica), Animación: m => L(m.animacion), Estudio: m => L(m.estudios), Productora: m => L(m.productoras) })
  }
};
