// Lee una librería (archivo o navegador)
const leerLibreria = async (archivo, clave) => {
  const guardado = await new Promise(ok => {
    const f = document.createElement('iframe');
    const fin = v => { f.remove(); ok(v); };
    f.hidden = true;
    f.onload = () => { try { fin(f.contentWindow.eval('typeof DATOS!=="undefined"?DATOS:null')); } catch { fin(null); } };
    f.srcdoc = `<script src="${archivo}"><\/script>`;
    document.body.append(f);
    setTimeout(() => f.isConnected && fin(null), 4000);
  });
  let local = [], t = 0;
  try { local = JSON.parse(localStorage.getItem(clave) || '[]'); t = +localStorage.getItem(clave + '_t') || 0; } catch {}
  return guardado && guardado.t >= t ? guardado.items : Array.isArray(local) ? local : [];
};
