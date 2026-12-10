// Bandera ondeante: se divide en franjas verticales
document.querySelectorAll(".bandera").forEach(b => {
  for (let n = 0; n < 30; n++) {
    const i = document.createElement("i");
    i.style.cssText = `--n:${n};background-position:${-n * 10}px 0;animation-delay:${n * 0.07 - 3}s`;
    b.append(i);
  }
});
// Aparición de secciones al bajar
const ver = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) e.target.classList.add("visible");
}), { threshold: 0.1 });
document.querySelectorAll(".reveal").forEach(el => ver.observe(el));
// Barra de progreso
const barra = document.querySelector(".progreso");
if (barra) addEventListener("scroll", () => {
  barra.style.transform = `scaleX(${scrollY / (document.body.scrollHeight - innerHeight)})`;
});
// Inclinación 3D de las imágenes
if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
  document.querySelectorAll(".tilt").forEach(f => {
    f.onmousemove = e => {
      const r = f.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      f.style.transform = `perspective(700px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg)`;
    };
    f.onmouseleave = () => f.style.transform = "";
  });
// Medidor de contraseña
const clave = document.getElementById("clave"), medidor = document.querySelector(".fuerza i");
if (clave && medidor) clave.addEventListener("input", () => {
  const v = clave.value;
  const p = [v.length >= 8, /[a-z]/.test(v), /[A-Z]/.test(v), /\d/.test(v)].filter(Boolean).length;
  medidor.style.width = p * 25 + "%";
  medidor.style.background = ["#d21034", "#d21034", "#e8871e", "#f2c14e", "#2e8b57"][p];
});
