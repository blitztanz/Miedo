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

  // Huella de un item, sin importar el orden de sus claves
  const huella = m => {
    if (!m) return '';
    const t = JSON.stringify(m, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v);
    let h = 5381;
    for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0;
    return h + ':' + t.length;
  };

  // Une los cambios item por item: base = lo que había en la última sincronización
  const unir = (base, local, remoto) => {
    const L = new Map(local.map(m => [m.id, m])), R = new Map(remoto.map(m => [m.id, m]));
    return [...new Set([...R.keys(), ...L.keys()])].map(id => {
      const l = L.get(id), r = R.get(id), b = base[id] ?? '';
      if (huella(l) === b) return r;
      if (huella(r) === b) return l;
      if (!l || !r) return l || r;
      return (l.mod ?? 0) >= (r.mod ?? 0) ? l : r;
    }).filter(Boolean);
  };

  const estado = (texto, fijo) => {
    let e = document.querySelector('#estadoNube');
    if (!e) {
      document.body.insertAdjacentHTML('beforeend', '<div id="estadoNube" role="status" style="position:fixed;right:12px;top:calc(12px + env(safe-area-inset-top));z-index:50;padding:6px 14px;border-radius:999px;border:1px solid #2c3d43;background:#18252a;color:#ece6d8;font:13px system-ui;pointer-events:none"></div>');
      e = document.querySelector('#estadoNube');
    }
    e.textContent = texto; e.hidden = false;
    clearTimeout(e.espera);
    if (!fijo) e.espera = setTimeout(() => e.hidden = true, 2000);
  };

  const sincronizar = async () => {
    const refresh = localStorage.getItem('nube_sesion');
    if (!refresh) return;
    const token = await entrar('refresh_token', { refresh_token: refresh }).catch(e => {
      if (/^40[013]/.test(e.message)) { localStorage.removeItem('nube_sesion'); location.reload(); }
      throw e;
    });
    const remotas = new Map((await api('/rest/v1/librerias?select=clave,t', null, token)).map(f => [f.clave, f.t]));
    const publicado = location.hostname.endsWith('github.io');
    let recargar = false;
    for (const [clave, nombre] of LIBS) {
      const leer = async () => publicado ? JSON.parse(localStorage.getItem(clave) || 'null') : await leerLibreria(`datos/datos-${nombre}.js`, clave);
      const previo = JSON.parse(localStorage.getItem(clave + '_base') || 'null');
      const tR = remotas.get(clave) ?? 0;
      let local = await leer();
      if (!previo && local && !local.length) local = null;
      if (previo && previo.t === tR && local && local.length === Object.keys(previo.h).length && local.every(m => previo.h[m.id] === huella(m))) continue;
      const remoto = tR ? await api('/rest/v1/rpc/leer_libreria', { p_clave: clave }, token) : [];
      const antes = localStorage.getItem(clave);
      local = await leer();
      if (!previo && local && !local.length) local = null;
      const unido = local ? unir(previo?.h ?? {}, local, remoto) : remoto;
      const cambiaRemoto = unido.length !== remoto.length || unir({}, [], remoto).some((m, i) => huella(m) !== huella(unido[i]));
      const cambiaLocal = !local || unido.length !== local.length || unido.some((m, i) => huella(m) !== huella(local[i]));
      if (cambiaLocal && document.querySelector('dialog[open]')) continue;
      let t = tR;
      if (cambiaRemoto) {
        t = Math.max(Date.now(), tR + 1);
        if (!await api('/rest/v1/rpc/guardar_libreria', { p_clave: clave, p_t: t, p_items: unido }, token)) throw Error('otro equipo guardó antes, reintenta');
      }
      if (localStorage.getItem(clave) !== antes) continue;
      if (cambiaLocal) {
        localStorage.setItem(clave, JSON.stringify(unido));
        localStorage.setItem(clave + '_t', t || Date.now());
      }
      localStorage.setItem(clave + '_base', JSON.stringify({ t, h: Object.fromEntries(unido.map(m => [m.id, huella(m)])) }));
      if (cambiaLocal) {
        recargar = true;
        if (typeof BIB !== 'undefined' && BIB.clave === clave) break;
      }
    }
    if (recargar) location.reload();
  };

  let cola = Promise.resolve();
  window.nube = () => cola = cola.then(async () => {
    if (!localStorage.getItem('nube_sesion')) return;
    estado('Sincronizando…', true);
    await sincronizar();
    estado('Sincronizado ✓');
  }).catch(e => { console.warn('Nube:', e.message); estado(navigator.onLine === false ? 'Sin conexión: cambios pendientes' : 'No se pudo sincronizar', true); });
  globalThis.addEventListener?.('online', () => nube());

  if (!localStorage.getItem('nube_sesion')) {
    document.body.insertAdjacentHTML('beforeend', `<style>
#dNube{width:min(380px,calc(100vw - 32px));padding:36px 28px 28px;border:1px solid #2c3d43;border-radius:14px;background:linear-gradient(180deg,#18252a,#142126);color:#ece6d8;font:15px/1.4 system-ui,sans-serif;text-align:center;color-scheme:dark}
#dNube::backdrop{background:radial-gradient(900px 500px at 50% 0,#1d3138,#111a1e 70%)}
#dNube .ico{width:52px;height:52px;margin:0 auto 14px;display:grid;place-items:center;border-radius:12px;background:#9b8fe82e;color:#9b8fe8;font-size:28px}
#dNube h2{margin:0;font:700 32px/1.1 Newsreader,Georgia,serif}
#dNube .sub{margin:6px 0 24px;color:#8fa1a3;font-size:14px}
#dNube label{display:block;margin:0 0 14px;text-align:left;color:#8fa1a3;font-size:13px}
#dNube input{box-sizing:border-box;width:100%;margin-top:6px;padding:11px 13px;border:1px solid #2c3d43;border-radius:8px;background:#111a1e;color:#ece6d8;font:16px system-ui,sans-serif}
#dNube input:focus{outline:2px solid #e8b04a;outline-offset:1px;border-color:transparent}
#dNube button{width:100%;margin-top:8px;padding:12px;border:0;border-radius:999px;background:#e8b04a;color:#111a1e;font:600 15px system-ui,sans-serif;cursor:pointer}
#dNube button:focus-visible{outline:2px solid #ece6d8;outline-offset:2px}
#dNube button:disabled{opacity:.6;cursor:wait}
#dNube .error{min-height:20px;margin:12px 0 0;color:#ea7a8a;font-size:13px}
</style>
<dialog id="dNube" aria-labelledby="tNube"><form>
<div class="ico" aria-hidden="true">❡</div><h2 id="tNube">Mi biblioteca</h2><p class="sub">Inicia sesión para continuar</p>
<label>Correo<input type="email" name="email" autocomplete="username" required></label>
<label>Contraseña<input type="password" name="password" autocomplete="current-password" required></label>
<button>Entrar</button><p class="error" role="alert"></p>
</form></dialog>`);
    const d = document.querySelector('#dNube'), f = d.querySelector('form');
    d.showModal();
    d.onclose = () => d.showModal();
    d.oncancel = e => e.preventDefault();
    f.onsubmit = async e => {
      e.preventDefault();
      const boton = f.querySelector('button'), error = f.querySelector('.error');
      boton.disabled = true; boton.textContent = 'Entrando…'; error.textContent = '';
      try {
        await entrar('password', { email: f.elements.email.value, password: f.elements.password.value });
        await nube();
        location.reload();
      } catch {
        error.textContent = 'No se pudo entrar. Revisa correo y contraseña.';
        boton.disabled = false; boton.textContent = 'Entrar';
      }
    };
    return;
  }

  const cab = document.querySelector('header.cab');
  if (cab && document.querySelector('#tarjetas')) {
    cab.insertAdjacentHTML('beforeend', '<button class="boton" id="bSync" type="button">Sincronizar</button> <button class="boton" id="bRespaldo" type="button">Respaldar todo</button> <button class="boton" id="bSalir" type="button">Cerrar sesión</button>');
    document.querySelector('#bSync').onclick = () => nube();
    document.querySelector('#bRespaldo').onclick = () => {
      const todo = Object.fromEntries(LIBS.map(([c]) => [c, JSON.parse(localStorage.getItem(c) || '[]')]));
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(todo)], { type: 'application/json' }));
      a.download = `respaldo-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
    };
    document.querySelector('#bSalir').onclick = async () => {
      try { await sincronizar(); } catch { return alert('No se pudo sincronizar: no se cerró la sesión para no perder cambios.'); }
      localStorage.clear();
      location.reload();
    };
  }
  nube();
})();
