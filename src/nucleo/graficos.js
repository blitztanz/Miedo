// Estadísticas: solo lee `items`. BIB.graficos define qué graficar y cómo agrupar.
const GRAF = BIB.graficos;

const G = { dim: '', medida: 'n', minimo: 2, decada: 'abs' };
const L = x => [].concat(x ?? []);
const notas = (ms, k) => ms.map(m => m[k]).filter(x => x != null);
const media = xs => xs.length ? xs.reduce((a, b) => a + b) / xs.length : null;
const num = v => v == null ? '–' : String(+v.toFixed(2));
const color = i => `hsl(${(i * 53 + 20) % 360} 55% 62%)`;
const tono = t => `hsl(${(215 + 187 * t) % 360} 62% ${30 + 24 * t}%)`;

// Treemap: áreas proporcionales a `vals` (de mayor a menor), con casillas casi cuadradas
const squarify = (vals, X, Y, W, H) => {
  const tot = vals.reduce((a, b) => a + b, 0), out = [];
  let areas = vals.map(v => v / tot * W * H), x = X, y = Y, w = W, h = H;
  while (areas.length) {
    const lado = Math.min(w, h), fila = [];
    let peor = Infinity, s = 0;
    for (const a of areas) {
      const t = s + a, r = Math.max(lado * lado * Math.max(...fila, a) / (t * t), t * t / (lado * lado * Math.min(...fila, a)));
      if (fila.length && r > peor) break;
      fila.push(a); s = t; peor = r;
    }
    areas = areas.slice(fila.length);
    const grosor = s / lado;
    let o = 0;
    for (const a of fila) { out.push(w >= h ? [x, y + o, grosor, a / grosor] : [x + o, y, a / grosor, grosor]); o += a / grosor; }
    if (w >= h) { x += grosor; w -= grosor; } else { y += grosor; h -= grosor; }
  }
  return out;
};

function dibujarGraficos() {
  const S = BIB.max, cosas = GRAF.cosas, lista = GRAF.alcance();
  const dims = { ...GRAF.dims(), Década: m => m.anio ? [Math.floor(m.anio / 10) * 10 + 's'] : [] };
  if (!dims[G.dim]) G.dim = Object.keys(dims)[0];
  const card = (cls, t, sub, cuerpo) => `<section class="gr-card ${cls}"><h3>${t}</h3><p class="gr-sub">${sub}</p>${cuerpo}</section>`;
  const vacio = t => `<p class="vacio-g">${t}</p>`;
  const tabs = (set, ops) => `<div class="seg tabs">${ops.map(([v, t]) => `<button type="button" data-set="${set}" data-val="${v}" class="${G[set] === v ? 'on' : ''}">${t}</button>`).join('')}</div>`;

  const ctrl = `<div class="gr-ctrl">
    ${GRAF.segmento ? `<div class="seg">${GRAF.segmento.valores.map(x => `<button type="button" data-seg="${x}" class="${GRAF.segmento.actual() === x ? 'on' : ''}">${x}</button>`).join('')}</div>` : ''}
    <label>Agrupar por <select data-c="dim">${Object.keys(dims).map(d => `<option${d === G.dim ? ' selected' : ''}>${d}</option>`).join('')}</select></label>
    <label>Mínimo de entradas para comparar notas <select data-c="minimo">${[1, 2, 3, 5, 10].map(n => `<option${n === G.minimo ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
  </div>`;
  if (!lista.length) { graficos.innerHTML = ctrl + vacio(`Todavía no hay ${cosas}. Agrega algunas en Home y vuelve aquí.`); return; }

  // Valores del agrupador por entrada, calculados una vez
  const valsDe = new Map(lista.map(m => [m, dims[G.dim](m)]));
  const por = new Map();
  for (const m of lista) for (const v of new Set(valsDe.get(m))) if (v) agregar(por, v, m);
  const filas = [...por].map(([v, ms]) => ({ v, n: ms.length, pub: media(notas(ms, 'comb')), mia: media(notas(ms, 'mia')) }));
  const frec = [...filas].sort((a, b) => b.n - a.n);
  const buenas = filas.filter(f => f.n >= G.minimo && f.pub != null).sort((a, b) => b.pub - a.pub);
  const mias = filas.filter(f => f.n >= G.minimo && f.mia != null).sort((a, b) => b.mia - a.mia);
  const todas = n => notas(lista, n);
  const pubTodas = todas('comb'), miaTodas = todas('mia');

  // cifras
  const anios = lista.map(m => m.anio).filter(Boolean);
  const kpi = (t, v, s) => `<div class="kpi"><small>${t}</small><b>${v}</b><span>${s}</span></div>`;
  const kpis = `<div class="kpis">${[
    kpi(cosas, lista.length, `${filas.length} valores en «${G.dim}»`),
    kpi('Nota pública', `${num(media(pubTodas))} <em>/ ${S}</em>`, `promedio de ${pubTodas.length} con nota`),
    kpi('Mi nota', `${num(media(miaTodas))} <em>/ ${S}</em>`, `promedio de ${miaTodas.length} con nota`),
    kpi(`${G.dim} más frecuente`, frec[0] ? esc(frec[0].v) : '–', frec[0] ? `${frec[0].n} ${cosas}` : ''),
    kpi(`${G.dim} mejor valorado`, buenas[0] ? esc(buenas[0].v) : '–', buenas[0] ? `${num(buenas[0].pub)} de promedio · ${buenas[0].n} ${cosas}` : `ninguno con ${G.minimo}+ entradas`),
    kpi(`Mi favorito en «${G.dim}»`, mias[0] ? esc(mias[0].v) : '–', mias[0] ? `${num(mias[0].mia)} de promedio · ${mias[0].n} ${cosas}` : 'pon notas personales'),
    kpi('Años', anios.length ? `${anios.reduce((a, b) => Math.min(a, b))}–${anios.reduce((a, b) => Math.max(a, b))}` : '–', `${anios.length} con año`)
  ].join('')}</div>`;

  // treemap: tamaño = frecuencia, color = nota pública
  const tm = frec.slice(0, 28), R = tm.length ? squarify(tm.map(f => f.n), 0, 0, 760, 300) : [];
  const pubs = tm.map(f => f.pub).filter(x => x != null), lo0 = Math.min(...pubs), hi0 = Math.max(...pubs);
  const treemap = card('', `Mapa de ${G.dim.toLowerCase()}`, 'El tamaño es cuántas veces aparece; el color, su nota pública promedio.', tm.length ? `
    <svg viewBox="0 0 760 300" class="tm">${tm.map((f, i) => {
      const [x, y, w, h] = R[i], t = f.pub == null ? null : hi0 === lo0 ? .5 : (f.pub - lo0) / (hi0 - lo0);
      return `<g data-tip="${esc(f.v)} · ${f.n} ${cosas} · nota ${num(f.pub)}"><rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" rx="5" fill="${t == null ? 'var(--linea)' : tono(t)}" style="animation-delay:${i * 30}ms"/>${w > 64 && h > 34
        ? `<text x="${x + 8}" y="${y + 20}">${esc(f.v.length > w / 7 ? f.v.slice(0, Math.floor(w / 7) - 1) + '…' : f.v)}</text><text x="${x + 8}" y="${y + 36}" fill-opacity=".7">${f.n}</text>` : ''}</g>`;
    }).join('')}</svg>
    <div class="leyenda"><span>nota baja</span><i style="background:linear-gradient(90deg,${[0, .2, .4, .6, .8, 1].map(tono).join(',')})"></i><span>nota alta</span></div>` : vacio('Sin datos para este agrupador.'));

  // ranking
  const base = { n: frec, pub: buenas, mia: mias }[G.medida].slice(0, 12), val = f => G.medida === 'n' ? f.n : f[G.medida];
  const vmin = Math.min(...base.map(val)), vmax = Math.max(...base.map(val));
  const ranking = card('c5', 'Ranking', G.medida === 'n' ? 'Los que más aparecen en tu biblioteca.' : `Con al menos ${G.minimo} entradas. Las barras comparan entre sí, no parten de cero.`,
    tabs('medida', [['n', 'Más frecuentes'], ['pub', 'Mejor nota pública'], ['mia', 'Mi mejor nota']]) + (base.length ? base.map((f, i) => {
      const w = G.medida === 'n' ? val(f) / vmax * 100 : vmax === vmin ? 100 : 18 + 82 * (val(f) - vmin) / (vmax - vmin);
      return `<div class="barra" data-tip="${esc(f.v)} · ${f.n} ${cosas} · pública ${num(f.pub)} · mía ${num(f.mia)}"><span>${esc(f.v)}</span><div><i style="--w:${w}%;background:${color(i)};animation-delay:${i * 50}ms"></i></div><b>${G.medida === 'n' ? f.n : num(val(f))}</b><small>${G.medida === 'n' ? num(f.pub) : f.n + ' ' + cosas}</small></div>`;
    }).join('') : vacio(G.medida === 'n' ? 'Sin datos.' : `Nada con ${G.minimo}+ entradas y nota. Baja el mínimo o agrega notas.`)));

  // burbujas: mi nota vs nota pública
  const pts = filas.filter(f => f.n >= G.minimo && f.pub != null && f.mia != null).sort((a, b) => b.n - a.n);
  let burbujas = card('c7', 'Tú vs el público', 'Sobre la diagonal los valoras más que el público; debajo, menos. El tamaño es la cantidad.', vacio(`Necesito al menos 3 valores con nota tuya y pública (mínimo ${G.minimo} entradas cada uno). Pon notas personales o baja el mínimo.`));
  if (pts.length >= 3) {
    const step = S / 10, rango = v => [Math.max(0, Math.floor(Math.min(...v) / step) * step - step), Math.min(S, Math.ceil(Math.max(...v) / step) * step + step)];
    const [lx, hx] = rango(pts.map(f => f.pub)), [ly, hy] = rango(pts.map(f => f.mia));
    const sx = v => 60 + (v - lx) / (hx - lx) * 680, sy = v => 370 - (v - ly) / (hy - ly) * 350, rad = f => Math.min(28, 5 + Math.sqrt(f.n) * 2.6);
    const ticks = (a, b) => { const t = []; for (let v = Math.ceil(a / step - 1e-9) * step; v <= b + 1e-9; v += step) t.push(+v.toFixed(2)); return t; };
    const d0 = Math.max(lx, ly), d1 = Math.min(hx, hy), puestas = [];
    const rotulos = pts.slice(0, 14).filter(f => { // solo etiquetas que no tapan a otra
      const x = sx(f.pub) + rad(f) + 4, w = Math.min(f.v.length, 16) * 6.4, y = sy(f.mia);
      if (puestas.some(q => x < q.x + q.w && x + w > q.x && Math.abs(y - q.y) < 13)) return false;
      puestas.push({ x, w, y });
      return true;
    });
    burbujas = card('c7', 'Tú vs el público', 'Sobre la diagonal los valoras más que el público; debajo, menos. El tamaño es la cantidad.', `
      <svg viewBox="0 0 760 420">
        ${ticks(lx, hx).map(t => `<line class="rejilla" x1="${sx(t)}" y1="20" x2="${sx(t)}" y2="370"/><text class="eje" x="${sx(t)}" y="388" text-anchor="middle">${t}</text>`).join('')}
        ${ticks(ly, hy).map(t => `<line class="rejilla" x1="60" y1="${sy(t)}" x2="740" y2="${sy(t)}"/><text class="eje" x="52" y="${sy(t) + 4}" text-anchor="end">${t}</text>`).join('')}
        ${d0 < d1 ? `<line x1="${sx(d0)}" y1="${sy(d0)}" x2="${sx(d1)}" y2="${sy(d1)}" stroke="var(--apagado)" stroke-dasharray="5 5"/>` : ''}
        <text class="eje" x="400" y="412" text-anchor="middle">Nota pública promedio</text><text class="eje" transform="translate(14 200) rotate(-90)" text-anchor="middle">Mi nota promedio</text>
        ${pts.map(f => `<circle data-tip="${esc(f.v)} · ${f.n} ${cosas} · pública ${num(f.pub)} · mía ${num(f.mia)}" cx="${sx(f.pub)}" cy="${sy(f.mia)}" r="${rad(f)}" fill="${f.mia >= f.pub ? 'var(--estrella)' : 'hsl(205 65% 58%)'}" fill-opacity=".72" stroke="var(--tinta)"/>`).join('')}
        ${rotulos.map(f => `<text x="${sx(f.pub) + rad(f) + 4}" y="${sy(f.mia) + 4}">${esc(f.v.length > 16 ? f.v.slice(0, 15) + '…' : f.v)}</text>`).join('')}
      </svg>`);
  }

  // evolución por década (6 más frecuentes)
  const decs = [...new Set(anios.map(a => Math.floor(a / 10) * 10))].sort((a, b) => a - b), top6 = frec.slice(0, 6).map(f => f.v);
  let decadas = card('c7', 'Evolución por década', 'Cómo se reparten los 6 principales a través del tiempo.', vacio(G.dim === 'Década' ? 'Elige otro agrupador (por ejemplo, Género).' : 'Necesito entradas de al menos 2 décadas.'));
  if (decs.length >= 2 && G.dim !== 'Década') {
    const cols = decs.map(d => top6.map(v => lista.filter(m => m.anio && Math.floor(m.anio / 10) * 10 === d && valsDe.get(m).includes(v)).length));
    const alto = G.decada === 'pct' ? 1 : Math.max(...cols.map(c => c.reduce((a, b) => a + b, 0))), bw = 680 / decs.length;
    decadas = card('c7', 'Evolución por década', 'Cómo se reparten los 6 principales a través del tiempo.', tabs('decada', [['abs', 'Cantidad'], ['pct', 'Porcentaje']]) + `
      <div class="leyenda">${top6.map((v, i) => `<span><i class="punto" style="background:${color(i)}"></i>${esc(v)}</span>`).join('')}</div>
      <svg viewBox="0 0 760 300">${decs.map((d, j) => {
        const suma = cols[j].reduce((a, b) => a + b, 0) || 1;
        let y = 260;
        return cols[j].map((c, i) => { const h = c / (G.decada === 'pct' ? suma : 1) / alto * 240; y -= h; return `<rect data-tip="${d}s · ${esc(top6[i])} · ${c}" x="${50 + j * bw + bw * .15}" y="${y}" width="${bw * .7}" height="${Math.max(0, h - 1)}" rx="3" fill="${color(i)}"/>`; }).join('')
          + `<text class="eje" x="${50 + j * bw + bw / 2}" y="282" text-anchor="middle">${d}s</text>`;
      }).join('')}</svg>`);
  }

  // distribución de notas
  const paso = S / 10, ini = Array.from({ length: 10 }, (_, i) => i * paso);
  const contar = notasDe => ini.map((b, i) => notasDe.filter(v => v >= b && (i === 9 ? v <= S : v < b + paso)).length);
  const cp = contar(pubTodas), cm = contar(miaTodas), usados = ini.map((_, i) => i).filter(i => cp[i] || cm[i]);
  let hist = card('c5', 'Distribución de notas', 'Cuántas entradas caen en cada tramo de nota.', vacio('Todavía no hay notas.'));
  if (usados.length) {
    const a = usados[0], z = usados.at(-1), nb = z - a + 1, bw = 680 / nb, ymax = Math.max(...cp, ...cm), cada = Math.ceil(nb / 8);
    hist = card('c5', 'Distribución de notas', 'Cuántas entradas caen en cada tramo de nota.', `
      <div class="leyenda"><span><i class="punto" style="background:var(--estrella)"></i>Pública</span><span><i class="punto" style="background:hsl(205 65% 58%)"></i>Mía</span></div>
      <svg viewBox="0 0 760 300">${ini.slice(a, z + 1).map((b, k) => {
        const i = a + k, h1 = cp[i] / ymax * 230, h2 = cm[i] / ymax * 230, x = 50 + k * bw;
        return `<rect data-tip="${num(b)}–${num(b + paso)} · pública ${cp[i]}" x="${x + bw * .08}" y="${255 - h1}" width="${bw * .4}" height="${h1}" rx="2" fill="var(--estrella)"/>
          <rect data-tip="${num(b)}–${num(b + paso)} · mía ${cm[i]}" x="${x + bw * .5}" y="${255 - h2}" width="${bw * .4}" height="${h2}" rx="2" fill="hsl(205 65% 58%)"/>
          ${k % cada === 0 ? `<text class="eje" x="${x + bw / 2}" y="275" text-anchor="middle">${num(b)}</text>` : ''}`;
      }).join('')}</svg>`);
  }

  // pares de valores que aparecen juntos
  const T = frec.slice(0, 10).map(f => f.v), cel = 46;
  const mat = T.map(() => T.map(() => 0));
  for (const m of lista) {
    const v = valsDe.get(m), hay = [];
    T.forEach((t, i) => v.includes(t) && hay.push(i));
    for (const i of hay) for (const j of hay) mat[i][j]++;
  }
  const fuera = Math.max(0, ...mat.flatMap((r, i) => r.filter((_, j) => j !== i)));
  const calor = card('c6', `${G.dim}s que van juntos`, 'Cuántas entradas comparten cada par (los 10 más frecuentes).', fuera ? `
    <svg viewBox="0 0 700 640">${T.map((a, i) => `<text x="150" y="${130 + i * cel + 26}" text-anchor="end">${esc(a.length > 18 ? a.slice(0, 17) + '…' : a)}</text>
      <text transform="translate(${156 + i * cel + 24} 122) rotate(-45)">${esc(a.length > 18 ? a.slice(0, 17) + '…' : a)}</text>`).join('')}
      ${mat.map((r, i) => r.map((c, j) => `<rect data-tip="${esc(T[i])}${i === j ? '' : ' + ' + esc(T[j])} · ${c}" x="${156 + j * cel}" y="${130 + i * cel}" width="${cel - 3}" height="${cel - 3}" rx="5" fill="${i === j ? 'var(--linea)' : 'var(--estrella)'}" fill-opacity="${i === j ? 1 : c ? .12 + .88 * c / fuera : .04}"/>${c ? `<text x="${156 + j * cel + (cel - 3) / 2}" y="${130 + i * cel + 27}" text-anchor="middle"${i === j ? ' fill-opacity=".55"' : ''}>${c}</text>` : ''}`).join('')).join('')}
    </svg>` : vacio('Aquí cada entrada tiene un solo valor, así que no hay pares. Prueba con Género o Etiqueta.'));

  // donde más difieres del público
  const dif = lista.filter(m => m.mia != null && m.comb != null).map(m => ({ m, d: m.mia - m.comb })).sort((a, b) => b.d - a.d);
  const miniDif = ({ m, d }) => `<div data-tip="${esc(m.titulo)} · tú ${num(m.mia)} · público ${num(m.comb)}"><div class="pp">${m.poster ? `<img referrerpolicy="no-referrer" src="${esc(miniatura(m.poster))}" alt="" loading="lazy" onerror="this.remove()">` : ''}</div><b>${esc(m.titulo)}</b><small>tú ${num(m.mia)} · público ${num(m.comb)}</small></div>`;
  const mas = dif.slice(0, 6).filter(x => x.d > 0), menos = dif.slice(-6).reverse().filter(x => x.d < 0);
  const difs = card('c6', 'Donde más difieres del público', 'Lo que tú valoras mucho más, y lo que valoras mucho menos, que la nota pública.', dif.length ? `
    <p class="sec">Los quieres más que el público</p><div class="dif">${mas.map(miniDif).join('') || vacio('Nada por encima.')}</div>
    <p class="sec">Los quieres menos que el público</p><div class="dif">${menos.map(miniDif).join('') || vacio('Nada por debajo.')}</div>` : vacio('Necesito entradas con nota tuya y nota pública.'));

  graficos.innerHTML = ctrl + kpis + treemap + ranking + burbujas + decadas + hist + calor + difs;
}

// Controles delegados: sobreviven a cada redibujado
graficos.addEventListener('input', ev => {
  const c = ev.target.dataset.c;
  if (c) { G[c] = c === 'minimo' ? +ev.target.value : ev.target.value; dibujarGraficos(); }
});
graficos.addEventListener('click', ev => {
  const b = ev.target.closest('[data-set],[data-seg]');
  if (!b) return;
  if (b.dataset.seg) GRAF.segmento.elegir(b.dataset.seg);
  else G[b.dataset.set] = b.dataset.val;
  dibujarGraficos();
});

const tip = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'tip', hidden: true }));
graficos.addEventListener('mousemove', ev => {
  const t = ev.target.closest('[data-tip]');
  tip.hidden = !t;
  if (t) { tip.textContent = t.dataset.tip; tip.style.left = Math.min(ev.clientX + 14, innerWidth - 300) + 'px'; tip.style.top = ev.clientY + 16 + 'px'; }
});
graficos.addEventListener('mouseleave', () => { tip.hidden = true; });

// Home o Gráficos según el # de la dirección
const enGraficos = () => location.hash === '#graficos';
function ir() {
  const g = enGraficos();
  document.body.classList.toggle('graficos', g);
  home.hidden = g;
  graficos.hidden = !g;
  for (const a of nav.children) if (a.hash) a.classList.toggle('on', (a.hash === '#graficos') === g); // los enlaces a otras páginas no se marcan
  tip.hidden = true;
  if (g) dibujarGraficos();
}
addEventListener('hashchange', ir);
