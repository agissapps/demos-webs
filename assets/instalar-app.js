// Botón "Instalar aplicación": guarda todo Agistudio en el dispositivo y lo pone como app
// (icono en el escritorio o en la pantalla de inicio) para usarlo completo sin internet.
// El botón sólo aparece mientras no esté instalada; dentro de la app no sale.
(() => {
  const caja = document.querySelector("[data-instalar]");
  if (!caja || location.protocol === "file:" || !("serviceWorker" in navigator)) return;
  const btn = caja.querySelector("button");
  const estado = caja.querySelector("[role=status]");
  const comoApp = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  const esApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  const MARCA = "agistudio-instalada";
  const recordar = (si) => { try { if (si) localStorage.setItem(MARCA, "1"); else localStorage.removeItem(MARCA); } catch { /* sin memoria */ } };
  const recordada = () => { try { return localStorage.getItem(MARCA) === "1"; } catch { return false; } };

  let aviso = null;                          // permiso del navegador para instalar
  let instalada = comoApp || recordada();
  let guardada = false, guardando = false;

  const decir = (texto) => { estado.textContent = texto; };
  const despedir = (texto) => { btn.hidden = true; decir(texto); setTimeout(() => { caja.hidden = true; }, 7000); };

  const guardar = async () => {
    if (guardada || guardando) return;
    guardando = btn.disabled = true;
    decir("Preparando…");
    try {
      const reg = await navigator.serviceWorker.register("sw.js", { scope: "./" });
      if (guardando && reg.active && !reg.installing && !reg.waiting) quedoGuardada();
    } catch { fallo(); }
  };
  const fallo = () => {
    guardando = btn.disabled = false;
    btn.hidden = caja.hidden = false;
    decir("No se pudo guardar todo. Revisa tu internet y toca el botón otra vez.");
  };
  const quedoGuardada = () => {
    const recien = guardando;
    guardada = true; guardando = btn.disabled = false;
    if (!recien) return;
    if (instalada) despedir("¡Listo! Ya funciona completa sin internet.");
    else decir("Ya quedó guardada. Toca «Instalar aplicación» para ponerla en tu pantalla.");
  };

  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    aviso = e;
    // El navegador sólo avisa si no está instalada (por ejemplo, si la desinstalaron).
    if (!comoApp) { instalada = false; recordar(false); btn.hidden = caja.hidden = false; }
  });
  addEventListener("appinstalled", () => {
    instalada = true; recordar(true);
    if (guardada) despedir("¡Listo! Ya está instalada y funciona sin internet.");
    else { btn.hidden = true; guardar(); }
  });

  navigator.serviceWorker.addEventListener("message", ({ data }) => {
    if (data.tipo === "listo") quedoGuardada();
    if (!guardando) return;                  // las actualizaciones de fondo no molestan
    if (data.tipo === "progreso") decir(`Guardando todo… ${Math.round((data.hechos / data.total) * 100)}%. No cierres esta ventana.`);
    if (data.tipo === "error") fallo();
  });

  btn.addEventListener("click", async () => {
    if (esApple) { decir("Toca Compartir y elige «Agregar a inicio». Luego abre la app una vez con internet para que se guarde."); return; }
    if (aviso) {
      const a = aviso;
      aviso = null;
      guardar();
      a.prompt();
      return;
    }
    if (!guardada) { guardar(); return; }
    decir("Abre el menú ⋮ del navegador y elige «Instalar» o «Agregar a pantalla principal».");
  });

  navigator.serviceWorker.getRegistration().then((reg) => {
    if (reg?.active) { guardada = true; reg.update().catch(() => {}); }
    if (comoApp) {
      recordar(true);
      // Primera vez que se abre la app sin haberse guardado: se guarda sola.
      if (!guardada) { btn.hidden = true; caja.hidden = false; guardar(); }
      return;
    }
    if (!instalada) caja.hidden = false;
  });
})();
