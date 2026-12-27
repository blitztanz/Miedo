// Arma la página (encabezado, filtros, cuadrícula, formulario) a partir de BIB.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESCAPES[c]);

const agregar = (mapa, k, v) => { const l = mapa.get(k); l ? l.push(v) : mapa.set(k, [v]); };

// Cada orden aparece una vez; al repetirlo se invierte. "Modificado" existe en todas: lo nunca guardado cuenta como más antiguo.
BIB.orden = [...new Map([...BIB.orden, ['mod', 'Modificado']].map(([k, t]) => [k, t.replace(/\s*\(A a Z\)$/, '')])).entries()];
const ordenPorTexto = k => !!BIB.ordenTexto?.[k]; // los de texto parten de A a Z; los demás, de mayor a menor
const dirInicial = k => ordenPorTexto(k) ? 'asc' : 'desc';
const pistaOrden = (k, d) => ordenPorTexto(k) ? (d === 'asc' ? 'A → Z' : 'Z → A')
  : ['id', 'rel', 'mod'].includes(k) ? (d === 'desc' ? 'más nuevo primero' : 'más antiguo primero') : (d === 'desc' ? 'mayor a menor' : 'menor a mayor');
let ordenDir = dirInicial(BIB.orden[0][0]);

// "15 July 2026" -> 20260715; si falta mes o día cuenta 0; sin año, null
const MESES_ORDEN = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], MESES_ORDEN_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fechaOrden = (txt, anio) => {
  const t = String(txt ?? '').toLowerCase(), a = +t.match(/\d{4}/)?.[0] || anio || null;
  if (!a) return null;
  const mes = t.match(/[a-záéíóú]{3,}/g)?.map(w => MESES_ORDEN.indexOf(w.slice(0, 3)) + 1 || MESES_ORDEN_ES.indexOf(w.slice(0, 3)) + 1).find(Boolean) || 0;
  const iso = t.match(/\d{4}-(\d{2})-(\d{2})/);
  const dia = iso ? +iso[2] : +t.replace(/\d{4}/, '').match(/\b\d{1,2}\b/)?.[0] || 0;
  return a * 10000 + (iso ? +iso[1] : mes) * 100 + dia;
};

document.title = BIB.nombre;
document.documentElement.style.setProperty('--cols', BIB.tema.columnas);
document.documentElement.style.setProperty('--aspecto', BIB.tema.aspecto);

const campoHtml = c => {
  if (c.tipo === 'check') return `<label class="${c.ancho ? 'ancho ' : ''}chk"><input type="checkbox" name="${c.n}"> ${c.et}</label>`;
  if (c.tipo === 'casillas') return `<fieldset class="ancho casillas"><legend>${c.et}</legend><input name="${c.n}" hidden>${c.opciones.map(o => `<label><input type="checkbox" data-para="${c.n}" value="${esc(o)}"> ${esc(o)}</label>`).join('')}</fieldset>`;
  const type = { num: 'number', fecha: 'date', url: 'url' }[c.tipo];
  const control = c.tipo === 'area' ? `<textarea name="${c.n}"${c.rows ? ` rows="${c.rows}"` : ''}${c.ph ? ` placeholder="${esc(c.ph)}"` : ''}></textarea>`
    : c.tipo === 'select' ? `<select name="${c.n}"><option value="">—</option>${c.opciones.map(o => `<option>${o}</option>`).join('')}</select>`
    : `<input name="${c.n}"${type ? ` type="${type}"` : ''}${c.req ? ' required' : ''}${c.sugerencias ? ` list="${c.sugerencias}"` : ''}${c.ph ? ` placeholder="${esc(c.ph)}"` : ''}${c.min != null ? ` min="${c.min}"` : ''}${c.max != null ? ` max="${c.max}"` : ''}${c.step ? ` step="${c.step}"` : ''}>`;
  return `<label${c.ancho ? ' class="ancho"' : ''}>${c.et}${control}</label>`;
};

document.body.insertAdjacentHTML('afterbegin', `
<header>
  <a href="index.html" class="volver" title="Volver al Hub">← Hub</a>
  <h1>${BIB.nombre}</h1>
  <nav id="nav"><a href="${location.pathname}#home" class="on">Home</a><a href="${location.pathname}#graficos">Gráficos</a>${(BIB.navExtra ?? []).map(l => `<a href="${l.href}" class="ext">${l.et}</a>`).join('')}</nav>
  ${BIB.htmlEncabezado ?? ''}
  <button id="nuevo" class="principal">${BIB.textos.agregar}</button>
  <button id="exportar">Exportar JSON</button>
  <button id="importar">Importar JSON</button>
  <button id="guardado">Guardar en archivo</button>
  <input type="file" id="archivo" accept=".json" hidden>
</header>

<div id="home">
<div id="filtros">
  <input id="q" type="search" placeholder="${BIB.textos.buscar}">
  ${BIB.htmlFiltros ?? ''}
  ${BIB.filtros.filter(f => !f.mas).map(f => `<button type="button" class="filtro" id="${f.id}" data-label="${f.et}">${f.et}</button>`).join('\n  ')}
  ${BIB.filtros.some(f => f.mas) ? `<div class="masbox"><button type="button" id="masbtn">Más filtros</button>
    <div id="mas" hidden>${BIB.filtros.filter(f => f.mas).map(f => `<button type="button" class="filtro" id="${f.id}" data-label="${f.et}">${f.et}</button>`).join('')}</div></div>` : ''}
  <select id="orden" hidden>
    ${BIB.orden.map(([v, t]) => `<option value="${v}">${t}</option>`).join('\n    ')}
  </select>
  <div id="ordenbox"><button type="button" id="ordenbtn" aria-haspopup="true" title="Ordenar: apretar el mismo orden otra vez lo invierte"></button>
    <div id="ordenmenu" hidden>${BIB.orden.map(([v, t]) => `<button type="button" data-o="${v}"><span>${t}</span><small></small></button>`).join('')}</div></div>
  <button id="limpiar">Limpiar</button>
  <span id="cuenta"></span>
</div>

<div id="panel" hidden></div>

<main id="grid"></main>

<nav id="pager">
  <button id="ant">Anterior</button>
  <span id="infopag"></span>
  <button id="sig">Siguiente</button>
</nav>
</div>

<section id="graficos" hidden></section>

${BIB.htmlExtra ?? ''}

<dialog id="dlg">
  <textarea id="pegar" placeholder="${esc(BIB.textos.pegar)}"></textarea>
  <form id="f">
    <input type="hidden" name="uid">
    <p id="combinada"></p>
    <p id="modificado" class="modificado"></p>
    ${BIB.campos.map(campoHtml).join('\n    ')}
    <div class="acciones">
      <button type="button" id="borrar">Borrar</button>
      <button type="button" id="cancelar">Cancelar</button>
      <button class="principal">Guardar</button>
    </div>
  </form>
  ${Object.entries(BIB.datalists ?? {}).map(([id, ops]) => `<datalist id="${id}">${ops.map(o => `<option>${o}</option>`).join('')}</datalist>`).join('')}
</dialog>
`);
