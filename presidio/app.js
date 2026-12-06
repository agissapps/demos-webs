// Eventos Presidio
const WHATSAPP = '526691550358'; // 669 155 0358
const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Envuelve un cambio de pantalla en una View Transition si el navegador la soporta
function transicion(cambio) {
  if (!document.startViewTransition || sinMovimiento) { cambio(); return Promise.resolve(); }
  return document.startViewTransition(cambio).finished;
}

// ---------- Barra: se vuelve sólida al salir de la portada ----------
const barra = document.querySelector('.barra');
const portada = document.querySelector('.portada');
const revisarBarra = () => barra.classList.toggle('solida', scrollY > portada.offsetHeight - 90);
addEventListener('scroll', revisarBarra, { passive: true });
revisarBarra();

// ---------- Portada: fotos que cambian solas ----------
{
  const fotos = [...document.querySelectorAll('.portada-fotos img')];
  const puntos = [...document.querySelectorAll('.portada-puntos button')];
  const pie = document.getElementById('pie-foto');
  const boton = document.getElementById('pausa-portada');
  const pies = ['El patio central', 'La fachada de Casa García', 'Atardecer en las terrazas', 'El Salón de Cristal', 'Cena bajo las luces del patio', 'Las terrazas de noche'];
  let actual = 0;
  let reloj = null;
  let pausada = sinMovimiento;

  const mostrar = (i) => {
    actual = (i + fotos.length) % fotos.length;
    fotos.forEach((f, n) => f.classList.toggle('activa', n === actual));
    puntos.forEach((p, n) => p.setAttribute('aria-pressed', n === actual));
    pie.textContent = pies[actual];
  };
  const arrancar = () => {
    clearInterval(reloj);
    if (!pausada) reloj = setInterval(() => mostrar(actual + 1), 6500);
  };

  puntos.forEach((p, i) => p.addEventListener('click', () => { mostrar(i); arrancar(); }));
  boton.setAttribute('aria-pressed', pausada);
  boton.addEventListener('click', () => {
    pausada = !pausada;
    boton.setAttribute('aria-pressed', pausada);
    boton.setAttribute('aria-label', pausada ? 'Reanudar fotos' : 'Pausar fotos');
    arrancar();
  });
  document.addEventListener('visibilitychange', () => (document.hidden ? clearInterval(reloj) : arrancar()));
  arrancar();
}

// ---------- Recorre la casa: pestañas ----------
{
  const tabs = [...document.querySelectorAll('.pestanas [role="tab"]')];
  const paneles = [...document.querySelectorAll('.panel')];
  const fondos = [...document.querySelectorAll('.casa-fondo img')];

  const detenerVideos = () => document.querySelectorAll('.escena-video').forEach((v) => v.pause());

  const elegir = (tab, enfocar) => {
    if (tab.getAttribute('aria-selected') === 'true') return;
    detenerVideos();
    fondos.forEach((f, i) => f.classList.toggle('activo', tabs[i] === tab));
    transicion(() => {
      tabs.forEach((t, i) => {
        const si = t === tab;
        t.setAttribute('aria-selected', si);
        t.tabIndex = si ? 0 : -1;
        paneles[i].hidden = !si;
      });
    });
    if (enfocar) tab.focus();
    tab.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' });
  };

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => elegir(t));
    t.addEventListener('keydown', (e) => {
      const mover = { ArrowRight: 1, ArrowLeft: -1, Home: -i, End: tabs.length - 1 - i }[e.key];
      if (mover === undefined) return;
      e.preventDefault();
      elegir(tabs[(i + mover + tabs.length) % tabs.length], true);
    });
  });

  // Miniaturas: cambian la foto grande (o muestran el video) y la foto chica,
  // que siempre es del mismo evento que la grande.
  // La foto nueva se carga ANTES de animar, para que entre de golpe y sin parpadeo.
  const precargar = (src) => new Promise((listo) => {
    if (!src) { listo(); return; }
    const img = new Image();
    img.decoding = 'async';
    img.onload = img.onerror = listo;
    img.src = src;
  });

  document.querySelectorAll('.miniaturas').forEach((lista) => {
    const panel = lista.closest('.panel');
    const foto = panel.querySelector('.escena-foto');
    const video = panel.querySelector('.escena-video');
    const detalle = panel.querySelector('.capa-detalle');
    const botones = [...lista.querySelectorAll('button')];
    const raiz = document.documentElement;
    let turno = 0;

    // Sin View Transitions (Firefox, navegadores viejos) las fotos entran con su propia animación
    const animarAMano = () => {
      if (sinMovimiento) return;
      [foto, detalle].forEach((el) => {
        if (!el || el.hidden) return;
        el.classList.remove('entra');
        void el.offsetWidth;
        el.classList.add('entra');
        el.addEventListener('animationend', () => el.classList.remove('entra'), { once: true });
      });
    };

    botones.forEach((b) => b.addEventListener('click', async () => {
      if (b.getAttribute('aria-pressed') === 'true') return;
      // El dedo recibe respuesta de inmediato, aunque la foto todavía no esté cargada
      botones.forEach((o) => o.setAttribute('aria-pressed', o === b));
      const mio = ++turno;
      await Promise.all([precargar(b.dataset.src), precargar(b.dataset.detalle)]);
      if (mio !== turno) return; // tocaron otra miniatura mientras cargaba

      const conTransicion = !!document.startViewTransition && !sinMovimiento;
      raiz.dataset.cambio = 'miniatura';
      transicion(() => {
        // El video no tiene foto de detalle: mientras se ve, la foto chica se esconde
        if (detalle) {
          detalle.hidden = !b.dataset.detalle;
          if (b.dataset.detalle) {
            detalle.src = b.dataset.detalle;
            detalle.alt = b.dataset.detalleAlt;
          }
        }
        if (b.dataset.video && video) {
          if (!video.src) video.src = b.dataset.video;
          foto.hidden = true;
          video.hidden = false;
          video.setAttribute('aria-label', 'Video del patio montado para un evento');
        } else {
          video?.pause();
          if (video) video.hidden = true;
          foto.hidden = false;
          foto.src = b.dataset.src;
          foto.alt = b.dataset.alt;
        }
        if (!conTransicion) animarAMano();
      }).catch(() => {}).then(() => {
        delete raiz.dataset.cambio;
        if (b.dataset.video && video) {
          if (sinMovimiento) video.controls = true;
          else video.play().catch(() => { video.controls = true; });
        }
      });
    }));
  });
}

// ---------- Celebraciones: paneles que se expanden, cada uno con tres fotos que se deslizan ----------
{
  const items = [...document.querySelectorAll('.acordeon li')];

  // Carrusel de cada panel: el deslizamiento es el scroll nativo (con snap);
  // las flechas y los puntos solo mandan a una foto, y el estado se toma de dónde quedó el scroll.
  const reiniciar = new Map(items.map((li) => {
    const pista = li.querySelector('.acordeon-fotos');
    const fotos = [...pista.children];
    const total = fotos.length;
    const estado = li.querySelector('[role="status"]');
    let asentada = 0;     // foto en la que se detuvo
    let destino = null;   // foto a la que va mientras se desliza por una flecha o un punto
    let cuadro = false;

    const cercana = () => Math.round(pista.scrollLeft / pista.clientWidth);
    const marcar = (i) => puntos.forEach((p, j) => p.setAttribute('aria-current', j === i));
    const ir = (i) => {
      const meta = (i + total) % total;
      if (Math.abs(pista.scrollLeft - meta * pista.clientWidth) < 2) return;
      destino = meta;
      marcar(meta);
      pista.scrollTo({ left: meta * pista.clientWidth });
    };
    const puntos = fotos.map((f, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'acordeon-punto';
      b.setAttribute('aria-label', `Ver foto ${i + 1} de ${total}`);
      b.addEventListener('click', () => ir(i));
      li.querySelector('.acordeon-puntos').append(b);
      return b;
    });
    // Al final, "siguiente" regresa a la primera (y "anterior" desde la primera va a la última)
    li.querySelectorAll('.acordeon-flecha').forEach((b) => b.addEventListener('click', () => {
      ir((destino ?? cercana()) + Number(b.dataset.paso));
    }));

    // Los puntos siguen al dedo mientras desliza
    pista.addEventListener('scroll', () => {
      if (destino !== null || cuadro) return;
      cuadro = true;
      requestAnimationFrame(() => { cuadro = false; marcar(cercana()); });
    });
    // Cuando se detiene: se anuncia la foto (solo si cambió)
    const asentar = () => {
      destino = null;
      const i = cercana();
      marcar(i);
      if (i !== asentada) {
        asentada = i;
        estado.textContent = `Foto ${i + 1} de ${total}`;
      }
    };
    if ('onscrollend' in window) pista.addEventListener('scrollend', asentar);
    else {
      let espera;
      pista.addEventListener('scroll', () => { clearTimeout(espera); espera = setTimeout(asentar, 150); });
    }
    marcar(0);

    // Al cerrarse el panel vuelve a la primera foto, sin anunciarlo
    return [li, () => {
      destino = null;
      asentada = 0;
      estado.textContent = '';
      marcar(0);
      pista.scrollTo({ left: 0, behavior: 'instant' });
    }];
  }));

  const abrir = (li) => items.forEach((o) => {
    const cerrando = o !== li && o.classList.contains('abierto');
    o.classList.toggle('abierto', o === li);
    o.querySelector('.acordeon-abrir').setAttribute('aria-expanded', o === li);
    if (cerrando) reiniciar.get(o)();
  });
  const conPuntero = matchMedia('(hover: hover) and (pointer: fine)').matches;
  items.forEach((li) => {
    li.querySelector('.acordeon-abrir').addEventListener('click', () => abrir(li));
    // En modo edición solo se abren con clic, para no cerrar el texto que se está escribiendo
    if (conPuntero) li.addEventListener('mouseenter', () => {
      if (!document.documentElement.classList.contains('editando')) abrir(li);
    });
  });
}

// ---------- Momentos: tira infinita que también se arrastra ----------
// Avanza sola; con el dedo o el mouse se puede mover hacia cualquier lado,
// y al soltarla sigue con el impulso y luego retoma su paso sola.
{
  const seccion = document.querySelector('.momentos');
  const pista = seccion.querySelector('.momentos-pista');
  const tira = seccion.querySelector('.momentos-tira');
  const boton = document.getElementById('pausa-tira');
  boton.addEventListener('click', () => {
    const pausada = seccion.classList.toggle('pausada');
    boton.setAttribute('aria-pressed', pausada);
    boton.setAttribute('aria-label', pausada ? 'Reanudar fotos en movimiento' : 'Pausar fotos en movimiento');
  });

  // Con movimiento reducido la tira se queda quieta y se recorre con el scroll normal
  if (!sinMovimiento) {
    const cuantas = tira.children.length;
    // Duplicamos las fotos para que la tira dé la vuelta sin cortes
    [...tira.children].forEach((li) => {
      const copia = li.cloneNode(true);
      copia.setAttribute('aria-hidden', 'true');
      copia.querySelector('img').alt = '';
      tira.append(copia);
    });
    seccion.classList.add('arrastrable');

    let vuelta = 1;       // ancho de un juego de fotos: al recorrerlo, la tira se ve igual que al inicio
    let crucero = 0;      // velocidad sola, en px por ms
    let paso = 0;         // velocidad sola en este momento (arranca y frena suave)
    let impulso = 0;      // velocidad que deja el dedo al soltar
    let x = 0;            // cuánto se ha recorrido
    let tomada = false;   // el dedo o el mouse la está sosteniendo
    let reanudar = 0;     // a partir de cuándo vuelve a moverse sola
    let previo = 0, corriendo = false, visible = false;
    let inicioX = 0, ultimoX = 0, ultimoT = 0;

    const pintar = () => {
      x = ((x % vuelta) + vuelta) % vuelta;
      tira.style.translate = `${-x}px 0`;
    };
    const medir = () => {
      vuelta = tira.children[cuantas].offsetLeft - tira.children[0].offsetLeft || 1;
      crucero = tira.offsetHeight / 10000; // una décima de su alto por segundo
      pintar();
    };

    const cuadro = (t) => {
      // Tope para que, al volver de otra pestaña, no dé un salto
      const dt = Math.max(0, Math.min(t - previo, 250));
      previo = t;
      if (!tomada) {
        if (Math.abs(impulso) > .01) {
          // Sigue con el impulso del dedo y se va frenando
          x += impulso * dt;
          impulso *= .95 ** (dt / 16);
          reanudar = Math.max(reanudar, t + 500);
        } else {
          impulso = 0;
          const meta = seccion.classList.contains('pausada') || t < reanudar ? 0 : crucero;
          paso += (meta - paso) * Math.min(1, dt / 600);
          x += paso * dt;
        }
        pintar();
      }
      if (visible) requestAnimationFrame(cuadro);
      else corriendo = false;
    };
    // Solo se anima mientras la sección está en pantalla
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !corriendo) {
        corriendo = true;
        previo = performance.now();
        requestAnimationFrame(cuadro);
      }
    }).observe(seccion);
    new ResizeObserver(medir).observe(tira);

    // Arrastre horizontal; en vertical la página sigue bajando normal (touch-action: pan-y)
    pista.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      tomada = true;
      impulso = 0;
      paso = 0;
      inicioX = ultimoX = e.clientX;
      ultimoT = e.timeStamp;
      pista.setPointerCapture(e.pointerId);
    });
    pista.addEventListener('pointermove', (e) => {
      if (!tomada || !pista.hasPointerCapture(e.pointerId)) return;
      const dx = e.clientX - ultimoX;
      const dt = e.timeStamp - ultimoT;
      if (Math.abs(e.clientX - inicioX) > 4) seccion.classList.add('arrastrando');
      x -= dx;
      if (dt > 0) impulso = impulso * .3 + (-dx / dt) * .7;
      ultimoX = e.clientX;
      ultimoT = e.timeStamp;
      pintar();
    });
    pista.addEventListener('lostpointercapture', (e) => {
      tomada = false;
      seccion.classList.remove('arrastrando');
      // Si el dedo se quedó quieto antes de soltar, no hay impulso
      if (e.timeStamp - ultimoT > 80) impulso = 0;
      impulso = Math.max(-3, Math.min(3, impulso));
      reanudar = performance.now() + 1000;
    });
  }
}

// ---------- Formulario: arma el mensaje y abre WhatsApp ----------
{
  const form = document.getElementById('formulario');
  const error = document.getElementById('error');

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const d = new FormData(form);
    const nombre = d.get('nombre').trim();
    const tipo = d.get('tipo');

    if (!nombre || !tipo) {
      error.textContent = !nombre
        ? 'Escribe tu nombre para que sepamos a quién responder.'
        : 'Elige qué vas a celebrar.';
      error.hidden = false;
      form.querySelector(!nombre ? '[name=nombre]' : '[name=tipo]').focus();
      return;
    }
    error.hidden = true;

    const fecha = d.get('fecha')
      ? new Date(d.get('fecha') + 'T12:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })
      : '';
    const lineas = [
      `Hola, soy ${nombre}. Quiero informes para un evento en Presidio.`,
      `Evento: ${tipo}`,
      fecha && `Fecha tentativa: ${fecha}`,
      d.get('invitados') && `Invitados: ${d.get('invitados')}`,
      d.get('mensaje').trim() && `Notas: ${d.get('mensaje').trim()}`,
      'Me gustaría agendar una visita.',
    ].filter(Boolean);

    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lineas.join('\n'))}`, '_blank', 'noopener');
  });
}

// ---------- Modo edición de textos: solo con ?editar en la dirección ----------
if (new URLSearchParams(location.search).has('editar')) {
  const editor = document.createElement('script');
  editor.src = 'editar.js';
  document.body.append(editor);
}
