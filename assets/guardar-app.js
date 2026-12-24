// Agistudio como app: si alguien la instala desde el menú del navegador (⋮ → Instalar, o Compartir →
// Agregar a inicio), la primera vez que la abre se guarda sola para usarse completa sin internet.
// En la página normal no se muestra nada.
(() => {
  if (location.protocol === "file:" || !("serviceWorker" in navigator)) return;
  const sw = navigator.serviceWorker;
  const comoApp = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;

  // Sin el anuncio automático de "Instalar" de Chrome para los visitantes.
  addEventListener("beforeinstallprompt", (e) => e.preventDefault());

  const aviso = document.createElement("p");
  aviso.className = "aviso-app";
  aviso.setAttribute("role", "status");
  let guardando = false;
  const terminar = (texto) => { guardando = false; aviso.textContent = texto; setTimeout(() => aviso.remove(), 9000); };
  const fallo = () => terminar("No se pudo guardar todo. Cierra la app y ábrela otra vez con internet.");

  sw.addEventListener("message", ({ data }) => {
    if (!guardando) return;                  // las actualizaciones de fondo no molestan
    if (data.tipo === "progreso") aviso.textContent = `Guardando todo… ${Math.round((data.hechos / data.total) * 100)}%. No cierres la app.`;
    if (data.tipo === "error") fallo();
    if (data.tipo === "listo") terminar("¡Listo! Ya funciona completa sin internet.");
  });

  sw.getRegistration().then(async (reg) => {
    if (reg?.active) { reg.update().catch(() => {}); return; }
    if (!comoApp) return;
    guardando = true;
    document.body.append(aviso);
    aviso.textContent = "Preparando la app…";
    try { await sw.register("sw.js", { scope: "./" }); } catch { fallo(); }
  });
})();
