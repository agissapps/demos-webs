// Botón "Instalar app": guarda todo Agistudio en el dispositivo para verlo sin internet
// y luego ofrece ponerlo en la pantalla de inicio como app.
(() => {
  const caja = document.querySelector("[data-instalar]");
  if (!caja) return;
  if (location.protocol === "file:") { caja.hidden = true; return; }
  const btn = caja.querySelector("button");
  const estado = caja.querySelector("[role=status]");
  const comoApp = () => matchMedia("(display-mode: standalone)").matches;
  let aviso = null, guardada = false;

  if (!("serviceWorker" in navigator)) { btn.hidden = true; estado.textContent = "Este navegador no permite guardarla. Ábrela en Chrome."; return; }

  const yaGuardada = () => {
    guardada = true; btn.disabled = false;
    caja.querySelectorAll(".descarga, .explica").forEach((el) => { el.hidden = true; });
    if (comoApp()) { btn.hidden = true; estado.textContent = "Lista para verse sin internet."; return; }
    btn.textContent = "Poner en mi pantalla de inicio";
    estado.textContent = "¡Listo! Ya se puede ver sin internet en este dispositivo.";
  };

  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); aviso = e; });
  addEventListener("appinstalled", () => { btn.hidden = true; estado.textContent = "Listo: Agistudio ya está en tu pantalla de inicio. Ábrela desde ahí, con o sin internet."; });

  navigator.serviceWorker.addEventListener("message", ({ data }) => {
    if (data.tipo === "progreso") estado.textContent = `Guardando páginas y fotos… ${Math.round((data.hechos / data.total) * 100)}%`;
    if (data.tipo === "error") { btn.disabled = false; estado.textContent = "No se pudo guardar todo. Revisa tu internet e inténtalo de nuevo."; }
    if (data.tipo === "listo") yaGuardada();
  });

  navigator.serviceWorker.getRegistration().then((reg) => { if (reg?.active) { yaGuardada(); reg.update(); } });

  btn.addEventListener("click", async () => {
    if (guardada) {
      if (aviso) { aviso.prompt(); aviso = null; }
      else estado.textContent = "Abre el menú ⋮ de Chrome y elige “Instalar app” o “Agregar a pantalla principal”.";
      return;
    }
    btn.disabled = true;
    estado.textContent = "Preparando…";
    try {
      const reg = await navigator.serviceWorker.register("sw.js", { scope: "./" });
      if (reg.active && !reg.installing && !reg.waiting) yaGuardada();
    } catch {
      btn.disabled = false;
      estado.textContent = "No se pudo guardar. Revisa tu internet e inténtalo de nuevo.";
    }
  });
})();
