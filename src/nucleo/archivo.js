// Copia automática de los datos en un archivo junto al html (File System Access API: Chrome/Edge).
const NOMBRE_ARCHIVO = BIB.archivo;
const llave = 'permiso:' + location.pathname.replace(/[^/]*$/, '');
let manejador = null;

const bd = () => new Promise((ok, mal) => {
  const r = indexedDB.open('mi-biblioteca-carpeta');
  r.onupgradeneeded = () => r.result.createObjectStore('h');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => mal(r.error);
});
const leerManejador = async () => {
  const t = (await bd()).transaction('h');
  return new Promise(ok => { const r = t.objectStore('h').get(llave); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); });
};
const guardarManejador = async h => {
  const t = (await bd()).transaction('h', 'readwrite');
  t.objectStore('h').put(h, llave);
  return new Promise(ok => { t.oncomplete = ok; });
};

function pintarArchivo() {
  guardado.textContent = !manejador ? 'Guardar en archivo' : pendiente ? 'Permitir guardado' : 'Archivo al día ✓';
  guardado.title = !manejador ? 'Elige una vez la carpeta de mi-biblioteca y tus datos se guardarán solos ahí'
    : pendiente ? 'Hay cambios que aún no llegan al archivo: haz clic para dar permiso' : `Guardado en ${manejador.name}/${NOMBRE_ARCHIVO}`;
  guardado.classList.toggle('alerta', !manejador || pendiente);
}

// `pedir` solo funciona justo después de un clic o una tecla
const permiso = async pedir => {
  const o = { mode: 'readwrite' };
  return await manejador.queryPermission(o) === 'granted' || (pedir && await manejador.requestPermission(o) === 'granted');
};

// Reescribe el archivo; si falla, queda pendiente hasta el próximo cambio
async function guardarArchivo(pedir = true) {
  if (!manejador) return;
  try {
    if (!await permiso(pedir)) throw new Error('sin permiso');
    const w = await (await (await manejador.getDirectoryHandle('datos')).getFileHandle(NOMBRE_ARCHIVO.split('/').pop(), { create: true })).createWritable();
    await w.write(`// ${NOMBRE_ARCHIVO}: copia de tus datos. La reescribe la app sola; no la edites a mano.\nconst DATOS = ${JSON.stringify({ t: tiempo, items: db })};\n`);
    await w.close();
    pendiente = false;
  } catch (e) { pendiente = true; }
  pintarArchivo();
}

guardado.addEventListener('click', async () => {
  if (!manejador) {
    let h;
    try { h = await showDirectoryPicker({ id: 'mi-biblioteca', mode: 'readwrite' }); } catch { return; }
    const pagina = 'index.html';
    try { await h.getFileHandle(pagina); } catch { return alert(`Esa no es la carpeta: elige la que contiene ${pagina}.`); }
    manejador = h;
    await guardarManejador(h);
    pendiente = true;
  }
  await guardarArchivo(true);
});

(async () => {
  if (!window.showDirectoryPicker) { guardado.hidden = true; return; } // Firefox/Safari: solo queda localStorage
  try { const m = await leerManejador(); manejador ||= m; if (manejador && pendiente) await guardarArchivo(false); } catch (e) { }
  pintarArchivo();
})();
