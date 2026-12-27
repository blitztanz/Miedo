// Conecta búsqueda, orden y paginación, y arranca.
const refrescar = () => { pagina = 1; dibujar(); };

let espera;
q.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(refrescar, 150); });
orden.addEventListener('input', refrescar);

const pintarOrdenMenu = () => {
  const k = orden.value, etiqueta = BIB.orden.find(([v]) => v === k)[1];
  ordenbtn.textContent = `${etiqueta} ${ordenDir === 'asc' ? '↑' : '↓'}`;
  ordenbtn.title = `${etiqueta}: ${pistaOrden(k, ordenDir)} · apretar el mismo orden otra vez lo invierte`;
  ordenmenu.querySelectorAll('[data-o]').forEach(b => {
    const on = b.dataset.o === k;
    b.classList.toggle('on', on);
    b.querySelector('small').textContent = on ? `${ordenDir === 'asc' ? '↑' : '↓'} ${pistaOrden(k, ordenDir)}` : '';
  });
};
ordenbtn.addEventListener('click', () => { ordenmenu.hidden = !ordenmenu.hidden; ordenbtn.setAttribute('aria-expanded', !ordenmenu.hidden); });
ordenmenu.addEventListener('click', ev => {
  const b = ev.target.closest('[data-o]');
  if (!b) return;
  if (b.dataset.o === orden.value) ordenDir = ordenDir === 'asc' ? 'desc' : 'asc';
  else { orden.value = b.dataset.o; ordenDir = dirInicial(b.dataset.o); }
  pintarOrdenMenu();
  orden.dispatchEvent(new Event('input'));
});
document.addEventListener('click', ev => { if (!ordenmenu.hidden && !ev.target.closest('#ordenbox')) ordenmenu.hidden = true; });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') ordenmenu.hidden = true; });
pintarOrdenMenu();

// Cambiar de página no sube la pantalla
ant.addEventListener('click', () => { pagina--; dibujar(); });
sig.addEventListener('click', () => { pagina++; dibujar(); });
infopag.addEventListener('click', e => {
  const b = e.target.closest('[data-p]');
  if (!b) return;
  pagina = +b.dataset.p;
  dibujar();
  infopag.querySelector('.on')?.focus({ preventScroll: true }); // dibujar() rehace los botones: se devuelve el foco
});

limpiar.addEventListener('click', () => { limpiarFiltros(); cerrar(); refrescar(); });

const busqueda = new URLSearchParams(location.search).get('q'); // ?q= lo usa la revisión del hub
if (busqueda) q.value = busqueda;

BIB.alIniciar?.();
datosCambiaron(false);
ir();
