// Consolas que aparecen como casillas (borra las que no quieras: tampoco se marcarán al pegar)
const MIS_CONSOLAS = ['Windows', 'Mac', 'Linux', 'PS1', 'PS2', 'PS3', 'PS4', 'PS5', 'PSP', 'PS Vita', 'Xbox', 'Xbox 360', 'Xbox One', 'XSX',
  'NES', 'SNES', 'N64', 'GameCube', 'Wii', 'Wii U', 'Switch', 'Switch 2', 'GB', 'GBC', 'GBA', 'DS', '3DS', 'Android', 'iOS'];

const LISTA_EMPRESAS = { split: /\s*,\s*|\s+\/\s+/, join: ', ' };
const MODOS_MULTI = ['Cooperative', 'Competitive', 'Deathmatch / FFA', 'Team play'];
const OPCIONES_MULTI = ['Local', 'LAN', 'Online', 'Hotseat'];

const esDe = (e, j) => e.id !== j.id && !!e.expansionde && [j.titulo, j.alterno, ...j.alias].some(n => n && n.toLowerCase() === e.expansionde.toLowerCase());

const BIB = {
  clave: 'juegos', // no cambiar: es la clave de localStorage
  nombre: 'Mis juegos',
  archivo: 'datos/datos-juegos.js',
  exporta: 'juegos.json',
  max: 5,
  porPagina: 32,
  tema: { columnas: 8, aspecto: '3/4' },
  textos: {
    agregar: 'Agregar juego',
    buscar: 'Buscar título o franquicia',
    vacio: 'No hay juegos para mostrar. Agrega el primero con el botón de arriba.',
    borrar: '¿Borrar este juego?',
    combinada: 'promedio de Glitchwave y Backloggd',
    pegar: 'Pega aquí la página del juego en Glitchwave (Ctrl+A, Ctrl+C) y se llenan solos título, desarrolladora, fecha, nota, géneros, influencias, modos, franquicia y expansiones'
  },
  miniatura: url => url
    .replace(/(e\.snmc\.io\/i\/)\d+\//, '$1300/')
    .replace(/(images\.igdb\.com\/igdb\/image\/upload\/)t_[a-z0-9_]+/, '$1t_cover_big'),
  campos: [
    { n: 'titulo', et: 'Título (en su idioma original)', ancho: true, req: true },
    { n: 'alterno', et: 'Título en inglés (solo para buscar)', ancho: true },
    { n: 'desarrolladora', et: 'Desarrolladora', lista: LISTA_EMPRESAS },
    { n: 'distribuidora', et: 'Distribuidora', lista: LISTA_EMPRESAS },
    { n: 'estreno', et: 'Fecha de lanzamiento', ph: '3 March 2017 o Early access' },
    { n: 'estado', et: 'Mi estado', tipo: 'select', opciones: ['Jugado', 'Jugando', 'Pendiente', 'Pausado', 'Abandonado'] },
    { n: 'plataformas', et: 'Plataformas en que está disponible', ancho: true, lista: true, tipo: 'casillas', opciones: MIS_CONSOLAS },
    { n: 'modos', et: 'Modos de juego', lista: true },
    { n: 'modosmulti', et: 'Modos multijugador', ancho: true, lista: true, ph: 'Cooperative, Team play' },
    { n: 'multijugador', et: 'Opciones multijugador', ancho: true, lista: true, ph: 'LAN, Online' },
    { n: 'franquicia', et: 'Franquicia', lista: true },
    { n: 'clasificacion', et: 'Clasificación de edad', lista: true },
    { n: 'medio', et: 'Medio (Media)', lista: true, ph: 'Download' },
    { n: 'generos', et: 'Géneros', ancho: true, lista: true },
    { n: 'influencias', et: 'Influencias (solo para buscar)', ancho: true, lista: true },
    { n: 'expansiones', et: 'Expansiones (separadas por |)', ancho: true, lista: { split: '|', join: ' | ' } },
    { n: 'expansionde', et: 'Expansión de (título del juego base)', ancho: true },
    { n: 'poster', et: 'Link de la portada', ancho: true, tipo: 'url' },
    { n: 'gw', et: 'Nota Glitchwave (0 a 5)', tipo: 'num', min: 0, max: 5, step: 'any' },
    { n: 'bl', et: 'Nota Backloggd (0 a 5)', tipo: 'num', min: 0, max: 5, step: 'any' },
    { n: 'mia', et: 'Mi nota (0 a 5)', tipo: 'num', min: 0, max: 5, step: '0.5' },
    { n: 'alias', et: 'Otros nombres (separados por |, solo para buscar)', ancho: true, lista: { split: '|', join: ' | ' } },
    { n: 'notas', et: 'Notas', ancho: true, tipo: 'area', rows: 2 }
  ],
  filtros: [
    { k: 'estado', id: 'festado', et: 'Mi estado', modo: 'unico', n: 1 },
    { k: 'plataformas', id: 'fplat', et: 'Plataforma', modo: 'unico', n: Infinity },
    { k: 'modos', id: 'fmodo', et: 'Modo de juego', modo: 'unico', mas: true, n: Infinity },
    { k: 'modosmulti', id: 'fmmulti', et: 'Modo multijugador', modo: 'unico', mas: true, n: Infinity },
    { k: 'multijugador', id: 'fomulti', et: 'Opción multijugador', modo: 'unico', mas: true, n: Infinity },
    { k: 'distribuidora', id: 'fpub', et: 'Publisher', modo: 'unico', n: Infinity },
    { k: 'desarrolladora', id: 'fdev', et: 'Developer', modo: 'unico', n: Infinity },
    { k: 'franquicia', id: 'ffranq', et: 'Franquicia', modo: 'unico', mas: true, n: Infinity },
    { k: 'generos', id: 'fgenero', et: 'Género', modo: 'multi', n: Infinity, cant: true },
    { k: 'anio', id: 'fanio', et: 'Año', modo: 'anio' }
  ],
  orden: [['id', 'Recién agregados'], ['mia', 'Mi nota'], ['comb', 'Nota combinada'], ['gw', 'Nota Glitchwave'], ['bl', 'Nota Backloggd'],
    ['rel', 'Released'], ['titulo', 'Título (A a Z)'], ['desarrolladora', 'Desarrolladora (A a Z)']],
  ordenTexto: { titulo: m => m.alterno || m.titulo, desarrolladora: m => m.desarrolladora.join(' / ') },
  derivar: m => {
    const r = [m.gw, m.bl].filter(x => x != null);
    return {
      comb: r.length ? r.reduce((a, b) => a + b) / r.length : null,
      texto: [m.titulo, m.alterno, ...m.alias, ...m.desarrolladora, ...m.franquicia, ...m.influencias, ...m.expansiones].join(' ').toLowerCase()
    };
  },
  alGuardar: o => { o.anio = +(o.estreno.match(/\d{4}/) || [])[0] || null; },
  // Repara lo que guardaron versiones anteriores
  normalizar: m => {
    m.expansionde ??= '';
    const sueltos = [...(m.modosmulti || []), ...(m.multijugador || []), ...m.medio.filter(v => v.split(', ').some(x => MODOS_MULTI.includes(x) || OPCIONES_MULTI.includes(x)))].flatMap(v => v.split(', '));
    m.modosmulti = [...new Set(sueltos.filter(v => MODOS_MULTI.includes(v)))];
    m.multijugador = [...new Set(sueltos.filter(v => !MODOS_MULTI.includes(v)))];
    m.medio = m.medio.filter(v => !/^Multiplayer (modes|options)$/.test(v) && !v.split(', ').some(x => MODOS_MULTI.includes(x) || OPCIONES_MULTI.includes(x)));
    for (const [k, corte] of [['modos', 'Early access date'], ['expansiones', 'In collections'], ['franquicia', 'In collections']])
      if (m[k].includes(corte)) m[k] = m[k].slice(0, m[k].indexOf(corte));
    for (const k of ['generos', 'influencias'])
      m[k] = [...new Set(m[k].flatMap(g => g === '/4 view' ? ['3/4 view'] : g === 'D' ? ['3D'] : g.split(/(?<=[a-z])(?=3\/4 view|3D$|SD art|RPG$|LGBTQ)/)))];
  },
  // Pega la página de Glitchwave, con o sin links ("[Diablolike](https://...)[#3](https://...)"):
  // con links cada etiqueta sale exacta; sin links vienen pegadas y se separan con reglas.
  pegar: t => {
    const ENCABEZADOS = ['Genres', 'Influences', 'Reviews', 'Catalog', 'Content rating', 'Player modes', 'Multiplayer modes', 'Multiplayer options', 'Early access date', 'Media', 'Franchises', 'Expansion of', 'Expansions', 'Also known as', 'In collections', 'Comments', 'Suggestions'];
    const esEncabezado = l => ENCABEZADOS.includes(l) || /^Releases \d+$/.test(l);
    const crudas = t.replace(/\r/g, '').split('\n').map(x => x.trim());
    const lineas = crudas.map(l => l.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim());
    const enlazados = l => [...l.matchAll(/\[([^\]]*)\]\([^)]*\)/g)].map(m => m[1].trim()).filter(x => x && !/^#\d+$/.test(x));

    const seccion = nombre => {
      const i = lineas.indexOf(nombre);
      if (i < 0) return [];
      const fin = lineas.findIndex((l, j) => j > i && esEncabezado(l));
      return lineas.map((_, j) => j).slice(i + 1, fin < 0 ? undefined : fin).filter(j => lineas[j]);
    };
    const valores = (j, separar = l => [l]) => { const e = enlazados(crudas[j]); return (e.length ? e : separar(lineas[j])).map(x => x.trim()).filter(Boolean); };

    // Etiquetas pegadas ("Open worldHigh fantasy"): se parten de minúscula a mayúscula y antes de etiquetas que empiezan con número ("3D", "8-bit")
    const EMPIEZA_CON_NUMERO = /^(?:\d+(?:\.\d)?D(?![a-z])|\d+-?bit|4X(?![a-z])|\d\/\d view)/;
    const pegadas = l => l.split(/(?<=\p{Ll})(?=\p{Lu})|(?<=\p{Lu})(?=\p{Lu}\p{Ll})|(?<=\p{Ll})(?=\d+(?:\.\d)?D(?![a-z])|\d+-?bit|\d\/\d view)/u);
    // Géneros pegados con su puesto ("Action-adventure#18Open world#8..."): una etiqueta que empieza con número se confunde con el puesto anterior
    const conPuestos = l => {
      const p = l.split(/#(\d+)/);
      const etiquetas = [p[0]];
      for (let i = 1; i < p.length; i += 2) {
        let puesto = p[i], sigue = p[i + 1] ?? '';
        for (let k = puesto.length - 1; k >= 1; k--) if (EMPIEZA_CON_NUMERO.test(puesto.slice(k) + sigue)) { sigue = puesto.slice(k) + sigue; break; } // el puesto se queda con los dígitos de más, la etiqueta con los últimos
        etiquetas.push(sigue);
      }
      return etiquetas.flatMap(pegadas);
    };

    const dato = { titulo: '', alterno: '', desarrolladora: '', distribuidora: '', estreno: '', gw: '', generos: '', influencias: '', modos: '', modosmulti: '', multijugador: '', franquicia: '', clasificacion: '', medio: '', plataformas: '', expansiones: '', expansionde: '', alias: '' }; // vacía lo que la página no trae

    // Título: líneas justo antes de "Developer / Publisher": el título en inglés y, si hay otro idioma, el original (el que se muestra)
    const ruido = l => !l || /^(search games\.\.\.|All games)$/i.test(l) || /^\[?Game\d+\]?$/.test(l);
    const iDev = lineas.findIndex(l => /^(Developers?|Publishers?)\b/i.test(l));
    const previas = lineas.slice(0, iDev < 0 ? lineas.findIndex(l => !ruido(l)) + 2 : iDev).filter(l => !ruido(l)).slice(-2);
    if (previas.length > 1) [dato.alterno, dato.titulo] = previas; else dato.titulo = previas[0] ?? '';

    // Desarrolladora y distribuidora: "Developer / Publisher: X" o "Developer: X" y "Publisher: Y".
    // Sin links, varios nombres vienen pegados: se parten de minúscula a mayúscula (menos tras "Mc"/"Mac") y un trozo de una palabra se une al anterior ("ConcernedApe").
    const nombresPegados = x => {
      const trozos = [];
      x.split(/(?<=\p{Ll})(?<!\bMc)(?<!\bMac)(?=\p{Lu}\p{Ll})/u).forEach((p, i) => (i > 0 && !p.includes(' ') ? trozos[trozos.length - 1] += p : trozos.push(p)));
      return trozos.map(n => n.trim()).filter(Boolean).join(', ');
    };
    const nombres = raw => { const e = enlazados(raw); return e.length ? e.join(', ') : nombresPegados(raw.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^[^:]*:\s*/, '').trim()); };
    crudas.forEach(raw => {
      if (/^Developers?\s*\/\s*Publishers?:/i.test(raw)) dato.desarrolladora = dato.distribuidora = nombres(raw);
      else if (/^Developers?:/i.test(raw)) {
        const [dev, pub] = raw.split(/\s*\/\s*Publishers?:\s*/i);
        dato.desarrolladora = nombres(dev);
        if (pub) dato.distribuidora = nombres('Publisher: ' + pub);
      } else if (/^Publishers?:/i.test(raw)) dato.distribuidora = nombres(raw);
    });

    // Varios desarrolladores pegados ("AlphaDreamVanpool"): un lanzamiento "2014 • AlphaDreamNintendo" sin la distribuidora da el primer nombre
    if (lineas.some(l => /^Developers:/i.test(l)) && !dato.desarrolladora.includes(', ')) {
      const junto = dato.desarrolladora;
      for (const l of lineas) {
        const x = l.match(/^\d{4}\s*•\s*(.+)$/)?.[1].trim();
        const uno = x && x.endsWith(dato.distribuidora) ? x.slice(0, -dato.distribuidora.length).trim() : '';
        if (uno && uno !== junto && junto.startsWith(uno)) { dato.desarrolladora = `${uno}, ${junto.slice(uno.length).trim()}`; break; }
      }
    }

    // "03 March 2017" -> "3 March 2017"
    const MES = 'January|February|March|April|May|June|July|August|September|October|November|December';
    const f = lineas.find((l, j) => j >= Math.max(iDev, 0) && lineas[j - 1] !== 'Early access date' && new RegExp(`^((\\d{1,2}) )?(${MES}) \\d{4}$|^\\d{4}$`).test(l));
    if (f) dato.estreno = f.replace(/^0(\d )/, '$1');
    // Sin fecha pero con "Early access date": está en early access
    else if (lineas.includes('Early access date') && lineas[lineas.indexOf('Early access date') + 1])
      dato.estreno = `Early access (${lineas[lineas.indexOf('Early access date') + 1]})`;

    const plano = lineas.join('\n');
    const gw = plano.match(/Glitchwave rating[ \t]*\n[ \t]*([\d.]+)\s*\/\s*5/i);
    if (gw) dato.gw = gw[1];
    const mia = plano.match(/^([\d.]+)[ \t]*\nIn collection[ \t]*\nRate \/ catalog another release/m);
    if (mia) dato.mia = mia[1];

    const [jGen] = seccion('Genres'), [jInf] = seccion('Influences');
    if (jGen !== undefined) dato.generos = valores(jGen, conPuestos).join(', ');
    if (jInf !== undefined) dato.influencias = valores(jInf, pegadas).join(', ');

    const todas = (nombre, separar) => seccion(nombre).flatMap(j => valores(j, separar));
    dato.modos = todas('Player modes', pegadas).join(', ');
    dato.modosmulti = todas('Multiplayer modes', pegadas).join(', ');
    dato.multijugador = todas('Multiplayer options', pegadas).join(', ');
    // "Final Fantasy VII Remake Series" -> "Final Fantasy". Las franquicias pegadas ("Sid Meier'sCivilization") se cortan de minúscula a mayúscula,
    // salvo que esa palabra junta salga en otra parte de la página ("StarCraft", "BioShock")
    const franquicias = todas('Franchises').flatMap(f => f.replace(/(?<=\p{Ll}\.?|\))(?=\p{Lu}\p{Ll})/gu, (_, i) => {
      const junta = f.slice(0, i).split(' ').pop() + f.slice(i).split(' ')[0];
      return lineas.filter(l => l.includes(junta)).length > 1 ? '' : '\n'; // 1 = solo la propia línea
    }).split('\n'));
    dato.expansionde = lineas[seccion('Expansion of')[0]] ?? '';
    dato.franquicia = [...new Set(franquicias.map(f => f.replace(/\s+Series$/i, '').replace(/\s+(II|III|IV|VI|VII|VIII|IX|XI|XII|XIII|XIV|XV|XVI)\b.*$/, '')))].join(', ');
    dato.clasificacion = todas('Content rating').join(', ');
    dato.expansiones = todas('Expansions', pegadas).join(' | ');
    dato.medio = todas('Media').join(', ');
    dato.alias = todas('Also known as').join(' | ');

    // Plataformas: solo nombres conocidos, aunque vengan pegados. PS4 sale como ícono: se reconoce por el código de disco (CUSA); PPSA es PS5.
    const CONSOLA = /Switch 2|Switch|PS Vita|PSP|PS[1-5]|XSX|Xbox 360|Xbox One|Xbox|Windows|Mac|Linux|Android|iOS|Wii U|Wii|GameCube|SNES|NES|N64|3DS|DS|GBA|GBC|GB/g;
    const CODIGOS = { BCUS: 'PS3', BCES: 'PS3', BCJS: 'PS3', BLUS: 'PS3', BLES: 'PS3', BLJM: 'PS3', CUSA: 'PS4', PPSA: 'PS5', AGB: 'GBA', DMG: 'GB', CGB: 'GBC', NTR: 'DS', TWL: 'DS', CTR: '3DS', NUS: 'N64', SNS: 'SNES', SHVC: 'SNES', DOL: 'GameCube', RVL: 'Wii', WUP: 'Wii U', HAC: 'Switch' };
    const iLanz = lineas.findIndex(l => /^Releases \d+$/.test(l)), iResenas = lineas.findIndex((l, j) => j > iLanz && l === 'Reviews');
    const detectadas = new Set();
    if (iLanz >= 0) lineas.slice(iLanz + 1, iResenas < 0 ? undefined : iResenas).forEach((l, j, bloque) => {
      if (/^\d{4}\s*•/.test(bloque[j - 1] ?? '')) (l.match(CONSOLA) || []).forEach(c => detectadas.add(c));
      const edicion = l.match(/(Xbox 360|Xbox One|PlayStation 3|PlayStation 4|PlayStation Vita|Wii U|3DS|Switch) Edition/);
      if (edicion) detectadas.add(edicion[1].replace('PlayStation Vita', 'PS Vita').replace('PlayStation ', 'PS'));
      // PS1 y PS2 comparten prefijos (SLES, SLUS...): los distingue el número
      if (/\b((SLES|SCES)-5\d{4}|(SLUS|SCUS)-2\d{4}|SCUS-97\d{3}|SLPM-(55|6\d)\d{3}|SLPS-25\d{3})\b/.test(l)) detectadas.add('PS2');
      if (/\b((SLES|SCES|SLUS|SCUS)-0\d{4}|SCUS-94\d{3}|SLPS-0\d{4}|SLPM-8[67]\d{3})\b/.test(l)) detectadas.add('PS1');
      for (const m of l.matchAll(/\b(CUSA|PPSA|BCUS|BCES|BCJS|BLUS|BLES|BLJM)[- ]?\d|\b(AGB|DMG|CGB|NTR|TWL|CTR|NUS|SNS|SHVC|DOL|RVL|WUP|HAC)-[A-Z0-9]+/g)) detectadas.add(CODIGOS[m[1] || m[2]]);
    });
    // Juegos antiguos sin plataforma en los lanzamientos: se busca entre paréntesis en las sugerencias
    if (!detectadas.size) {
      const iSug = lineas.indexOf('Suggestions');
      if (iSug >= 0) lineas.slice(iSug + 1).forEach(l => [...l.matchAll(/[(\[]([^)\]]+)[)\]]/g)].forEach(m => { const c = MIS_CONSOLAS.find(x => x.toLowerCase() === m[1].trim().toLowerCase()); if (c) detectadas.add(c); }));
    }
    const plataformas = MIS_CONSOLAS.filter(c => detectadas.has(c));
    dato.plataformas = plataformas.join(', ');
    return dato;
  },
  tarjeta: m => marco(m, { info: `
        <h3 title="${esc(m.titulo)}">${esc(m.titulo)}</h3>
        <p>${esc(m.desarrolladora.join(' / '))}</p>
        <p>${esc(m.estreno || m.anio || '')}</p>
        <div class="notas" title="Combinada: ${m.comb === null ? 'sin nota' : m.comb.toFixed(2)}"><span>Glitchwave ${m.gw ?? '–'}</span><span>Backloggd ${m.bl ?? '–'}</span></div>
        ${estrellas(m.mia)}` }),
  // En la portada no salen las expansiones cuyo juego base está guardado; si una calza con la búsqueda o los filtros, sale el juego base
  unidades: ids => items.filter(j => !items.some(b => esDe(j, b)) && (ids.has(j.id) || items.some(e => ids.has(e.id) && esDe(e, j)))),
  total: () => items.filter(j => !items.some(b => esDe(j, b))).length,
  // Al abrir un juego con expansiones se muestran todos juntos; desde ahí se edita cada uno
  htmlExtra: `<dialog id="familia"><div></div></dialog><dialog id="rymmasivo"><h3>Actualizar notas</h3>
    <p class="apagado">Pega aquí tu lista de juegos de Backloggd (Ctrl+A, Ctrl+C). Cambia la Nota Backloggd de los juegos que ya tienes; solo toma notas con dos decimales (ej. 4.00).</p>
    <textarea id="rymtexto" rows="6" placeholder="Pega la página de Backloggd"></textarea>
    <div id="rymresumen"></div>
    <div class="acciones"><button id="rymaplicar" disabled>Aplicar</button><button id="rymcerrar" type="button">Cerrar</button></div></dialog>`,
  alIniciar: () => {
    familia.addEventListener('click', ev => {
      const card = ev.target.closest('.card');
      if (card || ev.target === familia) familia.close();
      if (card) abrirEditor(+card.dataset.id);
    });
    const boton = Object.assign(document.createElement('button'), { textContent: 'Actualizar notas' });
    exportar.before(boton);
    boton.onclick = () => rymmasivo.showModal();
    rymcerrar.onclick = () => rymmasivo.close();
    let cambios = [];
    // Iguala "Slay the Spire II" con "Slay the Spire 2" y quita "Version" del final
    const norm = x => x.replace(/ Version$/, '').replace(/\bIII\b/g, '3').replace(/\bII\b/g, '2').toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]+/gu, '').replace(/\p{M}/gu, '');
    // Ediciones que en Backloggd llevan otro nombre
    const sinEdicion = x => x.replace(/(: Java Edition|: The Final Cut| Deluxe| Infinite)$/, '');
    rymtexto.addEventListener('input', () => {
      const l = rymtexto.value.split('\n').map(x => x.trim()).filter(Boolean);
      const notas = new Map(), sueltas = new Map();
      l.forEach((x, i) => {
        if (!i || !/^[0-5]\.\d\d$/.test(x)) return;
        const titulo = l[i - 1].replace(/^(.+?)\s*\1$/, '$1'); // la página copia el título dos veces
        notas.set(norm(titulo), +x);
        sueltas.set(norm(sinEdicion(titulo)), +x);
      });
      let halladas = 0;
      cambios = db.flatMap(m => {
        // "Pokémon X & Y": en Backloggd cada versión va aparte, se usa la primera que aparezca
        const nombres = [m.titulo, m.alterno, ...m.alias].filter(Boolean).flatMap(n => {
          const par = n.match(/^(Pokémon (?:.*: )?)(.+?) (?:&|and) (.+)$/);
          return par ? [n, par[1] + par[2], par[1] + par[3]] : [n];
        });
        const k = nombres.map(norm).find(n => notas.has(n));
        const nuevo = notas.get(k) ?? sueltas.get(nombres.map(norm).find(n => sueltas.has(n)));
        if (nuevo === undefined) return [];
        halladas++;
        return m.bl === nuevo ? [] : [{ m, nuevo }];
      });
      rymaplicar.disabled = !cambios.length;
      rymresumen.innerHTML = !l.length ? '' : !notas.size ? '<p>No encuentro notas con dos decimales: pega tu lista de juegos de Backloggd.</p>'
        : `<p>${halladas} juegos de tu biblioteca están en la página · <b>${cambios.length} cambian</b></p>`
        + (cambios.length ? `<ul>${cambios.map(r => `<li>${esc(r.m.titulo)}: Backloggd ${r.m.bl ?? '–'} → ${r.nuevo}</li>`).join('')}</ul>` : '<p class="apagado">No cambia ninguna nota.</p>');
    });
    rymaplicar.onclick = () => {
      cambios.forEach(r => { r.m.bl = r.nuevo; });
      datosCambiaron();
      rymtexto.value = '';
      rymtexto.dispatchEvent(new Event('input'));
      rymmasivo.close();
    };
  },
  clicTarjeta: card => {
    const m = db.find(x => x.id === +card.dataset.id);
    const base = db.find(j => esDe(m, j)) ?? m;
    const juntos = [base, ...db.filter(e => esDe(e, base))];
    if (juntos.length < 2) return false;
    familia.firstChild.innerHTML = juntos.map(j => BIB.tarjeta(items.find(x => x.id === j.id))).join('');
    familia.showModal();
    return true;
  },
  graficos: {
    cosas: 'juegos', alcance: () => items,
    dims: () => ({ 'Mi estado': m => L(m.estado), Género: m => L(m.generos), Plataforma: m => L(m.plataformas), Desarrolladora: m => L(m.desarrolladora), Franquicia: m => L(m.franquicia), 'Modo de juego': m => L(m.modos) })
  }
};
