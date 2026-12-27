// Sincroniza cada librería con Supabase: gana la versión con la fecha (t) más nueva.
(() => {
  const LIBS = [['anime', 'anime'], ['peliculas', 'cine'], ['albumes', 'musica'], ['juegos', 'juegos'], ['libros', 'libros'], ['sakuga', 'sakuga'], ['artistas', 'artistas']];
  if (!NUBE_URL || !NUBE_KEY) return;

  const api = async (ruta, cuerpo, token) => {
    const r = await fetch(NUBE_URL + ruta, {
      method: cuerpo ? 'POST' : 'GET',
      headers: { apikey: NUBE_KEY, 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
      body: cuerpo && JSON.stringify(cuerpo)
    });
    if (!r.ok) throw Error(r.status + ' ' + await r.text());
    const texto = await r.text();
    return texto ? JSON.parse(texto) : null;
  };
  const entrar = async (tipo, cuerpo) => {
    const s = await api('/auth/v1/token?grant_type=' + tipo, cuerpo);
    localStorage.setItem('nube_sesion', s.refresh_token);
    return s.access_token;
  };

  const sincronizar = async () => {
    const refresh = localStorage.getItem('nube_sesion');
    if (!refresh) return;
    const token = await entrar('refresh_token', { refresh_token: refresh }).catch(e => {
      if (/^40[013]/.test(e.message)) { localStorage.removeItem('nube_sesion'); location.reload(); }
      throw e;
    });
    const remoto = new Map((await api('/rest/v1/librerias?select=clave,t', null, token)).map(f => [f.clave, f.t]));
    let bajado = false;
    for (const [clave, nombre] of LIBS) {
      const archivo = `datos/datos-${nombre}.js`;
      const tRemoto = remoto.get(clave) ?? 0;
      let tLocal = +localStorage.getItem(clave + '_t') || 0;
      // La copia del repositorio también cuenta como versión local
      // Solo los primeros bytes: ahí está la fecha, no hace falta bajar todo el archivo
      const texto = await (await fetch(archivo, { headers: { Range: 'bytes=0-200' } })).text();
      const tArchivo = +(texto.match(/"t":(\d+)/)?.[1] ?? 0);
      if (tRemoto > Math.max(tLocal, tArchivo)) {
        const bajados = await api('/rest/v1/rpc/leer_libreria', { p_clave: clave }, token);
        localStorage.setItem(clave, JSON.stringify(bajados));
        localStorage.setItem(clave + '_t', tRemoto);
        bajado = true;
      } else if (Math.max(tLocal, tArchivo) > tRemoto) {
        const items = await leerLibreria(archivo, clave);
        if (items.length) await api('/rest/v1/rpc/guardar_libreria', { p_clave: clave, p_t: Math.max(tLocal, tArchivo), p_items: items }, token);
      }
    }
    if (bajado && !document.querySelector('dialog[open]')) location.reload();
  };

  // Las sincronizaciones van en fila para no pisarse
  let cola = Promise.resolve();
  window.nube = () => cola = cola.then(sincronizar).catch(e => console.warn('Nube:', e.message));

  // Sin sesión no se usa la app: el diálogo tapa todo y no se puede cerrar
  if (!localStorage.getItem('nube_sesion')) {
    document.body.insertAdjacentHTML('beforeend', `<style>#dNube::backdrop{background:#111a1e}</style>
<dialog id="dNube"><form><h2>Mi biblioteca</h2><p><input type="email" name="email" placeholder="Correo" autocomplete="username" required></p><p><input type="password" name="password" placeholder="Contraseña" autocomplete="current-password" required></p><button>Entrar</button></form></dialog>`);
    const d = document.querySelector('#dNube'), f = d.querySelector('form');
    d.showModal();
    d.onclose = () => d.showModal();
    d.oncancel = e => e.preventDefault();
    f.onsubmit = async e => {
      e.preventDefault();
      try {
        await entrar('password', { email: f.elements.email.value, password: f.elements.password.value });
        await nube();
        location.reload();
      } catch { alert('No se pudo entrar. Revisa correo y contraseña.'); }
    };
    return;
  }

  // En la portada: sincronizar y salir (salir borra los datos de este dispositivo)
  const cab = document.querySelector('header.cab');
  if (cab && document.querySelector('#tarjetas')) {
    cab.insertAdjacentHTML('beforeend', '<button class="boton" id="bSync" type="button">Sincronizar</button> <button class="boton" id="bSalir" type="button">Cerrar sesión</button>');
    document.querySelector('#bSync').onclick = () => nube();
    document.querySelector('#bSalir').onclick = async () => {
      try { await sincronizar(); } catch { return alert('No se pudo sincronizar: no se cerró la sesión para no perder cambios.'); }
      localStorage.clear();
      location.reload();
    };
  }
  nube();
})();
