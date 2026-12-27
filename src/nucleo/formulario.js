const form = document.querySelector('#f'), campos = form.elements;
// Busca la definición de un campo
const campoDe = nombre => BIB.campos.find(c => c.n === nombre);

pegar.addEventListener('input', () => {
  const dato = BIB.pegar(pegar.value);
  for (const k in dato) campos[k].type === 'checkbox' ? campos[k].checked = !!dato[k] : campos[k].value = dato[k];
  pintarCombinada();
});

nuevo.addEventListener('click', () => { form.reset(); campos.uid.value = ''; pegar.value = ''; borrar.hidden = true; modificado.textContent = ''; pintarCombinada(); dlg.showModal(); inicial = instantanea(); });
cancelar.addEventListener('click', () => dlg.close());

// Indica si el clic fue fuera
const fueraDe = (el, ev) => { const r = el.getBoundingClientRect(); return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom; };
// Cierra un diálogo al clicar fuera
const cerrarFuera = (d, ok = () => true) => {
  let desde = false;
  d.addEventListener('mousedown', ev => { desde = fueraDe(d, ev); });
  d.addEventListener('click', ev => { const fuera = desde && fueraDe(d, ev); desde = false; if (fuera && ok()) d.close(); });
};
// Estado del formulario para detectar cambios
const instantanea = () => [...campos].map(e => e.type === 'checkbox' ? e.checked : e.value).join('\u0001') + pegar.value;
let inicial = '';
cerrarFuera(dlg, () => instantanea() === inicial || confirm('¿Descartar los cambios?'));

// Abre el editor de un item
function abrirEditor(id) {
  const m = db.find(x => x.id === id);
  form.reset(); pegar.value = ''; borrar.hidden = false;
  for (const el of campos) if (el.name) {
    const c = campoDe(el.name);
    if (el.type === 'checkbox') el.checked = !!m[el.name];
    else el.value = c?.filas ? m[el.name].map(f => c.filas.map(k => f[k]).filter(Boolean).join(' | ')).join('\n')
      : Array.isArray(m[el.name]) ? m[el.name].join(sepLista(c).join) : (m[el.name] ?? (el.name === 'uid' ? m.id : ''));
  }
  pintarCombinada();
  modificado.textContent = 'Última modificación: ' + textoMod(m);
  dlg.showModal(); inicial = instantanea();
}

grid.addEventListener('click', ev => {
  const card = ev.target.closest('.card');
  if (card && !BIB.clicTarjeta?.(card)) abrirEditor(+card.dataset.id);
});
grid.addEventListener('keydown', ev => ev.key === 'Enter' && ev.target.click());

// Convierte el formulario en un item
function leerFormulario() {
  const o = {};
  for (const el of campos) {
    if (!el.name) continue;
    const c = campoDe(el.name);
    if (el.type === 'checkbox') { o[el.name] = el.checked; continue; }
    o[el.name] = c?.filas ? el.value.split('\n').map(s => s.split('|').map(x => x.trim())).filter(p => p[0] && p[1]).map(p => Object.fromEntries(c.filas.map((k, i) => [k, p[i] ?? ''])))
      : c?.lista ? el.value.split(sepLista(c).split).map(s => s.trim()).filter(Boolean)
      : c?.tipo === 'num' ? (el.value === '' ? null : +el.value)
      : el.value.trim();
  }
  return o;
}

form.addEventListener('input', ev => {
  const campo = ev.target.dataset.para;
  if (campo) campos[campo].value = [...form.querySelectorAll(`[data-para="${campo}"]:checked`)].map(e => e.value).join(', ');
});

// Muestra la nota combinada
function pintarCombinada() {
  form.querySelectorAll('[data-para]').forEach(e => { e.checked = campos[e.dataset.para].value.split(', ').includes(e.value); });
  const comb = BIB.derivar(leerFormulario()).comb;
  combinada.innerHTML = comb == null ? `Nota combinada: <small>aún sin notas públicas</small>` : `Nota combinada: <b>${+comb.toFixed(2)}</b> <small>de ${BIB.max} · ${BIB.textos.combinada}</small>`;
}
form.addEventListener('input', pintarCombinada);

form.addEventListener('submit', ev => {
  ev.preventDefault();
  const o = leerFormulario();
  o.id = o.uid ? +o.uid : Date.now();
  delete o.uid;
  o.mod = Date.now();
  BIB.alGuardar?.(o);
  const i = db.findIndex(m => m.id === o.id);
  if (i < 0) db.push(o); else db[i] = o;
  dlg.close();
  datosCambiaron();
});

borrar.addEventListener('click', () => {
  if (!confirm(BIB.textos.borrar)) return;
  db.splice(db.findIndex(m => m.id === +campos.uid.value), 1);
  dlg.close();
  datosCambiaron();
});
