// Anime y manga. Series, estaciones y cuadro de la serie: anime/extras.js.
const BIB = {
  clave: 'anime', // no cambiar: es la clave de localStorage
  nombre: 'Mi anime',
  archivo: 'datos/datos-anime.js',
  exporta: 'anime.json',
  max: 10,
  porPagina: 32,
  tema: { columnas: 8, aspecto: '2/3' },
  textos: {
    agregar: 'Agregar',
    buscar: 'Buscar título, sinónimo, estudio o staff',
    vacio: 'No hay nada para mostrar. Agrega la primera entrada con el botón de arriba.',
    borrar: '¿Borrar esta entrada?',
    combinada: 'promedio de AniList (÷ 10) y MyAnimeList',
    pegar: 'Abre la página del anime o manga en AniList, Ctrl+A, Ctrl+C y pega aquí: los campos se llenan solos (portada y nota personal quedan para ti)'
  },
  miniatura: url => url.replace(/(anilistcdn\/media\/\w+\/cover\/)extraLarge\//, '$1large/'),
  htmlEncabezado: `
  <div class="seg" id="vistas">
    <button type="button" data-v="temporadas">Temporadas</button>
    <button type="button" data-v="series">Series</button>
  </div>
  <a class="btn" href="paginas/sakuga.html" title="Mis clips de sakuga">Sakuga</a>`,
  htmlFiltros: `
  <div class="seg" id="medios">
    <button type="button" data-m="Anime">Anime</button>
    <button type="button" data-m="Manga">Manga</button>
  </div>`,
  htmlExtra: `
<dialog id="dserie">
  <h2 id="stitulo"></h2>
  <p id="sinfo"></p>
  <ul id="slista"></ul>
  <div id="srel"></div>
  <div class="cierra"><button id="scerrar">Cerrar</button></div>
</dialog>`,
  datalists: { formatos: ['TV', 'TV Short', 'Movie', 'Special', 'OVA', 'ONA', 'Music', 'Manga', 'Light Novel', 'One Shot'] },
  campos: [
    { n: 'titulo', et: 'Título (romaji)', ancho: true, req: true },
    { n: 'ingles', et: 'Título en inglés' },
    { n: 'nativo', et: 'Título nativo' },
    { n: 'sinonimos', et: 'Sinónimos (separados por coma, sirven para buscar)', ancho: true, lista: true },
    { n: 'serie', et: 'Nombre de la serie (opcional: si lo dejas vacío usa el título de la 1ª temporada)', ancho: true },
    { n: 'formato', et: 'Formato', sugerencias: 'formatos', ph: 'TV, Movie, OVA, Manga...' },
    { n: 'estado', et: 'Estado de emisión', ph: 'Finished' },
    { n: 'inicio', et: 'Inicio', ph: 'Apr 3, 2016' },
    { n: 'fin', et: 'Fin', ph: 'Jun 26, 2016' },
    { n: 'temporada', et: 'Temporada', ph: 'Spring 2016' },
    { n: 'fuente', et: 'Fuente', ph: 'Manga' },
    { n: 'episodios', et: 'Episodios', tipo: 'num', min: 0 },
    { n: 'duracion', et: 'Duración por episodio (min)', tipo: 'num', min: 0 },
    { n: 'capitulos', et: 'Capítulos', tipo: 'num', min: 0 },
    { n: 'volumenes', et: 'Volúmenes', tipo: 'num', min: 0 },
    { n: 'estudios', et: 'Estudios', ancho: true, lista: true },
    { n: 'generos', et: 'Géneros', ancho: true, lista: true },
    { n: 'tags', et: 'Etiquetas (las de 60% o más al pegar)', ancho: true, lista: true },
    { n: 'poster', et: 'Link de la portada', ancho: true, tipo: 'url' },
    { n: 'al', et: 'Nota AniList (0 a 100)', tipo: 'num', min: 0, max: 100, step: 'any' },
    { n: 'mal', et: 'Nota MyAnimeList (0 a 10)', tipo: 'num', min: 0, max: 10, step: 'any' },
    { n: 'mia', et: 'Mi nota (0 a 10)', tipo: 'num', min: 0, max: 10, step: '0.5' },
    { n: 'lista', et: 'Mi estado', tipo: 'select', opciones: ['Completado', 'En curso', 'Planeado', 'Pausado', 'Abandonado', 'Repitiendo'] },
    // tablas: una fila por línea, columnas separadas por " | "
    { n: 'staff', et: 'Staff importante (una por línea: rol | nombre)', ancho: true, tipo: 'area', rows: 3, ph: 'Director | Kenji Nagasaki', filas: ['rol', 'nombre'] },
    { n: 'relaciones', et: 'Relaciones (una por línea: tipo | título | formato)', ancho: true, tipo: 'area', rows: 4, ph: 'Sequel | Boku no Hero Academia 2 | TV', filas: ['tipo', 'titulo', 'formato'] },
    { n: 'notas', et: 'Notas', ancho: true, tipo: 'area', rows: 2 }
  ],
  normalizar: m => { m.ignorar ||= []; }, // secuelas/precuelas descartadas

  // Anime/Manga no es un filtro de panel: son los botones de anime/extras.js
  filtros: [
    { k: 'formato', id: 'fformato', et: 'Formato', modo: 'unico', n: 1 },
    { k: 'lista', id: 'flista', et: 'Mi estado', modo: 'unico', n: 1 },
    { k: 'generos', id: 'fgenero', et: 'Género', modo: 'multi', n: Infinity, cant: true },
    { k: 'tags', id: 'ftags', et: 'Etiquetas', modo: 'multi', n: Infinity, cant: true },
    { k: 'estudios', id: 'festudio', et: 'Estudio', modo: 'unico', n: Infinity },
    { k: 'quien', id: 'fquien', et: 'Director', modo: 'unico', n: Infinity }, // director en anime, creador en manga
    { k: 'anio', id: 'fanio', et: 'Año', modo: 'anio' }
  ],
  orden: [['id', 'Recién agregados'], ['mia', 'Mi nota'], ['comb', 'Nota combinada'], ['al', 'Nota AniList'], ['mal', 'Nota MyAnimeList'],
    ['rel', 'Released'], ['titulo', 'Título (A a Z)']],
  fechaDe: m => m.inicio,
  ordenTexto: { titulo: m => m.titulo },
  alGuardar: o => { o.anio = +((o.inicio + ' ' + o.temporada).match(/\d{4}/) || [])[0] || null; },
  derivar: m => {
    const medio = medioDe(m.formato), roles = medio === 'Manga' ? CREADOR : ['Director'];
    return { medio, comb: prom([{ v: m.al == null ? null : m.al / 10 }, { v: m.mal }], 'v'),
      estacion: EST.find(e => m.temporada?.startsWith(e)), personas: m.staff.map(s => s.nombre),
      quien: m.staff.filter(s => roles.includes(s.rol)).map(s => s.nombre),
      texto: [m.titulo, m.ingles, m.nativo, ...m.sinonimos, ...m.estudios, ...m.staff.map(s => s.nombre)].join(' ').toLowerCase() };
  },
  // Pega la página de AniList (Ctrl+A) y reparte los campos.
  // Portada, nota personal, notas y serie no vienen en la página: no se tocan.
  pegar: t => {
    const ETQ = ['Format', 'Episodes', 'Episode Duration', 'Duration', 'Chapters', 'Volumes', 'Status', 'Start Date', 'End Date', 'Release Date', 'Season', 'Weighted Score', 'Mean Score',
      'Popularity', 'Favorites', 'Studios', 'Producers', 'Source', 'Hashtag', 'Genres', 'Romaji', 'English', 'Native', 'Synonyms', 'Tags',
      'Write Review', 'Edit', 'External & Streaming links', 'Relations', 'Characters', 'Staff', 'Status Distribution', 'Reviews'];
    const TIPOS = ['Source', 'Adaptation', 'Prequel', 'Sequel', 'Parent', 'Side Story', 'Character', 'Summary', 'Alternative', 'Spin Off', 'Other', 'Compilation', 'Contains'];
    const ROLES = ['Director', 'Original Creator', 'Original Story', 'Story & Art', 'Story', 'Art', 'Original Character Design', 'Series Composition'];
    const LISTA = { Completed: 'Completado', Watching: 'En curso', Reading: 'En curso', Current: 'En curso', 'Plan to watch': 'Planeado', 'Plan to read': 'Planeado', Planning: 'Planeado',
      Rewatching: 'Repitiendo', Rereading: 'Repitiendo', Repeating: 'Repitiendo', Paused: 'Pausado', Dropped: 'Abandonado' };

    const L = t.split(/\r?\n/).map(s => s.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim()).filter(Boolean);
    if (!L.length) return {};
    const dato = {};
    if (L[0] === 'Add to List') L.shift();
    if (Object.hasOwn(LISTA, L[0])) dato.lista = LISTA[L.shift()];
    const r0 = L.indexOf('Relations');
    const h = L.slice(0, r0 >= 0 ? r0 : L.length);
    const val = e => { const i = h.indexOf(e), v = h[i + 1]; return i < 0 || ETQ.includes(v) ? '' : v ?? ''; };
    const bloque = e => { const i = h.indexOf(e), f = h.findIndex((x, j) => j > i && ETQ.includes(x)); return i < 0 ? [] : h.slice(i + 1, f < 0 ? h.length : f); };
    const num = e => (val(e).match(/\d+/) || [''])[0];
    // Duración en minutos: las películas la dan en horas
    const minutos = () => {
      const v = val('Episode Duration') || val('Duration'), h = +(v.match(/(\d+)\s*h/i) || [])[1] || 0, m = +(v.match(/(\d+)\s*m/i) || [])[1] || 0;
      return h || m ? String(h * 60 + m) : (v.match(/\d+/) || [''])[0];
    };
    const tags = bloque('Tags');
    // Un solo día (película, OVA): "Release Date" en vez de Start/End Date
    const fecha1 = val('Start Date') || val('Release Date');

    // Relaciones: tipo (a veces repetido), título, "Formato · Estado"
    const rel = [];
    for (let j = r0 + 1; r0 >= 0 && j < L.length - 3 && !['Characters', 'Staff', 'Status Distribution'].includes(L[j]);) {
      if (TIPOS.includes(L[j])) { const i = L[j + 1] === L[j] ? j + 1 : j; rel.push([L[j], L[i + 1], L[i + 2].split(' · ')[0]].join(' | ')); j = i + 3; } else j++;
    }

    // Staff: nombre y rol en líneas seguidas, entre el "Staff" de la sección y "Status Distribution"
    // (el otro "Staff" es una pestaña del menú)
    const s1 = L.indexOf('Status Distribution'), s0 = s1 < 0 ? -1 : L.lastIndexOf('Staff', s1), staff = [];
    for (let j = s0 + 1; s0 >= 0 && j < (s1 < 0 ? L.length : s1) - 1; j += 2) if (ROLES.includes(L[j + 1])) staff.push([L[j + 1], L[j]]);
    staff.sort((a, b) => ROLES.indexOf(a[0]) - ROLES.indexOf(b[0]));

    return { ...dato,
      titulo: val('Romaji') || L[0], ingles: val('English'), nativo: val('Native'), sinonimos: bloque('Synonyms').join(', '),
      formato: val('Format'), episodios: num('Episodes'), duracion: minutos(), capitulos: num('Chapters'), volumenes: num('Volumes'),
      estado: val('Status'), inicio: fecha1, fin: val('End Date') || (val('Release Date') ? fecha1 : ''), temporada: val('Season'), fuente: val('Source'),
      estudios: bloque('Studios').join(', '), generos: bloque('Genres').join(', '),
      tags: tags.filter((x, j) => /^(\d+)%$/.exec(tags[j + 1])?.[1] >= 60).join(', '),
      al: num('Mean Score') || num('Weighted Score'), relaciones: rel.join('\n'), staff: staff.map(s => s.join(' | ')).join('\n') };
  },
  graficos: {
    segmento: { valores: ['Anime', 'Manga'], actual: () => estado.medio, elegir: m => elegirMedio(m) },
    get cosas() { return estado.medio === 'Manga' ? 'mangas' : 'animes'; },
    alcance: () => items.filter(m => m.medio === estado.medio),
    dims: () => ({
      Género: m => L(m.generos), Etiqueta: m => L(m.tags),
      ...(estado.medio === 'Manga' ? {} : { Estudio: m => L(m.estudios), Estación: m => L(m.estacion) }),
      [estado.medio === 'Manga' ? 'Creador' : 'Director']: m => L(m.quien), Formato: m => L(m.formato), 'Mi estado': m => L(m.lista)
    })
  }
};
