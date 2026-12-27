// Lo propio de anime: Anime/Manga, Series (temporadas unidas por Sequel/Prequel, con cuadro de serie) y estaciones.
// Se engancha a nucleo/ con los ganchos de BIB.
const medioDe = f => ['Manga', 'Light Novel', 'Novel', 'One Shot', 'One-Shot'].includes(f) ? 'Manga' : 'Anime';
const CREADOR = ['Original Creator', 'Original Story', 'Story', 'Art', 'Story & Art'];
const EST = ['Winter', 'Spring', 'Summer', 'Fall'];
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');

let vista = localStorage.getItem('animeVista') === 'series' ? 'series' : 'temporadas'; // Temporadas = entradas sueltas; Series = agrupadas
let grupos = [];
let porNombre = new Map(), porSinonimo = new Map();

// Entrada de la biblioteca con ese nombre (título, inglés o nativo primero; sinónimos como último recurso)
const buscar = (titulo, medio) => porNombre.get(medio + '|' + norm(titulo)) ?? porSinonimo.get(medio + '|' + norm(titulo));
const fecha = m => Date.parse(m.inicio) || (m.anio ? Date.UTC(m.anio, 0) : Infinity);
// Una alternativa solo oculta a otra si cubre al menos esta fracción de sus episodios (0 = siempre se oculta la peor puntuada)
const COBERTURA_MIN = 0.7;
// Promedio ponderado: cada entrada pesa lo que dura (episodios, o capítulos en manga)
const prom = (ms, k) => {
  const v = ms.filter(m => m[k] != null), peso = m => m.episodios || m.capitulos || 1;
  return v.length ? v.reduce((s, m) => s + m[k] * peso(m), 0) / v.reduce((s, m) => s + peso(m), 0) : null;
};

// Secuelas por ver: de lo ya visto (Completado/Repitiendo), las que no tienes o están Planeadas/Pausadas.
// Las ya vistas, en curso, abandonadas o descartadas con × no cuentan.
const PEND = ['Planeado', 'Pausado'];
const secuelasDe = m => {
  if (!['Completado', 'Repitiendo'].includes(m.lista)) return [];
  const sal = [];
  for (const r of m.relaciones) {
    if (r.tipo !== 'Sequel' || m.ignorar.includes(r.titulo)) continue;
    const o = buscar(r.titulo, r.formato ? medioDe(r.formato) : m.medio);
    if (!o) sal.push({ titulo: r.titulo, nota: 'sin agregar' });
    else if (!o.lista || PEND.includes(o.lista)) sal.push({ titulo: o.titulo, nota: o.lista ? o.lista.toLowerCase() : 'sin estado' });
  }
  return sal;
};
const unirSecuelas = ms => { const v = new Map(); for (const m of ms) for (const x of m.secuelas) v.set(norm(x.titulo), x); return [...v.values()]; };
const textoSecuelas = u => u.secuelas.map(x => `${x.titulo} (${x.nota})`).join(' · ');

// Modo secuelas (atajo S): encendido atenúa lo demás y marca con un puntito las series con secuela por ver
let modoSecuelas = localStorage.getItem('animeSecuelas') === '1';
function alternarSecuelas() {
  modoSecuelas = !modoSecuelas;
  localStorage.setItem('animeSecuelas', modoSecuelas ? '1' : '0');
  dibujar();
}

const detalle = m => [m.formato, m.medio === 'Manga' ? m.capitulos && m.capitulos + ' cap.' : m.episodios && m.episodios + ' ep.', m.temporada || m.anio]
  .filter(Boolean).map(x => `<span class="nb">${esc(x)}</span>`).join(' · ');

function elegirMedio(m) {
  estado.medio = m;
  localStorage.setItem('animeMedio', m);
  estado.formato = estado.quien = estado.estudios = estado.estacion = '';
  actualizarBotones();
}

Object.assign(BIB, {
  estadoExtra: () => ({ medio: localStorage.getItem('animeMedio') === 'Manga' ? 'Manga' : 'Anime', estacion: '' }),
  condicion: (m, excluir) => m.medio === estado.medio && (excluir.includes('estacion') || !estado.estacion || m.estacion === estado.estacion),
  hayExtra: () => !!estado.estacion,
  alLimpiar: () => { estado.estacion = ''; },
  alBotones: () => {
    for (const b of medios.children) b.classList.toggle('on', b.dataset.m === estado.medio);
    fquien.dataset.label = estado.medio === 'Manga' ? 'Creador' : 'Director';
    festudio.hidden = estado.medio === 'Manga';
  },
  textoAnio: () => estado.estacion ? ' · ' + estado.estacion : '',
  anioExtra: () => {
    if (!/^\d{4}$/.test(estado.anio) || estado.medio === 'Manga') return '';
    const ce = new Map();
    for (const m of filtrar('estacion')) m.estacion && ce.set(m.estacion, (ce.get(m.estacion) || 0) + 1);
    return `<p class="mas">Estación de ${estado.anio}</p><div class="dec">${EST.map(s => opcion('e', s, s, ce.get(s) || 0, estado.estacion === s)).join('')}</div>`;
  },
  anioClic: b => {
    if (!b.dataset.e) return false;
    estado.estacion = estado.estacion === b.dataset.e ? '' : b.dataset.e;
    return true;
  },
  alElegirAnio: () => { if (!/^\d{4}$/.test(estado.anio)) estado.estacion = ''; },
  // Series: entradas unidas por Sequel/Prequel (union-find)
  recalcular: () => {
    porNombre = new Map(); porSinonimo = new Map();
    for (const m of items) {
      for (const n of [m.titulo, m.ingles, m.nativo]) n && porNombre.set(m.medio + '|' + norm(n), m);
      for (const n of m.sinonimos) porSinonimo.set(m.medio + '|' + norm(n), m);
    }
    for (const m of items) m.secuelas = secuelasDe(m); // necesita los mapas de arriba
    const padre = new Map(items.map(m => [m.id, m.id]));
    const raiz = id => { while (padre.get(id) !== id) id = padre.get(id); return id; };
    for (const m of items) for (const r of m.relaciones) {
      const o = r.tipo === 'Sequel' || r.tipo === 'Prequel' ? buscar(r.titulo, r.formato ? medioDe(r.formato) : m.medio) : null;
      if (o) padre.set(raiz(m.id), raiz(o.id));
    }
    const por = new Map();
    for (const m of items) { const k = raiz(m.id); agregar(por, k, m); }
    // Versiones alternativas: se queda la mejor puntuada por ti (luego nota combinada, luego la más antigua)
    const preferida = (a, b) => (b.mia ?? -1) - (a.mia ?? -1) || (b.comb ?? -1) - (a.comb ?? -1) || a.id - b.id;
    // Dentro de una misma serie (ej. Dragon Ball Super y su remake) la peor se oculta, salvo que la elegida no la cubra (remake parcial)
    const cubre = (a, b) => a.episodios != null ? a.episodios >= (b.episodios ?? 0) * COBERTURA_MIN : a.estado !== 'Releasing';
    const padreE = new Map(), raizE = id => { while (padreE.has(id)) id = padreE.get(id); return id; };
    for (const m of items) for (const r of m.relaciones) {
      const o = r.tipo === 'Alternative' ? buscar(r.titulo, r.formato ? medioDe(r.formato) : m.medio) : null;
      if (o && o.id !== m.id && raiz(o.id) === raiz(m.id) && raizE(o.id) !== raizE(m.id)) padreE.set(raizE(m.id), raizE(o.id));
    }
    const racimos = new Map();
    for (const m of items) agregar(racimos, raizE(m.id), m);
    const perdidas = new Set();
    for (const c of racimos.values()) if (c.length > 1) { c.sort(preferida); for (const m of c.slice(1)) if (cubre(c[0], m)) perdidas.add(m.id); }
    for (const m of items) m.alterna = perdidas.has(m.id);
    grupos = [...por].map(([key, ms]) => {
      ms.sort((a, b) => fecha(a) - fecha(b) || a.id - b.id);
      for (const m of ms) m.key = key;
      const vis = ms.filter(m => !m.alterna);
      return { key, miembros: vis, id: Math.max(...vis.map(m => m.id)), titulo: vis.find(m => m.serie)?.serie || vis[0].titulo,
        poster: vis[0].poster, anio: vis[0].anio, secuelas: unirSecuelas(ms), al: prom(vis, 'al'), mal: prom(vis, 'mal'), comb: prom(vis, 'comb'), mia: prom(vis, 'mia') };
    });
    // Entre series distintas (mismo medio), solo se muestra la serie mejor puntuada
    const padreG = new Map(grupos.map(g => [g.key, g.key]));
    const raizG = k => { while (padreG.get(k) !== k) k = padreG.get(k); return k; };
    for (const m of items) for (const r of m.relaciones) {
      const o = r.tipo === 'Alternative' ? buscar(r.titulo, r.formato ? medioDe(r.formato) : m.medio) : null;
      if (o && o.medio === m.medio && o.key !== m.key) padreG.set(raizG(m.key), raizG(o.key));
    }
    const mejor = new Map();
    for (const g of grupos) {
      const k = raizG(g.key), b = mejor.get(k);
      if (!b || preferida(g, b) < 0) mejor.set(k, g);
    }
    for (const g of grupos) g.oculta = mejor.get(raizG(g.key)) !== g;
  },
  // Lo que se dibuja: entradas sueltas (vista Temporadas) o series (una serie aparece si alguna de sus entradas cumple los filtros)
  unidades: ok => vista === 'series'
    ? grupos.filter(g => !g.oculta && g.miembros.some(m => ok.has(m.id))).map(g => g.miembros.length > 1 ? g : g.miembros[0])
    : items.filter(m => ok.has(m.id)),
  total: () => vista === 'series' ? grupos.filter(g => !g.oculta && g.miembros[0].medio === estado.medio).length : items.filter(m => m.medio === estado.medio).length,
  // Sirve para una entrada (tiene .lista) y para una serie (tiene .miembros)
  tarjeta: u => { const p = u.miembros?.[0] ?? u; return marco(u, {
    atributo: vista === 'series' ? `data-g="${u.key}"` : `data-id="${u.id}"`, clase: (u.miembros ? ' serie' : '') + (modoSecuelas ? (u.secuelas.length ? ' sec-si' : ' sec-no') : ''),
    insignia: (u.miembros ? `<span class="temps">×${u.miembros.length}</span>` : '') + (modoSecuelas && u.secuelas.length ? `<span class="sec-punto" title="${esc('Secuela por ver: ' + textoSecuelas(u))}"></span>` : ''), info: `
        <h3 title="${esc(u.ingles || u.titulo)}">${esc(u.titulo)}</h3>
        <p>${u.miembros ? `<span class="nb">${u.miembros.length} entradas</span> · <span class="nb">desde ${u.anio ?? '?'}</span>` : detalle(u)}</p>
        ${p.quien?.[0] ? `<p title="${esc(p.staff.find(x => x.nombre === p.quien[0]).rol)}">${esc(p.quien[0])}</p>` : ''}
        ${u.lista ? `<p>${esc(u.lista)}</p>` : ''}
        ${modoSecuelas && u.secuelas.length ? `<p class="sig">↪ ${esc(textoSecuelas(u))}</p>` : ''}
        <div class="notas" title="Combinada: ${u.comb == null ? 'sin nota' : u.comb.toFixed(2)}${u.miembros ? ' (promedio ponderado por episodios)' : ''}"><span>AniList ${u.al == null ? '–' : Math.round(u.al)}</span><span>MAL ${u.mal == null ? '–' : +u.mal.toFixed(2)}</span></div>
        ${estrellas(u.mia)}` }); },
  clicTarjeta: card => card.dataset.g ? (abrirSerie(+card.dataset.g), true) : false,
  alIniciar: () => {
    for (const b of vistas.children) {
      b.classList.toggle('on', b.dataset.v === vista);
      b.addEventListener('click', () => {
        vista = b.dataset.v;
        localStorage.setItem('animeVista', vista);
        for (const x of vistas.children) x.classList.toggle('on', x === b);
        refrescar();
      });
    }
    for (const b of medios.children) b.addEventListener('click', () => { elegirMedio(b.dataset.m); cerrar(); refrescar(); });

    document.addEventListener('keydown', ev => {
      if (ev.key.toLowerCase() !== 's' || ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat) return;
      if (ev.target.closest('input,textarea,select,[contenteditable]') || document.querySelector('dialog[open]') || enGraficos()) return;
      alternarSecuelas();
    });

    dserie.addEventListener('click', ev => {
      const acc = ev.target.closest('[data-ocultar],[data-restaurar],[data-ver]');
      if (acc) {
        if (acc.dataset.ver) verOcultas = !verOcultas;
        else {
          for (const m of grupos.find(x => x.key === claveSerie).miembros) {
            const o = db.find(x => x.id === m.id), t = acc.dataset.ocultar ?? acc.dataset.restaurar;
            o.ignorar = acc.dataset.ocultar ? [...new Set([...o.ignorar, t])] : o.ignorar.filter(x => x !== t);
          }
          datosCambiaron();
        }
        return abrirSerie(claveSerie);
      }
      const el = ev.target.closest('[data-id]');
      if (!el) return;
      const m = items.find(x => x.id === +el.dataset.id);
      dserie.close();
      el.matches('li') || m.alterna ? abrirEditor(m.id) : abrirSerie(m.key);
    });
    dserie.addEventListener('keydown', ev => ev.key === 'Enter' && ev.target.matches('li') && ev.target.click());
    scerrar.addEventListener('click', () => dserie.close());
    dserie.addEventListener('close', () => { verOcultas = false; });
    cerrarFuera(dserie);
  }
});

let claveSerie = null, verOcultas = false;
function abrirSerie(key) {
  claveSerie = key;
  const g = grupos.find(x => x.key === key), vistos = new Set(), otras = [], faltan = [], ocultas = [];
  stitulo.textContent = g.titulo;
  sinfo.textContent = `${g.miembros.length} ${g.miembros.length > 1 ? 'entradas' : 'entrada'} · AniList ${g.al == null ? '–' : Math.round(g.al)} · MAL ${g.mal == null ? '–' : g.mal.toFixed(2)} · combinada ${g.comb == null ? '–' : g.comb.toFixed(2)} · mi nota ${g.mia == null ? '–' : g.mia.toFixed(1)} (promedios ponderados por episodios)`;
  slista.innerHTML = g.miembros.map(m => `
    <li data-id="${m.id}" tabindex="0">
      <div class="mini">${foto(m)}</div>
      <div><b>${esc(m.titulo)}</b><small>${detalle(m)}</small></div>
      <span title="AniList · MAL">${m.al ?? '–'} · ${m.mal ?? '–'}</span>${estrellas(m.mia)}
    </li>`).join('');
  for (const m of g.miembros) for (const r of m.relaciones) {
    const o = buscar(r.titulo, r.formato ? medioDe(r.formato) : m.medio), id = r.tipo + '|' + r.titulo;
    if (vistos.has(id) || (o?.key === key && !o.alterna)) continue;
    vistos.add(id);
    const txt = esc(`${r.tipo}: ${o?.titulo ?? r.titulo}`);
    if (o) otras.push({ tipo: r.tipo, ok: true, chip: `<button type="button" class="op" data-id="${o.id}">${esc(o.titulo)}</button>` });
    else if (r.tipo === 'Sequel' || r.tipo === 'Prequel') {
      // pendiente: × la descarta (queda guardado en la entrada) y ↺ la recupera
      if (m.ignorar.includes(r.titulo)) ocultas.push(`<span class="pend apagada">${txt}<button type="button" data-restaurar="${esc(r.titulo)}" title="Volver a mostrarla como pendiente">↺</button></span>`);
      else faltan.push(`<span class="pend">${txt}<button type="button" data-ocultar="${esc(r.titulo)}" title="No me interesa: dejar de mostrarla como pendiente">×</button></span>`);
    } else otras.push({ tipo: r.tipo, ok: false, chip: `<button type="button" class="op" disabled>${esc(r.titulo)}</button>` });
  }
  const ORDEN = ['Source', 'Adaptation', 'Parent', 'Alternative', 'Side Story', 'Spin Off', 'Summary', 'Compilation', 'Contains', 'Character', 'Other'];
  const tipos = [...new Set(otras.map(x => x.tipo))].sort((a, b) => (ORDEN.indexOf(a) + 1 || 99) - (ORDEN.indexOf(b) + 1 || 99));
  srel.innerHTML = (otras.length ? `<p class="sec">Relacionado</p>` + tipos.map(t => {
      const cs = otras.filter(x => x.tipo === t).sort((a, b) => b.ok - a.ok);
      return `<details class="rel"${cs.length <= 6 ? ' open' : ''}><summary>${esc(t)} <small>${cs.length}</small></summary><div class="chips">${cs.map(x => x.chip).join('')}</div></details>`;
    }).join('') : '')
    + (faltan.length ? `<p class="sec">Faltan en tu lista</p><div class="chips">${faltan.join('')}</div>` : '')
    + (ocultas.length ? `<p class="sec"><button type="button" class="enlace" data-ver="1">${verOcultas ? 'Ocultar' : 'Ver'} ${ocultas.length} descartada${ocultas.length > 1 ? 's' : ''}</button></p>${verOcultas ? `<div class="chips">${ocultas.join('')}</div>` : ''}` : '');
  if (!dserie.open) dserie.showModal();
}
