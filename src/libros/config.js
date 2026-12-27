const BIB = {
  clave: 'libros', // no cambiar: es la clave de localStorage
  nombre: 'Mis libros',
  archivo: 'datos/datos-libros.js',
  exporta: 'libros.json',
  max: 5,
  porPagina: 32,
  tema: { columnas: 8, aspecto: '2/3' },
  textos: {
    agregar: 'Agregar libro',
    buscar: 'Buscar título o autor',
    vacio: 'No hay libros para mostrar. Agrega el primero con el botón de arriba.',
    borrar: '¿Borrar este libro?',
    combinada: 'promedio de StoryGraph y Goodreads',
    pegar: 'Pega aquí la página del libro en StoryGraph (Ctrl+A, Ctrl+C) y se llenan solos título, autor, páginas, año, géneros, moods, ritmo, nota y las 5 preguntas de la comunidad'
  },
  campos: [
    { n: 'titulo', et: 'Título', ancho: true, req: true },
    { n: 'autor', et: 'Autor(es)', ancho: true, lista: true },
    { n: 'paginas', et: 'Páginas', tipo: 'num', min: 0, step: '1' },
    { n: 'publicado', et: 'Año de primera publicación', tipo: 'num', step: '1' },
    { n: 'estado', et: 'Mi estado', tipo: 'select', opciones: ['Leído', 'Leyendo', 'Por leer', 'Pausado', 'Abandonado'] },
    { n: 'generos', et: 'Géneros', ancho: true, lista: true },
    { n: 'moods', et: 'Moods (los de 30% o más)', ancho: true, lista: true },
    { n: 'ritmo', et: 'Ritmo (Pace)', tipo: 'select', opciones: ['Fast', 'Medium', 'Slow'] },
    { n: 'enfoque', et: 'Trama o personajes', tipo: 'select', opciones: ['Plot', 'A mix', 'Character'] },
    { n: 'desarrollo', et: 'Desarrollo de personajes fuerte', tipo: 'select', opciones: ['Yes', 'Complicated', 'No'] },
    { n: 'queribles', et: 'Personajes queribles', tipo: 'select', opciones: ['Yes', 'Complicated', 'No'] },
    { n: 'diversidad', et: 'Reparto diverso', tipo: 'select', opciones: ['Yes', 'Complicated', 'No'] },
    { n: 'defectos', et: 'Defectos de personajes como foco', tipo: 'select', opciones: ['Yes', 'Complicated', 'No'] },
    { n: 'poster', et: 'Link de la portada', ancho: true, tipo: 'url' },
    { n: 'sg', et: 'Nota StoryGraph (0 a 5)', tipo: 'num', min: 0, max: 5, step: 'any' },
    { n: 'gr', et: 'Nota Goodreads (0 a 5)', tipo: 'num', min: 0, max: 5, step: 'any' },
    { n: 'mia', et: 'Mi nota (0 a 5)', tipo: 'num', min: 0, max: 5, step: '0.5' },
    { n: 'notas', et: 'Notas', ancho: true, tipo: 'area', rows: 2 }
  ],
  filtros: [
    { k: 'estado', id: 'festado', et: 'Mi estado', modo: 'unico', n: 1 },
    { k: 'autor', id: 'fautor', et: 'Autor', modo: 'unico', n: Infinity },
    { k: 'generos', id: 'fgenero', et: 'Género', modo: 'multi', n: Infinity, cant: true },
    { k: 'moods', id: 'fmood', et: 'Mood', modo: 'multi', mas: true, n: Infinity, cant: true },
    { k: 'ritmo', id: 'fritmo', et: 'Ritmo', modo: 'unico', mas: true, n: 1 },
    { k: 'enfoque', id: 'fenfoque', et: 'Trama/Personajes', modo: 'unico', mas: true, n: 1 },
    { k: 'desarrollo', id: 'fdesarrollo', et: 'Desarrollo', modo: 'unico', mas: true, n: 1 },
    { k: 'queribles', id: 'fqueribles', et: 'Queribles', modo: 'unico', mas: true, n: 1 },
    { k: 'diversidad', id: 'fdiversidad', et: 'Diverso', modo: 'unico', mas: true, n: 1 },
    { k: 'defectos', id: 'fdefectos', et: 'Defectos', modo: 'unico', mas: true, n: 1 },
    { k: 'anio', id: 'fanio', et: 'Año', modo: 'anio' }
  ],
  orden: [['id', 'Recién agregados'], ['mia', 'Mi nota'], ['comb', 'Nota combinada'], ['sg', 'Nota StoryGraph'], ['gr', 'Nota Goodreads'],
    ['anio', 'Año'], ['paginas', 'Páginas'], ['titulo', 'Título (A a Z)'], ['autor', 'Autor (A a Z)']],
  ordenTexto: { titulo: m => m.titulo, autor: m => m.autor.join(', ') },
  derivar: m => {
    const r = [m.sg, m.gr].filter(x => x != null);
    return {
      comb: r.length ? r.reduce((a, b) => a + b) / r.length : null,
      texto: [m.titulo, ...m.autor, ...m.generos, ...m.moods].join(' ').toLowerCase()
    };
  },
  alGuardar: o => { o.anio = o.publicado || null; },
  pegar: t => {
    const MOODS = ['adventurous', 'challenging', 'dark', 'emotional', 'funny', 'hopeful', 'informative', 'inspiring', 'lighthearted', 'mysterious', 'reflective', 'relaxing', 'sad', 'tense'];
    const COMPUESTOS = ['science fiction', 'young adult', 'new adult', 'middle grade', 'graphic novels', 'graphic novel', 'true crime', 'self help', 'short stories']; // géneros de dos palabras
    const PREGUNTAS = [['Pace', 'ritmo'], ['Plot or character driven?', 'enfoque'], ['Strong character development?', 'desarrollo'], ['Loveable characters?', 'queribles'], ['Diverse cast of characters?', 'diversidad'], ['Flaws of characters a main focus?', 'defectos']];
    const ESTADOS = { 'to read': 'Por leer', 'currently reading': 'Leyendo', 'read': 'Leído', 'did not finish': 'Abandonado', 'paused': 'Pausado' };
    const mayus = x => x.charAt(0).toUpperCase() + x.slice(1);

    const crudas = t.replace(/\r/g, '').split('\n').map(x => x.trim());
    const lineas = crudas.map(l => l.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim());
    // La línea del autor trae también a quienes participaron ("A with B (Translator)"): solo se guardan los autores
    const ROL = /\(.*?\)|\b(translators?|contributors?|editors?|illustrators?|narrators?|introduction|foreword|afterword|adapter|compiler|photographer|cover design)\b/i;
    const soloAutores = (cruda, plana) => {
      const antes = cruda.split(/\s+with\s+|(?<=[a-z\]\)])with(?=\s*[\[A-Z])/)[0];
      const conLinks = [...antes.matchAll(/\[([^\]]*)\]\([^)]*\)\s*(\([^)]*\))?/g)].filter(m => !m[2]).map(m => m[1].trim()).filter(Boolean);
      if (conLinks.length) return conLinks;
      const limpia = antes.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
      const nombres = limpia.split(/,|\n|\s+&\s+|\s+and\s+/).map(x => x.trim()).filter(x => x && !ROL.test(x));
      return nombres.length ? nombres : [plana];
    };
    const dato = { titulo: '', autor: '', paginas: '', publicado: '', generos: '', moods: '', ritmo: '', enfoque: '', desarrollo: '', queribles: '', diversidad: '', defectos: '', sg: '' }; // vacía lo que la página no trae

    // Título, autor y datos: "297 pages • paperback • first pub 1931" va justo después del autor, que va después del título
    const vivas = lineas.map((l, i) => i).filter(i => lineas[i]);
    const iInfo = lineas.findIndex(l => /^\d[\d,]*\s+pages?\b/i.test(l) || /\bfirst pub \d{4}/i.test(l));
    if (iInfo >= 0) {
      const p = vivas.indexOf(iInfo), jTags = vivas[p + 1];
      const iAncla = vivas.reduce((r, j, n) => n < p && /^(report missing|add contents|book information)/i.test(lineas[j]) ? n : r, -1);
      const pTitulo = iAncla >= 0 && iAncla + 1 < p ? iAncla + 1 : p - 2; // el título va justo después de "Report missing/incorrect information"
      const jTitulo = vivas[pTitulo], bloque = vivas.slice(pTitulo + 1, p);
      if (jTitulo !== undefined) dato.titulo = lineas[jTitulo];
      if (bloque.length) dato.autor = soloAutores(bloque.map(j => crudas[j]).join('\n'), bloque.map(j => lineas[j]).join(' ')).join(', ');
      for (const parte of lineas[iInfo].split('•').map(x => x.trim())) {
        let m;
        if ((m = parte.match(/^(\d[\d,]*)\s+pages?$/i))) dato.paginas = m[1].replace(/,/g, '');
        else if ((m = parte.match(/^first pub (\d{4})$/i))) dato.publicado = m[1];
      }
      // La línea de tags mezcla géneros, moods y ritmo: aquí solo van los géneros
      if (jTags !== undefined) {
        let tags = lineas[jTags].toLowerCase();
        for (const c of COMPUESTOS) tags = tags.replaceAll(c, c.replace(' ', '_'));
        dato.generos = tags.split(/\s+/).filter(x => x && !MOODS.includes(x) && !/-paced$/.test(x)).map(x => mayus(x.replace('_', ' '))).join(', ');
      }
    }

    const plano = lineas.join('\n');
    const sg = plano.match(/Community reviews\s*\n\s*([\d.]+)/i);
    if (sg) dato.sg = sg[1];

    const norm = l => l.replace(/[\u00a0\u200b]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
    const nl = lineas.map(norm);
    const hallar = (enc, desde = 0) => nl.findIndex((l, j) => j >= desde && (l === enc || l === enc + ':'));
    const ENCABEZADOS = ['moods', 'pace', ...PREGUNTAS.map(([e]) => e.toLowerCase()), 'content warnings', 'to read', 'add to up next', 'people you follow'];
    const finDe = i => { const f = nl.findIndex((l, j) => j > i && ENCABEZADOS.includes(l)); return f < 0 ? nl.length : f; };

    const iMoods = hallar('moods');
    if (iMoods >= 0) {
      const bloque = nl.slice(iMoods + 1, finDe(iMoods)).join(' ');
      const moods = [...bloque.matchAll(/([a-z][a-z-]*(?: [a-z-]+)?)\s*:?\s*(\d+)\s*%/g)].filter(m => +m[2] >= 30).map(m => mayus(m[1].trim()));
      dato.moods = [...new Set(moods)].join(', ');
    }

    // Preguntas de la comunidad: se guarda la respuesta más votada ("75% of readers chose slow" -> Slow); N/A queda vacío
    PREGUNTAS.forEach(([encabezado, campo]) => {
      const i = hallar(encabezado.toLowerCase());
      if (i < 0) return;
      const respuestas = nl.slice(i + 1, finDe(i)).map(l => l.match(/^(\d+)\s*%\s*(?:\d+\s*%\s*)?of readers chose\s+(.+)$/)).filter(Boolean);
      if (!respuestas.length) return;
      const top = respuestas.reduce((a, b) => (+b[1] > +a[1] ? b : a));
      dato[campo] = /^n\/a$/i.test(top[2].trim()) ? '' : mayus(top[2].trim());
    });

    const iFav = lineas.findIndex(l => /^Add to favorites/i.test(l));
    if (iFav >= 0) { const e = lineas.slice(Math.max(0, iFav - 4), iFav).map(l => ESTADOS[l.toLowerCase()]).find(Boolean); if (e) dato.estado = e; }
    return dato;
  },
  tarjeta: m => marco(m, { info: `
        <h3 title="${esc(m.titulo)}">${esc(m.titulo)}</h3>
        <p>${esc(m.autor.join(', '))}</p>
        <p>${esc([m.anio, m.paginas && m.paginas + ' págs.'].filter(Boolean).join(' • '))}</p>
        <div class="notas" title="Combinada: ${m.comb === null ? 'sin nota' : m.comb.toFixed(2)}"><span>StoryGraph ${m.sg ?? '–'}</span><span>Goodreads ${m.gr ?? '–'}</span></div>
        ${estrellas(m.mia)}` }),
  graficos: {
    cosas: 'libros', alcance: () => items,
    dims: () => ({
      'Mi estado': m => L(m.estado), Género: m => L(m.generos), Mood: m => L(m.moods), Autor: m => L(m.autor), Ritmo: m => L(m.ritmo), 'Trama o personajes': m => L(m.enfoque),
      Desarrollo: m => L(m.desarrollo), Queribles: m => L(m.queribles), 'Reparto diverso': m => L(m.diversidad), Defectos: m => L(m.defectos)
    })
  }
};
