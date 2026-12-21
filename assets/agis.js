// AGIS: botones de WhatsApp con mensaje y animación al aparecer
const WA = "526693823318";
const enlaceWA = (texto) => `https://wa.me/${WA}?text=${encodeURIComponent(texto)}`;
document.querySelectorAll("[data-wa]").forEach((a) => {
  a.href = enlaceWA(a.dataset.wa);
  a.target = "_blank";
  a.rel = "noopener";
});
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
document.querySelectorAll(".aparece").forEach((el) => io.observe(el));
