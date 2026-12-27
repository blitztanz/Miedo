// Para sumar una librería, agrega un bloque a LIBRERIAS.
// clave = BIB.clave de su config.js · archivo = su datos-*.js · max = escala de la nota personal · color = acento de su tarjeta
// revisar = datos que deben estar completos, como [campo, etiqueta, valor]; lo que no aparece (etiquetas, notas, fechas...) no cuenta como faltante.
const pos = v => (v > 0 ? v : null); // 0 episodios, 0 minutos... cuentan como vacío
const MANGA = ['Manga', 'Light Novel', 'Novel', 'One Shot', 'One-Shot'];
const EN_CURSO = ['Releasing', 'Not Yet Released'];
const CREADOR = ['Original Creator', 'Original Story', 'Story', 'Art', 'Story & Art'];

const LIBRERIAS = [
  {
    id: 'anime', nombre: 'Mi anime', href: 'paginas/anime.html', clave: 'anime', archivo: 'datos/datos-anime.js', max: 10,
    descripcion: 'Anime y manga: temporadas, series, estudios y staff.',
    unidad: ['entrada', 'entradas'], icono: '桜', color: '#e8788a', aspecto: '2/3',
    revisar: m => {
      const manga = MANGA.includes(m.formato);
      const sinTotal = EN_CURSO.includes(m.estado); // en emisión no se exige el total
      const quien = (m.staff || []).filter(s => (manga ? CREADOR : ['Director']).includes(s.rol));
      return [
        ['formato', 'Formato', m.formato], ['estado', 'Estado de emisión', m.estado], ['inicio', 'Inicio', m.inicio],
        ['generos', 'Géneros', m.generos], ['poster', 'Portada', m.poster],
        ['al', 'Nota AniList', m.al], ['mal', 'Nota MAL', m.mal], ['lista', 'Mi estado', m.lista],
        ['mia', 'Mi nota', m.lista === 'Planeado' ? 'planeado' : m.mia], // lo planeado aún no se califica
        ['quien', manga ? 'Creador' : 'Director', quien],
        ...(manga ? [['capitulos', 'Capítulos', sinTotal ? 'en emisión' : pos(m.capitulos)]]
          : [['temporada', 'Temporada', m.temporada], ['episodios', 'Episodios', sinTotal ? 'en emisión' : pos(m.episodios)], ['duracion', 'Duración', pos(m.duracion)], ['estudios', 'Estudios', m.estudios]])
      ];
    }
  },
  {
    id: 'cine', nombre: 'Mi cine', href: 'paginas/cine.html', clave: 'peliculas', archivo: 'datos/datos-cine.js', max: 5,
    descripcion: 'Películas vistas, con director, país y nota combinada.',
    unidad: ['película', 'películas'], icono: '◐', color: '#e8b04a', aspecto: '2/3',
    revisar: m => [
      ['director', 'Director', m.director], ['estreno', 'Estreno', m.estreno], ['duracion', 'Duración', pos(m.duracion)],
      ['paises', 'Países', m.paises], ['idiomas', 'Idiomas', m.idiomas], ['generos', 'Géneros', m.generos],
      ['poster', 'Portada', m.poster], ['rym', 'Nota RYM', m.rym], ['lb', 'Nota Letterboxd', m.lb], ['mia', 'Mi nota', m.mia]
    ]
  },
  {
    id: 'musica', nombre: 'Mi música', href: 'paginas/musica.html', clave: 'albumes', archivo: 'datos/datos-musica.js', max: 5,
    descripcion: 'Álbumes escuchados, géneros, descriptores y en vivo.',
    unidad: ['álbum', 'álbumes'], icono: '♪', color: '#5fb3a8', aspecto: '1',
    revisar: m => [
      ['artista', 'Artista', m.artista], ['estreno', 'Lanzamiento', m.estreno], ['tipo', 'Tipo', m.tipo],
      ['idiomas', 'Idiomas', m.idiomas], ['generos', 'Géneros', m.generos], ['poster', 'Portada', m.poster],
      ['rym', 'Nota RYM', m.rym], ['aoty', 'Nota AOTY', m.aoty], ['mia', 'Mi nota', m.mia]
    ]
  },
  {
    id: 'juegos', nombre: 'Mis juegos', href: 'paginas/juegos.html', clave: 'juegos', archivo: 'datos/datos-juegos.js', max: 5,
    descripcion: 'Videojuegos jugados, con plataforma, desarrolladora y nota combinada.',
    unidad: ['juego', 'juegos'], icono: '◆', color: '#e0845a', aspecto: '3/4',
    revisar: m => [
      ['desarrolladora', 'Desarrolladora', m.desarrolladora], ['estreno', 'Lanzamiento', m.estreno], ['estado', 'Mi estado', m.estado], ['plataformas', 'Plataformas', m.plataformas],
      ['generos', 'Géneros', m.generos], ['poster', 'Portada', m.poster],
      ['gw', 'Nota Glitchwave', m.gw], ['bl', 'Nota Backloggd', m.bl], ['mia', 'Mi nota', m.mia]
    ]
  },
  {
    id: 'libros', nombre: 'Mis libros', href: 'paginas/libros.html', clave: 'libros', archivo: 'datos/datos-libros.js', max: 5,
    descripcion: 'Libros leídos, con ritmo, moods y nota combinada de StoryGraph y Goodreads.',
    unidad: ['libro', 'libros'], icono: '§', color: '#a3c26b', aspecto: '2/3',
    revisar: m => [
      ['autor', 'Autor', m.autor], ['publicado', 'Año de publicación', m.publicado], ['estado', 'Mi estado', m.estado], ['generos', 'Géneros', m.generos],
      ['ritmo', 'Ritmo', m.ritmo], ['poster', 'Portada', m.poster], ['sg', 'Nota StoryGraph', m.sg], ['gr', 'Nota Goodreads', m.gr],
      ['mia', 'Mi nota', m.estado === 'Leído' ? m.mia : 'aún sin leer'] // solo lo leído se califica
    ]
  },
  {
    id: 'sakuga', nombre: 'Mi sakuga', href: 'paginas/sakuga.html', clave: 'sakuga', archivo: 'datos/datos-sakuga.js', max: 5,
    descripcion: 'Clips de animación sakuga: animador, obra, técnicas y tu ranking.',
    unidad: ['clip', 'clips'], icono: '作', color: '#7aa7f0', aspecto: '16/9',
    revisar: m => [
      ['artistas', 'Animador', m.artistas], ['serie', 'Obra', m.serie], ['etiquetas', 'Tags', m.etiquetas],
      ['link', 'Link del clip', m.video], ['mia', 'Mi nota', m.mia]
    ]
  }
];
