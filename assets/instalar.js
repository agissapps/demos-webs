// Botón "Descargar página": guarda todo Agistudio en el dispositivo para verlo sin internet
// y luego ofrece ponerlo en la pantalla de inicio como app.
(() => {
  const caja = document.querySelector("[data-instalar]");
  if (!caja) return;
  if (location.protocol === "file:") { caja.hidden = true; return; }
  const btn = caja.querySelector("button");
  const estado = caja.querySelector("[role=status]");
  const comoApp = () => matchMedia("(display-mode: standalone)").matches;
  let aviso = null, guardada = false, pedida = false;

  if (!("serviceWorker" in navigator)) { btn.hidden = true; return; } // Queda el ZIP

  const yaGuardada = () => {
    // Ya guardada en este dispositivo: se quita toda la sección para no ocupar pantalla.
    guardada = true;
    if (!pedida) { caja.hidden = true; return; }
    // Recién descargada: primero se confirma y luego se quita.
    estado.textContent = "¡Listo! Ya se puede ver sin internet en este dispositivo.";
    setTimeout(() => { caja.hidden = true; }, 8000);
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
    btn.disabled = pedida = true;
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
