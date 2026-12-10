// Protege index.html: si no hay sesión de Firebase, redirige al login.
import { auth } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

onAuthStateChanged(auth, user => {
  if (!user) {
    window.location.replace("login.html");
    return;
  }
  document.getElementById("usuarioActivo").textContent =
    "Bienvenido, " + (user.displayName || user.email);
  document.documentElement.classList.remove("cargando"); // mostrar la página
});

document.getElementById("cerrarSesion").addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "login.html";
});
