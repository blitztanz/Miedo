// Álbumes (pegado desde RYM). La nota AOTY y las notas masivas están en alIniciar.
const SEP_ARTISTA = /\s\/\s/; // "A / B" separa artistas; "AC/DC" queda entero

// Desde RYM, "A & B" son dos artistas; estos nombres sí llevan "&" y quedan enteros
const NOMBRES_CON_Y = ['Simon & Garfunkel', 'Hall & Oates', 'Earth, Wind & Fire', 'Crosby, Stills, Nash & Young', 'Mumford & Sons', 'Brooks & Dunn'];
const separarArtistas = txt => {
  let t = txt.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
  NOMBRES_CON_Y.forEach((n, i) => { t = t.split(n).join('\u0000' + i + '\u0000'); });
  t = t.split(/\s&\s/).join(' / ');
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => NOMBRES_CON_Y[i]);
};

// Los "otros nombres" de una banda en Mis artistas se fusionan (los de un solista no), solo para el filtro Artista, la búsqueda y los gráficos;
// cada álbum conserva el nombre con que lo guardaste.
const nombreNorm = x => String(x ?? '').toLowerCase().replace(/[øØ]/g, 'o').replace(/[æÆ]/g, 'ae').replace(/[łŁ]/g, 'l').replace(/[đĐ]/g, 'd').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
const principalDe = {}; // otro nombre normalizado -> nombre principal
const unirNombres = nombres => [...new Set(nombres.map(a => principalDe[nombreNorm(a)] ?? a))];

async function cargarNombres() {
  const artistas = await leerLibreria('datos/datos-artistas.js', 'artistas');
  for (const k in principalDe) delete principalDe[k];
  for (const a of artistas) {
    if (a.solista) continue;
    const otros = Array.isArray(a.otros) ? a.otros : String(a.otros || '').split(',');
    for (const n of otros.map(x => x.trim()).filter(Boolean)) principalDe[nombreNorm(n)] = a.titulo;
  }
  return Object.keys(principalDe).length > 0;
}

const BIB = {
  clave: 'albumes', // no cambiar: es la clave de localStorage
  nombre: 'Mi música',
  archivo: 'datos/datos-musica.js',
  exporta: 'albumes.json',
  max: 5,
  porPagina: 36,
  htmlExtra: `<dialog id="rymmasivo"><h3>Actualizar notas</h3>
    <p class="apagado">Pega aquí la página de un artista en RYM (cambia la Nota RYM y Mi nota), un gráfico de RYM (cambia la Nota RYM), o en Album of the Year la página de un artista o un ranking "Best Albums by User Score" (cambia la Nota AOTY). Se buscan sus discos por título, año y tipo.</p>
    <textarea id="rymtexto" rows="6" placeholder="Pega la página del artista"></textarea>
    <div id="rymresumen"></div>
    <div class="acciones"><button id="rymaplicar" disabled>Aplicar</button><button id="rymcerrar" type="button">Cerrar</button></div></dialog>`,
  alIniciar: () => {
    document.addEventListener('keydown', ev => {
      if (ev.key.toLowerCase() !== 's' || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
      if (ev.target.closest?.('input,textarea,select,[contenteditable]') || document.querySelector('dialog[open]')) return;
      location.href = 'paginas/artistas.html?sinficha=1';
    });
    const boton = Object.assign(document.createElement('button'), { textContent: 'Actualizar notas' });
    exportar.before(boton);
    boton.onclick = () => rymmasivo.showModal();
    rymcerrar.onclick = () => rymmasivo.close();
    let cambios = [], campo = 'rym';
    // Títulos "オレンジ Orange": se prueba el título entero y cada mitad (japonesa y latina)
    const mitades = t => { const m = t.replace(/\s*\[[^\]]*\]/g, '').match(/^([^\x00-\x7f](?:.*?[^\x00-\x7f])?(?:\s*\([^)]*\))?)\s+([\x00-\x7f].*)$/); return m ? [m[1], m[2]] : []; };
    // También sin el paréntesis final o el subtítulo tras ":"; siempre se exige el mismo año y artista.
    const recortes = t => { const sin = t.replace(/\s*\[[^\]]*\]/g, ''); return [sin.replace(/\s*\([^()]*\)\s*$/, ''), sin.split(/:\s/)[0]].filter(x => x && x !== sin && nombreNorm(x).length >= 2); };
    const variantes = t => [t, t.replace(/\s*\[[^\]]*\]/g, ''), (t.match(/\[([^\]]*)\]/) || [])[1], ...mitades(t), ...recortes(t)].filter(Boolean).map(nombreNorm);
    rymtexto.addEventListener('input', () => {
      const l = rymtexto.value.split('\n').map(x => x.trim());
      const esRym = l.some(x => /^\[Artist\d+\]$/.test(x)), esAoty = !esRym && l.some(x => /^user score \(/.test(x));
      // Gráfico de RYM (Top albums of...): "Artista - Título, Cover art", título, fecha, artista, géneros. La nota va en "🌐 Público: ★ 3.81 (8,383)"; la de "stars" es tuya y no se toma
      const esChart = !esRym && !esAoty && l.some(x => /, Cover art$/.test(x)) && l.some(x => /^stars/.test(x));
      // Ranking de AOTY: "1. Artista - Título", la misma línea repetida, fecha, géneros y nota de usuarios
      const esChartAoty = !esRym && !esAoty && !esChart && l.some(x => /^Best .* by User Score$/i.test(x));
      const tipoChart = { albums: 'Album', eps: 'EP', singles: 'Single' }[(l.slice(0, 15).join('\n').match(/Top (albums|EPs|singles)\b/i) || [])[1]?.toLowerCase()];
      campo = esRym || esChart ? 'rym' : 'aoty';
      const artista = nombreNorm(l[l.findIndex(x => /^\[Artist\d+\]$/.test(x)) + 1] ?? '');
      const lineasAnio = l.filter(x => /^\d{4}\s*•/.test(x)); // perfil de usuario de AOTY: encabezado "Albums Reviews Lists" o todos los años con tipo (2015 • LP)
      const esUsuario = esAoty && (l.some(x => /^Albums\s*Reviews\s*Lists/i.test(x)) || (lineasAnio.length >= 3 && lineasAnio.every(x => /^\d{4}\s*•\s*(LP|EP|Single|Live|Mixtape|Compilation|Remix|Soundtrack|DJ Mix|Demo)\s*$/i.test(x))));
      const entradas = [], filas = [], faltan = [];
      let seccion = '';
      l.forEach((x, i) => {
        if (esRym) {
          const sec = x.match(/^(.+?)\s+Showing\s/);
          if (sec) seccion = sec[1];
          if (!x.startsWith('Cover art: ')) return;
          // Estadísticas pegadas: "+23.53.463,35918" = 2 ediciones, mi nota 3.5, promedio 3.46, 3,359 votos, 18 reseñas
          // (si marcaste el disco, trae "/Wishlist", "/CD"... tras tu nota)
          const st = l[i - 1]?.match(/^(?:\+(\d+?))?(?:Rate|([0-5]\.[05]))(?:\/[A-Za-z ]+)*(\d\.\d\d)/);
          const y = l[i + 2]?.match(/^(\d{4})(?:\s*•\s*(.*))?$/);
          if (!st || !y || !seccion) return;
          const partes = (y[2] ?? '').split('•').map(p => p.trim());
          const aparece = seccion === 'Appears On';
          entradas.push({ titulo: l[i + 1], anio: +y[1], aparece, ignorar: /video|bootleg|additional/i.test(seccion), nuevo: +st[3], mia: st[2] != null ? +st[2] : null,
            tipo: aparece ? partes[0] : seccion === 'Live Album' ? 'Album' : seccion, vivo: seccion === 'Live Album',
            creditos: aparece ? (partes[1] ?? '').split(/\s*(?:&|\/|,)\s*/).map(nombreNorm) : [artista] });
        } else if (esChart) {
          if (!/, Cover art$/.test(x)) return;
          let k = i + 1;
          while (k < i + 30 && k < l.length && !/, Cover art$/.test(l[k]) && !/^🌐/.test(l[k])) k++;
          const nota = l[k]?.match(/★\s*(\d(?:\.\d+)?)/);
          const fecha = l[i + 2]?.match(/(\d{4})$/);
          if (!/^🌐/.test(l[k] ?? '') || !nota || !fecha) return;
          const alt = x.replace(/, Cover art$/, ''), corte = alt.indexOf(' - ');
          const quienes = [l[i + 3], corte > 0 ? alt.slice(0, corte) : ''].join(' / ').split(/\s*(?:&|\/|,)\s*/).map(nombreNorm).filter(Boolean);
          const titulos = [l[i + 1], corte > 0 ? alt.slice(corte + 3) : alt];
          entradas.push({ titulo: titulos[0], etiqueta: alt, titulosExtra: titulos.slice(1), anio: +fecha[1], nuevo: +nota[1], tipo: tipoChart, creditos: quienes });
        } else if (esChartAoty) {
          const n = x.match(/^\d+\.\s+(.+)$/);
          if (!n || l[i + 1] !== n[1]) return;
          const fecha = l[i + 2]?.match(/^[A-Za-z]+ \d{1,2}, (\d{4})$/);
          let k = i + 3;
          while (k < i + 9 && !(/^\d{1,3}$/.test(l[k]) && /^\(/.test(l[k + 1] ?? ''))) k++;
          if (!fecha || k >= i + 9) return;
          const corte = n[1].indexOf(' - ');
          if (corte < 1) return;
          entradas.push({ titulo: n[1].slice(corte + 3), etiqueta: n[1], anio: +fecha[1], nuevo: +l[k], creditos: n[1].slice(0, corte).split(/\s*(?:&|\/|,)\s*/).map(nombreNorm).filter(Boolean) });
        } else if (esAoty) {
          // Lista de un usuario: sin secciones (un disco llamado "Singles" no cuenta como sección)
          if (!esUsuario && ['Albums', 'EPs', 'Live Albums', 'Singles', 'Appears On'].includes(x)) seccion = x;
          const y = x.match(/^(\d{4})(?:\s*•\s*(.*))?$/);
          if (!y || i < 2) return;
          // Artista: el tipo viene de la sección. Usuario: va en la línea del año ("2015 • LP")
          const sufijo = (y[2] ?? '').trim().toLowerCase();
          if (!seccion && !sufijo) return;
          let k = i + 1;
          while (k < i + 8 && !/^user score \(/.test(l[k]) && !/^\d{4}(\s*•.*)?$/.test(l[k])) k++;
          if (!/^user score \(/.test(l[k]) || !/^\d+(\.\d+)?$/.test(l[k - 1])) return;
          const quien = l[i - 2].includes(' - ') ? l[i - 2].split(' - ')[0] : l[i - 2];
          const porUsuario = esUsuario || !seccion;
          const tipoUsuario = { lp: 'Album', ep: 'EP', single: 'Single', live: 'Album' }[sufijo];
          entradas.push({ titulo: l[i - 1], anio: +y[1], aparece: seccion === 'Appears On', nuevo: +l[k - 1],
            vivo: !porUsuario && seccion === 'Live Albums',
            creditos: [...new Set([nombreNorm(quien), ...quien.split(/\s*(?:&|\/)\s*/).map(nombreNorm)])].filter(Boolean),
            blando: porUsuario, tipo: porUsuario ? tipoUsuario : { Albums: 'Album', EPs: 'EP', 'Live Albums': 'Album', Singles: 'Single' }[seccion] });
        }
      });
      entradas.forEach(e => {
        const titulos = [e.titulo, ...(e.titulosExtra || [])].flatMap(variantes);
        const buscar = conTipo => db.find(m => m.anio === e.anio && variantes(m.titulo).some(v => titulos.includes(v))
          && (!conTipo || !e.tipo || m.tipo.some(t => t.toLowerCase() === e.tipo.toLowerCase())) && (!e.vivo || m.vivo)
          && m.artista.some(a => [nombreNorm(a), ...variantes(a)].some(v => e.creditos.some(c => c && (v.includes(c) || c.includes(v))))));
        // AOTY puede decir LP y tu biblioteca Mixtape: se busca con tipo y, si no, solo por título, año y artista
        const m = buscar(true) || (e.blando ? buscar(false) : undefined);
        if (m) filas.push({ m, nuevo: e.nuevo, mia: e.mia });
        else if (!e.ignorar) faltan.push(`${e.etiqueta ?? e.titulo} (${e.anio})`);
      });
      cambios = filas.map(r => {
        const d = [];
        if (r.m[campo] !== r.nuevo) d.push({ k: campo, et: campo === 'rym' ? 'RYM' : 'AOTY', antes: r.m[campo], despues: r.nuevo });
        if (campo === 'rym' && r.mia != null && r.m.mia !== r.mia) d.push({ k: 'mia', et: 'Mi nota', antes: r.m.mia, despues: r.mia });
        return { m: r.m, d };
      }).filter(r => r.d.length);
      rymaplicar.disabled = !cambios.length;
      rymresumen.innerHTML = !rymtexto.value.trim() ? '' : !entradas.length ? '<p>No reconozco la página: pega la de un artista en RYM o en Album of the Year, la lista de álbumes de un usuario de AOTY, un gráfico de RYM (Top albums of 2026...) o un ranking de AOTY "by User Score".</p>'
        : `<p>${filas.length} de ${entradas.length} discos de la página están en tu biblioteca · <b>${cambios.length} cambian</b></p>`
        + (cambios.length ? `<ul>${cambios.map(r => `<li>${esc(r.m.titulo)}: ${r.d.map(x => `${x.et} ${x.antes ?? '–'} → ${x.despues}`).join(' · ')}</li>`).join('')}</ul>` : '<p class="apagado">No cambia ninguna nota: las de tu biblioteca ya coinciden con la página.</p>')
        + (faltan.length ? `<p><b>${faltan.length} ${faltan.length === 1 ? 'no está' : 'no están'} en tu biblioteca:</b></p><ul>${faltan.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : '');
    });
    rymaplicar.onclick = () => {
      const ahora = Date.now();
      cambios.forEach(r => { r.d.forEach(x => { r.m[x.k] = x.despues; }); r.m.mod = ahora; });
      datosCambiaron();
      rymtexto.value = '';
      rymtexto.dispatchEvent(new Event('input'));
      rymmasivo.close();
    };
    document.addEventListener('click', ev => { if (ev.target.closest('a.alink')) ev.stopImmediatePropagation(); }, true);
    (window.requestIdleCallback || setTimeout)(() => cargarNombres().then(hay => { if (!hay) return; recalcular(); construirFiltros(); dibujar(); if (enGraficos()) dibujarGraficos(); }));
  },
  navExtra: [{ et: 'Artistas', href: 'paginas/artistas.html' }],
  tema: { columnas: 6, aspecto: '1' },
  textos: {
    agregar: 'Agregar álbum',
    buscar: 'Buscar álbum o artista',
    vacio: 'No hay álbumes para mostrar. Agrega el primero con el botón de arriba.',
    borrar: '¿Borrar este álbum?',
    combinada: 'promedio de RYM y AOTY (AOTY ÷ 20)',
    pegar: 'Pega aquí el bloque de RYM (título, Artist, Type, Released, RYM Rating, Genres, Scenes, Descriptors, Language) y los campos se llenan solos'
  },
  // Versiones chicas: RYM 300 px; Imgur "l" (640 px, jpg; "m" = 320 px); Last.fm 300x300. Si falla, la tarjeta usa el link original.
  miniatura: url => url.replace(/(e\.snmc\.io\/i\/)\d+\//, '$1300/')
    .replace(/(i\.imgur\.com\/)([A-Za-z0-9]{7})\.(?:png|jpe?g|webp)(?=$|\?)/i, '$1$2l.jpg')
    .replace(/(\/i\/u\/)(?:770x0|ar0)\//, '$1300x300/'),
  campos: [
    { n: 'titulo', et: 'Título', ancho: true, req: true },
    { n: 'artista', et: 'Artista (varios separados por " / ")', lista: { split: SEP_ARTISTA, join: ' / ' } },
    { n: 'estreno', et: 'Fecha de lanzamiento', ph: '15 July 2026' },
    { n: 'tipo', et: 'Tipo', ph: 'Album, EP, Single...', lista: true },
    { n: 'escuchado', et: 'Fecha en que lo escuchaste', tipo: 'fecha' },
    { n: 'vivo', et: 'Álbum en vivo', ancho: true, tipo: 'check' },
    { n: 'idiomas', et: 'Idiomas (el primero es el principal)', lista: true },
    { n: 'escenas', et: 'Escenas', lista: true },
    { n: 'generos', et: 'Géneros', ancho: true, lista: true },
    { n: 'subgeneros', et: 'Subgéneros', ancho: true, lista: true },
    { n: 'descriptores', et: 'Descriptores', ancho: true, tipo: 'area', rows: 2, lista: true },
    { n: 'poster', et: 'Link de la portada', ancho: true, tipo: 'url' },
    { n: 'rym', et: 'Nota RYM (0 a 5)', tipo: 'num', min: 0, max: 5, step: 'any' },
    { n: 'aoty', et: 'Nota AOTY (0 a 100)', tipo: 'num', min: 0, max: 100, step: 'any' },
    { n: 'mia', et: 'Mi nota (0 a 5)', tipo: 'num', min: 0, max: 5, step: '0.5' },
    { n: 'notas', et: 'Notas', ancho: true, tipo: 'area', rows: 2 }
  ],
  filtros: [
    { k: 'artistaUnido', id: 'fartista', et: 'Artista', modo: 'unico', n: Infinity },
    { k: 'tipo', id: 'ftipo', et: 'Tipo', modo: 'unico', n: Infinity },
    { k: 'idiomas', id: 'fidioma', et: 'Idioma', modo: 'unico', n: 1 },
    { k: 'generos', id: 'fgenero', et: 'Género', modo: 'multi', n: Infinity, cant: true },
    { k: 'subgeneros', id: 'fsub', et: 'Subgénero', modo: 'multi', n: Infinity, cant: true },
    { k: 'escenas', id: 'fescena', et: 'Escena', modo: 'unico', n: Infinity },
    { k: 'descriptores', id: 'fdesc', et: 'Descriptores', modo: 'multi', n: Infinity, cant: true },
    { k: 'anio', id: 'fanio', et: 'Año', modo: 'anio' },
    { k: 'vivo', id: 'fvivo', et: 'En vivo', modo: 'bool' }
  ],
  orden: [['id', 'Recién agregados'], ['mia', 'Mi nota'], ['comb', 'Nota combinada'], ['rym', 'Nota RYM'], ['aoty', 'Nota AOTY'],
    ['rel', 'Released'], ['titulo', 'Título (A a Z)'], ['artista', 'Artista (A a Z)']],
  ordenTexto: { titulo: m => m.titulo, artista: m => m.artista.join(' / ') },
  // RYM va de 0 a 5 y AOTY de 0 a 100: AOTY se divide por 20
  derivar: m => {
    const r = [m.rym, m.aoty == null ? null : m.aoty / 20].filter(x => x != null);
    const unidos = unirNombres(m.artista);
    return { comb: r.length ? r.reduce((a, b) => a + b) / r.length : null, artistaUnido: unidos, texto: [m.titulo, ...m.artista, ...unidos].join(' ').toLowerCase() };
  },
  normalizar: m => {
    m.artista = [...new Set(m.artista.flatMap(a => separarArtistas(a).split(SEP_ARTISTA)).map(a => a.trim()).filter(Boolean))];
  },
  alGuardar: o => { o.anio = +(o.estreno.match(/\d{4}/) || [])[0] || null; },
  pegar: t => {
    const reglas = [['artista', /^Artists?[ \t]+(.+)/m], ['tipo', /^Type[ \t]+(.+)/m], ['estreno', /^Released[ \t]+(.+)/m],
      ['rym', /^RYM Rating[ \t]+([\d.]+)/m], ['generos', /^Genres?[ \t]+(.+)/m],
      ['subgeneros', /^Genres?[ \t]+.+\n+([^\t\r\n]+)[ \t]*(?=\r?\n|$)/m], // segunda línea de géneros (subgéneros), sin etiqueta
      ['escenas', /^Scenes?[ \t]+(.+)/m], ['descriptores', /^Descriptors[ \t]+(.+)/m], ['idiomas', /^Languages?[ \t]+(.+)/m]];
    // RYM solo avisa "en vivo" en la línea Ranked; lo opcional se vacía para no arrastrar el bloque anterior
    const dato = { titulo: t.trim().split('\n')[0].trim(), vivo: /^Ranked\b.*\bfor live\b/mi.test(t), subgeneros: '', escenas: '', descriptores: '' };
    for (const [k, r] of reglas) { const m = t.match(r); if (m) dato[k] = m[1].trim(); }
    if (dato.artista) dato.artista = separarArtistas(dato.artista);
    return dato;
  },
  tarjeta: m => marco(m, { insignia: m.vivo ? '<span class="vivo">LIVE</span>' : '', info: `
        <h3 title="${esc(m.titulo)}">${esc(m.titulo)}</h3>
        <p>${m.artista.map(a => `<a class="alink" href="paginas/artistas.html?ver=${encodeURIComponent(a)}" title="Ver la ficha del artista">${esc(a)}</a>`).join(' / ')}</p>
        <p>${esc([m.tipo.join(', '), m.idiomas?.[0], m.vivo && 'En vivo', m.estreno || m.anio].filter(Boolean).join(' · '))}</p>
        <div class="notas" title="Combinada: ${m.comb === null ? 'sin nota' : m.comb.toFixed(2)} · Modificado: ${esc(textoMod(m))}"><span>RYM ${m.rym ?? '–'}</span><span>AOTY ${m.aoty ?? '–'}</span></div>
        ${estrellas(m.mia)}` }),
  graficos: {
    cosas: 'álbumes', alcance: () => items,
    dims: () => ({ Género: m => L(m.generos), Subgénero: m => L(m.subgeneros), Descriptor: m => L(m.descriptores), Escena: m => L(m.escenas), Artista: m => L(m.artistaUnido), Tipo: m => L(m.tipo), Idioma: m => L(m.idiomas) })
  }
};
