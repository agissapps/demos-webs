// App de Agistudio: guarda todas las páginas para verlas sin internet.
// Solo se activa cuando alguien instala Agistudio como app (ver assets/guardar-app.js).
importScripts("sw-archivos.js");
const CACHE = "agistudio-" + self.VERSION;
const base = self.registration.scope;

async function avisar(datos) {
  for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(datos);
}

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const total = self.ARCHIVOS.length;
    let hechos = 0;
    const cola = [...self.ARCHIVOS];
    const trabajador = async () => {
      while (cola.length) {
        const ruta = cola.shift();
        const url = new URL(ruta, base).href;
        const viejo = await caches.match(url);
        // Reutiliza lo ya guardado de versiones anteriores sólo si no cambió (se revisa con la red).
        const res = await fetch(url, { cache: "no-cache" }).catch(() => viejo);
        if (!res || !res.ok) throw new Error("No se pudo guardar " + ruta);
        await cache.put(url, res);
        avisar({ tipo: "progreso", hechos: ++hechos, total });
      }
    };
    await Promise.all(Array.from({ length: 6 }, trabajador));
    await self.skipWaiting();
  })().catch(async (err) => { await caches.delete(CACHE); avisar({ tipo: "error", mensaje: String(err.message || err) }); throw err; }));
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("agistudio-") && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
    avisar({ tipo: "listo" });
  })());
});

async function desdeCache(req) {
  const cache = await caches.open(CACHE);
  return (await cache.match(req, { ignoreSearch: true })) ||
         (req.mode === "navigate" && !new URL(req.url).pathname.endsWith("/") ? cache.match(req.url.split(/[?#]/)[0] + "/") : undefined);
}

// Los videos piden pedazos (Range); se arman desde el archivo guardado.
async function pedazo(req, res) {
  const m = /bytes=(\d+)-(\d*)/.exec(req.headers.get("range") || "");
  if (!m) return res;
  const blob = await res.blob();
  const ini = Number(m[1]), fin = m[2] ? Number(m[2]) : blob.size - 1;
  return new Response(blob.slice(ini, fin + 1), {
    status: 206,
    headers: { "Content-Type": res.headers.get("Content-Type") || "video/mp4", "Content-Range": `bytes ${ini}-${fin}/${blob.size}`, "Content-Length": String(fin - ini + 1), "Accept-Ranges": "bytes" },
  });
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(base)) return;
  if (req.mode === "navigate") {
    // Páginas: con internet se ve lo más nuevo; sin internet, o si la señal tarda más de 3 segundos, lo guardado.
    const red = fetch(req);
    const prisa = new Promise((_, no) => setTimeout(no, 3000));
    e.respondWith(Promise.race([red, prisa]).catch(async () => (await desdeCache(req)) || red.catch(() => Response.error())));
    return;
  }
  e.respondWith((async () => {
    const guardado = await desdeCache(req);
    if (guardado) return req.headers.has("range") ? pedazo(req, guardado) : guardado;
    return fetch(req);
  })());
});
