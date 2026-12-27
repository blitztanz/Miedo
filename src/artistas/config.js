// Ficha de cada artista o banda (pegado desde RYM). Ficha y discografía: artistas/extras.js.

// Parte "a, b (c, d), e" solo en las comas de afuera de los paréntesis
const partirFuera = s => {
  const sal = []; let d = 0, x = '';
  for (const c of s) {
    if (c === '(') d++; else if (c === ')') d = Math.max(0, d - 1);
    if (c === ',' && !d) { sal.push(x.trim()); x = ''; } else x += c;
  }
  return [...sal, x.trim()].filter(Boolean);
};

// Región sin ciudad ("Mie, Japan"): se escribe una marca en lugar de la ciudad, "-, Mie, Japan" (o "?" o "sin ciudad").
// Cuenta como región Mie sin ciudad y la marca no se muestra.
const SIN_CIUDAD = /^\s*(-|–|—|\?|sin ciudad)\s*(,|$)/i;
const quitarMarca = lugar => String(lugar ?? '').replace(SIN_CIUDAD, '').trim();

const BIB = {
  clave: 'artistas', // no cambiar: es la clave de localStorage
  nombre: 'Mis artistas',
  archivo: 'datos/datos-artistas.js',
  exporta: 'artistas.json',
  max: 5,
  porPagina: 30,
  tema: { columnas: 6, aspecto: '1' },
  navExtra: [{ et: '← Música', href: 'paginas/musica.html' }],
  textos: {
    agregar: 'Agregar artista',
    buscar: 'Buscar artista, género, miembro o lugar',
    vacio: 'No hay artistas para mostrar. Agrega el primero con el botón de arriba.',
    borrar: '¿Borrar este artista?',
    combinada: '',
    pegar: 'Abre el artista en RateYourMusic, Ctrl+A, Ctrl+C y pega aquí: formación, lugar, otros nombres, miembros, miembro de, relacionados, géneros y seguidores se llenan solos (la foto queda para ti)'
  },
  htmlExtra: `
<dialog id="dart">
  <div class="avis">
    <aside class="alado">
      <div class="afoto" id="afoto"></div>
      <h2 id="anombre"></h2>
      <div id="ainfo"></div>
      <div class="cierra">
        <button type="button" id="aeditar">Editar</button>
        <button type="button" id="acerrar">Cerrar</button>
      </div>
    </aside>
    <section class="adisco"><h2>Discografía</h2><div id="adisco"></div><div id="aextra"></div></section>
  </div>
</dialog>`,
  campos: [
    { n: 'titulo', et: 'Nombre', ancho: true, req: true },
    { n: 'otros', et: 'Otros nombres (separados por coma). En una banda, sus álbumes se fusionan; en un solista, son sus otros proyectos', ancho: true, lista: true, ph: 'Brave Little Abacus' },
    { n: 'solista', et: 'Es solista (sus otros nombres son proyectos aparte, no se fusionan)', ancho: true, tipo: 'check' }, // el pegado lo marca solo (RYM dice "Born" en solistas y "Formed" en bandas)
    { n: 'fusion', et: 'Nombres que sí se fusionan con este artista (separados por coma): sus álbumes salen en su ficha aunque sea solista. Para un nombre anterior suyo, por ejemplo', ancho: true, lista: true, ph: '공중도덕 [Gongjoong Doduk]' },
    { n: 'poster', et: 'Link de la foto', ancho: true, tipo: 'url' },
    { n: 'inicio', et: 'Formado / nació', ph: 'November 2022' },
    { n: 'fin', et: 'Disuelto / falleció' },
    { n: 'lugar', et: 'Lugar (si no sabes la ciudad: "-, Región, País")', ancho: true },
    { n: 'actual', et: 'Actualmente (lugar donde vive)', ancho: true, ph: 'Madrid, Comunidad de Madrid, Spain' },
    { n: 'trabajo', et: 'Trabajo relevante en (lugar)', ancho: true, ph: 'New York, NY, United States' },
    { n: 'generos', et: 'Géneros (separados por coma)', ancho: true, lista: true },
    { n: 'miembros', et: 'Miembros (separados por | )', ancho: true, tipo: 'area', rows: 3, lista: { split: '|', join: ' | ' } },
    { n: 'miembroDe', et: 'Miembro de (grupos de un solista, separados por coma)', ancho: true, lista: true },
    { n: 'relacionados', et: 'Artistas relacionados (separados por coma)', ancho: true, lista: true },
    { n: 'seguidores', et: 'Seguidores en RYM', tipo: 'num', min: 0 },
    { n: 'notas', et: 'Notas', ancho: true, tipo: 'area', rows: 2 }
  ],
  filtros: [
    { k: 'generos', id: 'fgenero', et: 'Género', modo: 'multi', n: Infinity, cant: true },
    { k: 'pais', id: 'fpais', et: 'País', modo: 'unico', n: 1 },
    { k: 'region', id: 'fregion', et: 'Región', modo: 'unico', n: 1 },
    { k: 'ciudad', id: 'fciudad', et: 'Ciudad', modo: 'unico', n: 1 },
    // Dos filtros de año: Formado solo mira bandas y Nacido solo solistas
    { k: 'anioBanda', id: 'fanioBanda', et: 'Formado', modo: 'anio' },
    { k: 'anioSolista', id: 'fanioSolista', et: 'Nacido', modo: 'anio' }
  ],
  orden: [['id', 'Recién agregados'], ['rel', 'Formación o nacimiento'], ['seguidores', 'Seguidores en RYM'], ['miaArt', 'Mi nota (promedio de sus discos)'], ['combArt', 'Nota combinada (promedio de sus discos)'], ['titulo', 'Nombre (A a Z)']],
  fechaDe: m => m.inicio,
  ordenTexto: { titulo: m => m.titulo },
  // Del lugar ("Santiago, Región Metropolitana de Santiago, Chile"): país = lo último, región = lo penúltimo (si hay 3 o más partes),
  // ciudad = lo primero y año = el de la fecha de formación o nacimiento
  derivar: m => {
    const sinCiudad = SIN_CIUDAD.test(m.lugar || '');
    const partes = quitarMarca(m.lugar).split(',').map(x => x.trim()).filter(Boolean);
    const anio = +(m.inicio || '').match(/\d{4}/)?.[0] || null;
    return {
      comb: null,
      pais: partes.at(-1) ?? '',
      region: sinCiudad ? partes.at(-2) ?? '' : partes.length > 2 ? partes.at(-2) : '',
      ciudad: !sinCiudad && partes.length > 1 ? partes[0] : '',
      anio,
      anioBanda: m.solista ? null : anio,
      anioSolista: m.solista ? anio : null,
      texto: [m.titulo, ...m.otros, ...m.fusion, quitarMarca(m.lugar), ...m.generos, ...m.miembros, ...m.miembroDe, ...m.relacionados].join(' ').toLowerCase()
    };
  },
  // País -> Región -> Ciudad: Región aparece con un País elegido (si tiene regiones) y Ciudad con una Región elegida
  // (o con el País, si no tiene regiones); lo elegido más abajo que ya no vale se limpia
  alBotones: () => {
    if (!estado.pais || (estado.region && !items.some(m => m.pais === estado.pais && m.region === estado.region))) estado.region = '';
    if (!estado.pais || (estado.ciudad && !items.some(m => m.pais === estado.pais && (!estado.region || m.region === estado.region) && m.ciudad === estado.ciudad))) estado.ciudad = '';
    fregion.hidden = !estado.pais || !items.some(m => m.pais === estado.pais && m.region);
    fciudad.hidden = !estado.pais || (!fregion.hidden && !estado.region);
    if (fciudad.hidden) estado.ciudad = '';
  },
  // Pega la página de un artista de RYM (con o sin links): cada dato va tras su título (Formed, Members, Related Artists...)
  pegar: t => {
    // se ignora el aviso "A profile update has been submitted..."
    const L = t.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').split(/\r?\n/).map(x => x.trim()).filter(x => x && !/^A profile update has been submitted/i.test(x));
    const ETQ = ['Formed', 'Born', 'Currently', 'Work relevant to', 'Disbanded', 'Died', 'Also Known As', 'Member of', 'Notes', 'Members', 'Related Artists', 'Genres', 'Share'];
    const val = e => { const i = L.indexOf(e); if (i < 0) return ''; let j = i + 1; while (j < L.length && !ETQ.includes(L[j])) j++; return L.slice(i + 1, j).join(' '); };
    const primera = L.findIndex(x => ETQ.includes(x));
    // "November 2022, Santiago, Chile": hasta el año es la fecha; lo que sigue, el lugar
    const [fecha, lugar] = (v => { const m = v.match(/^(.*?\b\d{4})\b,?\s*(.*)$/); return m ? [m[1], m[2]] : ['', v]; })(val('Formed') || val('Born'));
    const fin = (val('Disbanded') || val('Died')).match(/^(.*?\b\d{4})\b/)?.[1] ?? '';
    return {
      titulo: primera > 0 ? L[primera - 1] : '',
      inicio: fecha, fin, lugar,
      actual: val('Currently'),
      trabajo: val('Work relevant to'),
      otros: partirFuera(val('Also Known As')).join(', '),
      solista: !!val('Born'),
      generos: partirFuera(val('Genres')).join(', '),
      miembros: partirFuera(val('Members')).join(' | '),
      miembroDe: partirFuera(val('Member of')).join(', '),
      relacionados: partirFuera(val('Related Artists')).join(', '),
      seguidores: (t.match(/([\d.,]+)\s+followers?/i)?.[1] ?? '').replace(/[.,]/g, '')
    };
  },
  tarjeta: m => {
    const n = discoDe(m).length;
    return marco(m, { info: `
        <h3 title="${esc(m.titulo)}">${esc(m.titulo)}</h3>
        <p>${esc(m.generos.slice(0, 3).join(', '))}</p>
        <p>${esc([m.inicio, m.pais].filter(Boolean).join(' · '))}</p>
        ${n ? `<p>${n} en tu biblioteca</p>` : ''}
        ${m.miaArt != null || m.combArt != null ? `<p>${[m.miaArt != null && `tú ${+m.miaArt.toFixed(2)}`, m.combArt != null && `comb. ${+m.combArt.toFixed(2)}`].filter(Boolean).join(' · ')}</p>` : ''}` });
  },
  clicTarjeta: card => { abrirArtista(+card.dataset.id); return true; },
  graficos: {
    cosas: 'artistas', alcance: () => items,
    dims: () => ({ Género: m => L(m.generos), País: m => L(m.pais), Región: m => L(m.region), Ciudad: m => L(m.ciudad), Miembro: m => L(m.miembros), Relacionado: m => L(m.relacionados) })
  }
};
