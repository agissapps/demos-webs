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

// Paralaje: los dispositivos de cada escena siguen un poco al ratón
if (!matchMedia("(prefers-reduced-motion: reduce)").matches && matchMedia("(pointer: fine)").matches) {
  document.querySelectorAll("[data-paralaje]").forEach((esc) => {
    const zona = esc.closest("section") || esc;
    zona.addEventListener("pointermove", (e) => {
      const r = esc.getBoundingClientRect();
      esc.style.setProperty("--mx", ((e.clientX - r.left) / r.width - .5).toFixed(3));
      esc.style.setProperty("--my", ((e.clientY - r.top) / r.height - .5).toFixed(3));
    });
    zona.addEventListener("pointerleave", () => { esc.style.setProperty("--mx", 0); esc.style.setProperty("--my", 0); });
  });
}
