
let albumes = [];
const porArtista = new Map();
// Normaliza un nombre
const nm = x => String(x ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
// Limpia un nombre de artista
const limpiarNombre = n => String(n ?? '').replace(/\[(.+?)\]\(https?:[^)\s]*\)/g, '$1').replace(/https?:\/\/\S+/g, '').trim();
// Variantes de un nombre para compararlo
const clavesNombre = n => {
  n = limpiarNombre(n);
  const sin = n.replace(/\s*[\[(][^\])]*[\])]/g, ''), h = sin.match(/^([^\x00-\x7f]+?)\s+([\x00-\x7f].*)$/);
  return [...new Set([n, sin, ...[...n.matchAll(/[\[(]([^\])]+)[\])]/g)].map(m => m[1]), ...(h ? [h[1], h[2]] : [])].map(nm).filter(Boolean))];
};
// Año de un disco
const anioDe = m => m.anio ?? (+(m.estreno || '').match(/\d{4}/)?.[0] || null);
// Portada en tamaño chico
const chica = u => String(u || '').replace(/(e\.snmc\.io\/i\/)\d+\//, '$1300/');
// Nota combinada de un disco
const combDe = a => { const r = [a.rym, a.aoty == null ? null : a.aoty / 20].filter(x => x != null); return r.length ? r.reduce((x, y) => x + y) / r.length : null; };
// Todos los nombres de un artista
const nombresDe = m => [m.titulo, ...(m.solista ? [] : m.otros ?? []), ...(m.fusion ?? [])];
// Nombres alternativos
const otrosDe = a => [...(Array.isArray(a.otros) ? a.otros : String(a.otros || '').split(',').map(x => x.trim()).filter(Boolean)), ...(a.fusion ?? [])];
// Nombres que ya tienen ficha
const nombresTenidos = extra => new Set([...items.flatMap(a => [a.titulo, ...otrosDe(a)]), ...extra].flatMap(clavesNombre));
// Discos de un artista
const discoDe = m => [...new Set(nombresDe(m).flatMap(n => clavesNombre(n).flatMap(k => porArtista.get(k) ?? [])))];

// Promedio de una lista
const promedio = l => l.length ? l.reduce((x, y) => x + y) / l.length : null;
// Notas de un artista
const notasDe = m => {
  const ds = discoDe(m), mias = ds.map(a => a.mia).filter(x => x != null), combs = ds.map(combDe).filter(x => x != null);
  return { miaArt: promedio(mias), nMia: mias.length, combArt: promedio(combs), nComb: combs.length };
};
// Calcula las notas de cada ficha
const ponerNotas = () => { for (const m of items) Object.assign(m, notasDe(m)); };

// Lee la librería de música
async function cargarAlbumes() {
  albumes = await leerLibreria('datos/datos-musica.js', 'albumes');
  porArtista.clear();
  for (const a of albumes) for (const n of a.artista ?? []) for (const k of clavesNombre(n)) agregar(porArtista, k, a);
  ponerNotas();
}

const TIPOS = ['Album', 'Live Album', 'EP', 'Live EP', 'Single', 'Compilation', 'Collaboration', 'Split', 'Mixtape'];
// Una fila de la ficha
const fila = a => `
  <a class="disco" href="paginas/musica.html?q=${encodeURIComponent(a.titulo)}" title="Abrir en tu biblioteca de música">
    <span class="port-d">${a.poster ? `<img src="${esc(chica(a.poster))}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>
    <span class="tit-d"><b>${esc(a.titulo)}</b><small>${esc([anioDe(a), (a.artista ?? []).length > 1 && a.artista.join(' / ')].filter(Boolean).join(' • '))}</small></span>
    <span class="avg-d" title="RYM ${a.rym ?? '–'} · AOTY ${a.aoty ?? '–'}">${combDe(a) == null ? '' : +combDe(a).toFixed(2)}</span>
    <span class="mia-d${a.mia == null ? ' sin' : ''}">${a.mia ?? '—'}</span>
  </a>`;
const ordDisco = { k: 'anio', dir: 1 };
// Valor usado para ordenar
const valorDe = (a, k) => k === 'titulo' ? a.titulo : k === 'anio' ? fechaOrden(a.estreno, a.anio) : k === 'comb' ? combDe(a) : a.mia;
// Encabezado de la ficha
const cabecera = (k, t) => `<button type="button" class="ord${ordDisco.k === k ? ' on' : ''}" data-ord="${k}"${ordDisco.k === k ? ` data-dir="${ordDisco.dir > 0 ? 'asc' : 'desc'}"` : ''}>${t}</button>`;
// Ordena la discografía
const ordenar = l => l.sort((p, q) => {
  const x = valorDe(p, ordDisco.k), y = valorDe(q, ordDisco.k);
  if (x == null || x === '') return (y == null || y === '') ? 0 : 1;
  if (y == null || y === '') return -1;
  return ordDisco.dir * (typeof x === 'string' ? x.localeCompare(y, 'es') : x - y);
});
// Arma la lista de discos
function discografia(m) {
  const ds = discoDe(m);
  if (!ds.length) return '<p class="vacia-d">Aún no tienes álbumes de este artista en tu biblioteca de música.</p>';
  const por = new Map();
  for (const a of ds) { const t = a.tipo?.[0] ? (a.vivo ? 'Live ' : '') + a.tipo[0] : a.vivo ? 'Live Album' : 'Otros'; agregar(por, t, a); }
  return [...por].sort(([p], [q]) => (TIPOS.indexOf(p) + 1 || 99) - (TIPOS.indexOf(q) + 1 || 99)).map(([t, l]) => `
    <section class="grupo">
      <h3>${esc(t)} <small>(${l.length})</small></h3>
      <div class="cab-d"><span class="cab-t">${cabecera('titulo', 'Título')} / ${cabecera('anio', 'Año')}</span>${cabecera('comb', 'Combinada')}${cabecera('mia', 'Mi nota')}</div>
      ${ordenar(l).map(fila).join('')}
    </section>`).join('');
}

let idArt = null;
// Etiqueta clicable
const chip = (t, atr) => `<button type="button" class="chip" ${atr}>${esc(t)}</button>`;
// Abre la ficha de un artista
function abrirArtista(id) {
  const m = items.find(x => x.id === id);
  idArt = id;
  afoto.innerHTML = m.poster ? `<img src="${esc(m.poster)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : `<span>${esc([...m.titulo][0] ?? '?')}</span>`;
  anombre.textContent = m.titulo;
  const dato = (k, v) => v ? `<div class="dato"><dt>${k}</dt><dd>${esc(v)}</dd></div>` : '';
  const indice = new Map();
  for (const x of items) { const k = nm(x.titulo); if (!indice.has(k)) indice.set(k, x); }
  const yaEsta = r => indice.get(nm(r));
  const artistasEn = (titulo, lista, clase = '') => lista.length ? `<h2>${titulo}</h2><div class="chips ${clase}">${lista.map(r => yaEsta(r) ? chip(r, `data-ver="${yaEsta(r).id}" title="Abrir su ficha"`) : `<span class="chip fijo">${esc(r)}</span>`).join('')}</div>` : '';
  ainfo.innerHTML = '<dl>' + dato('También conocido como', [...(m.solista ? [] : m.otros ?? []), ...(m.fusion ?? [])].map(limpiarNombre).join(', ')) + dato('Formado', [m.inicio, m.fin && '– ' + m.fin].filter(Boolean).join(' ')) + dato('Lugar', quitarMarca(m.lugar)) + dato('Actualmente', m.actual) + dato('Trabajo relevante', m.trabajo) + dato('Seguidores', m.seguidores != null ? m.seguidores.toLocaleString('es') : '') + '</dl>'
    + (m.generos.length ? `<h4>Géneros</h4><div class="chips">${m.generos.map(g => chip(g, `data-q="${esc(g)}"`)).join('')}</div>` : '');
  aextra.innerHTML = (m.miembros.length ? `<h2>Miembros</h2><ul class="miembros">${m.miembros.map(x => { const i = x.indexOf(' ('); return `<li>${esc(i < 0 ? x : x.slice(0, i))}${i < 0 ? '' : `<small>${esc(x.slice(i + 1))}</small>`}</li>`; }).join('')}</ul>` : '')
    + artistasEn('Miembro de', m.miembroDe)
    + artistasEn('También conocido como (otros proyectos)', m.solista ? (m.otros ?? []).filter(r => !(m.fusion ?? []).some(f => nm(limpiarNombre(f)) === nm(limpiarNombre(r)))) : [], 'alias')
    + artistasEn('Relacionados', m.relacionados);
  adisco.innerHTML = discografia(m);
  if (!dart.open) dart.showModal();
}

Object.assign(BIB, {
  recalcular: ponerNotas,
  desempate: (k, a, b) => k === 'miaArt' ? ((a.nMia || 0) - (b.nMia || 0)) || ((a.combArt ?? -1) - (b.combArt ?? -1))
    : k === 'combArt' ? ((a.nComb || 0) - (b.nComb || 0)) || ((a.miaArt ?? -1) - (b.miaArt ?? -1)) : 0,
  alIniciar: () => {
    combinada.hidden = true;

    const dlfm = Object.assign(document.createElement('dialog'), { id: 'lfmcomparar' });
    dlfm.innerHTML = `<h3>Comparar con Last.fm</h3>
      <p class="apagado">En Last.fm entra a tu Biblioteca > Artistas, haz Ctrl+A, Ctrl+C y pega aquí (puedes pegar varias páginas una tras otra). Se muestran solo los artistas que aún no tienen ficha en Mis artistas.</p>
      <textarea id="lfmtexto" rows="6" placeholder="Pega tu página de Artistas de Last.fm"></textarea>
      <label><input type="checkbox" id="lfmalbumes"> Contar también a los que ya tienen álbumes en Mi música (aunque no tengan ficha)</label>
      <div id="lfmresumen"></div>
      <div class="acciones"><button id="lfmcerrar" type="button">Cerrar</button></div>`;
    document.body.append(dlfm);
    const botonLfm = Object.assign(document.createElement('button'), { textContent: 'Comparar con Last.fm' });
    exportar.before(botonLfm);
    const leerLastfm = texto => {
      const l = texto.split('\n').map(x => x.trim());
      const num = x => +String(x).replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.');
      const lista = [];
      l.forEach((x, i) => {
        const a = x.match(/^Avatar for (.+)$/);
        if (!a) return;
        let n = null;
        for (let j = i + 1; j < i + 5 && j < l.length && !/^Avatar for /.test(l[j]); j++) {
          const c = l[j].match(/^\[?([\d.,]+)(?:\s*scrobbles?)?\]/) || l[j].match(/^([\d.,]+)\s*scrobbles?$/);
          if (c) { n = num(c[1]); break; }
        }
        lista.push({ nombre: a[1].trim(), scrobbles: n, rango: /^\d+$/.test(l[i - 1] ?? '') ? +l[i - 1] : null });
      });
      if (lista.length) return lista;
      l.forEach((x, i) => {
        const c = l[i + 2]?.match(/^([\d.,]+)(?:\s*scrobbles?)?$/);
        if (/^\d+$/.test(x) && l[i + 1] && !/^[\d.,]+$/.test(l[i + 1]) && c) lista.push({ nombre: l[i + 1], scrobbles: num(c[1]), rango: +x });
      });
      return lista;
    };
    const CLAVE_IGN = 'lfm_ignorados';
    const leerIgn = () => { try { return JSON.parse(localStorage.getItem(CLAVE_IGN) || '{}') || {}; } catch { return {}; } };
    const guardarIgn = o => { try { localStorage.setItem(CLAVE_IGN, JSON.stringify(o)); } catch {} };
    let verIgnorados = false;
    const compararLfm = () => {
      const lista = leerLastfm(lfmtexto.value), vistos = new Set(), ign = leerIgn();
      const tengo = nombresTenidos(lfmalbumes.checked ? albumes.flatMap(a => a.artista ?? []) : []);
      const faltan = [], ignoradosAqui = [];
      lista.forEach(a => {
        const k = nm(a.nombre);
        if (!k || vistos.has(k)) return;
        vistos.add(k);
        if (clavesNombre(a.nombre).some(v => tengo.has(v))) return;
        (ign[k] ? ignoradosAqui : faltan).push({ ...a, k });
      });
      const fila = (a, botones) => `<li>${a.rango ? a.rango + '. ' : ''}${esc(a.nombre)}${a.scrobbles != null ? ` · ${a.scrobbles} scrobbles` : ''} ${botones}</li>`;
      lfmresumen.innerHTML = !lfmtexto.value.trim() ? '' : !lista.length ? '<p>No reconozco la página: pega tu lista de Artistas de Last.fm (Biblioteca > Artistas).</p>'
        : `<p>${vistos.size} artistas en la página · <b>${faltan.length} te faltan</b></p>`
        + (faltan.length ? `<ul>${faltan.map(a => fila(a, `<button type="button" data-agregar="${esc(a.nombre)}">Agregar</button><button type="button" data-ignorar="${esc(a.k)}" data-nombre="${esc(a.nombre)}">Ignorar</button>`)).join('')}</ul>` : '<p class="apagado">Ya tienes a todos.</p>')
        + (ignoradosAqui.length ? `<p class="apagado">${ignoradosAqui.length} ignorados · <button type="button" data-vign="1">${verIgnorados ? 'Ocultar' : 'Ver'}</button></p>`
          + (verIgnorados ? `<ul>${ignoradosAqui.map(a => fila(a, `<button type="button" data-quitar="${esc(a.k)}">Quitar</button>`)).join('')}</ul>` : '') : '');
    };
    botonLfm.onclick = () => { compararLfm(); dlfm.showModal(); };
    lfmtexto.addEventListener('input', compararLfm);
    lfmalbumes.addEventListener('change', compararLfm);
    lfmcerrar.onclick = () => dlfm.close();
    lfmresumen.addEventListener('click', ev => {
      const b = ev.target.closest('[data-agregar]'), ig = ev.target.closest('[data-ignorar]'), qu = ev.target.closest('[data-quitar]'), vi = ev.target.closest('[data-vign]');
      if (b) { dlfm.close(); nuevo.click(); campos.titulo.value = b.dataset.agregar; return; }
      if (ig) { const o = leerIgn(); o[ig.dataset.ignorar] = ig.dataset.nombre; guardarIgn(o); }
      else if (qu) { const o = leerIgn(); delete o[qu.dataset.quitar]; guardarIgn(o); }
      else if (vi) verIgnorados = !verIgnorados;
      else return;
      compararLfm();
    });
    const dsin = Object.assign(document.createElement('dialog'), { id: 'sinficha' });
    dsin.innerHTML = `<h3>Artistas sin ficha</h3>
      <p class="apagado">Artistas de los que tienes álbumes en Mi música pero que aún no están en Mis artistas.</p>
      <div id="sinresumen"></div>
      <div class="acciones"><button id="sincerrar" type="button">Cerrar</button></div>`;
    document.body.append(dsin);
    const botonSin = Object.assign(document.createElement('button'), { textContent: 'Sin ficha (S)', title: 'Artistas con álbumes en tu música que no tienes en Mis artistas · atajo: tecla S' });
    exportar.before(botonSin);
    const sinFicha = () => {
      const tengo = nombresTenidos([]);
      const por = new Map();
      for (const al of albumes) for (const n of al.artista ?? []) {
        const k = nm(n);
        if (!k || k === 'variousartists' || clavesNombre(n).some(v => tengo.has(v))) continue;
        if (!por.has(k)) por.set(k, { nombre: n, discos: [] });
        por.get(k).discos.push(al);
      }
      const l = [...por.values()].sort((a, b) => b.discos.length - a.discos.length || a.nombre.localeCompare(b.nombre, 'es'));
      sinresumen.innerHTML = !albumes.length ? '<p>Aún no cargan tus álbumes de Mi música; prueba de nuevo en un momento.</p>'
        : !l.length ? '<p>Todos los artistas de tu música ya tienen ficha.</p>'
        : `<p><b>${l.length} artistas</b> sin ficha</p><ul>${l.map(a => `<li>${esc(a.nombre)} · ${a.discos.length} álbum${a.discos.length === 1 ? '' : 'es'}
            <small class="apagado">(${esc(a.discos.slice(0, 3).map(d => d.titulo).join(', '))}${a.discos.length > 3 ? '…' : ''})</small>
            <button type="button" data-agregar="${esc(a.nombre)}">Agregar</button></li>`).join('')}</ul>`;
    };
    const abrirSin = () => { sinFicha(); if (!dsin.open) dsin.showModal(); };
    botonSin.onclick = abrirSin;
    sincerrar.onclick = () => dsin.close();
    sinresumen.addEventListener('click', ev => {
      const b = ev.target.closest('[data-agregar]');
      if (b) { dsin.close(); nuevo.click(); campos.titulo.value = b.dataset.agregar; }
    });
    document.addEventListener('keydown', ev => {
      if (ev.key.toLowerCase() !== 's' || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
      if (ev.target.closest?.('input,textarea,select,[contenteditable]') || document.querySelector('dialog[open]')) return;
      ev.preventDefault();
      abrirSin();
    });

    for (const zona of [ainfo, aextra]) zona.addEventListener('click', ev => {
      const q1 = ev.target.closest('[data-q]'), v = ev.target.closest('[data-ver]');
      if (q1) { q.value = q1.dataset.q; dart.close(); refrescar(); }
      else if (v) abrirArtista(+v.dataset.ver);
    });
    adisco.addEventListener('click', ev => {
      const b = ev.target.closest('[data-ord]');
      if (!b) return;
      const k = b.dataset.ord;
      if (ordDisco.k === k) ordDisco.dir *= -1; else { ordDisco.k = k; ordDisco.dir = k === 'titulo' ? 1 : -1; }
      adisco.innerHTML = discografia(items.find(x => x.id === idArt));
    });
    aeditar.addEventListener('click', () => { dart.close(); abrirEditor(idArt); });
    acerrar.addEventListener('click', () => dart.close());
    cerrarFuera(dart);

    const ver = new URLSearchParams(location.search).get('ver');
    cargarAlbumes().then(() => {
      dibujar();
      if (new URLSearchParams(location.search).has('sinficha')) abrirSin();
      if (!ver) return;
      const a = items.find(x => nombresDe(x).some(n => nm(n) === nm(ver)));
      if (a) abrirArtista(a.id); else { nuevo.click(); campos.titulo.value = ver; }
    });
  }
});
