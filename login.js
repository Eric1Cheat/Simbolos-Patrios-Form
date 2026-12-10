import { auth, db, configurado } from "./firebase-config.js";
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendPasswordResetEmail, updateProfile, deleteUser, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  doc, writeBatch, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// ===== Validaciones =====
const reNombre = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+(?:[ '-][A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*$/;
const reCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Cédula panameña: provincia(1-13) | PE | E | N - tomo - asiento ; o formato AV/PI (4-AV-123-456)
const reCedula = /^(?:(?:PE|E|N|1[0-3]|[1-9])-\d{1,4}-\d{1,6}|[1-9]-(?:AV|PI)-\d{1,4}-\d{1,6})$/i;

const $ = id => document.getElementById(id);
let modo = "registro"; // "registro" | "ingreso"
let procesando = false;

const reglas = {
  nombre: v => !v ? "El nombre es obligatorio."
    : (v.length < 2 || v.length > 40) ? "Debe tener entre 2 y 40 caracteres."
    : !reNombre.test(v) ? "Solo se permiten letras." : "",
  apellido: v => !v ? "El apellido es obligatorio."
    : (v.length < 2 || v.length > 40) ? "Debe tener entre 2 y 40 caracteres."
    : !reNombre.test(v) ? "Solo se permiten letras." : "",
  cedula: v => !v ? "La cédula es obligatoria."
    : !reCedula.test(v) ? "Formato inválido. Ej: 8-123-456, PE-12-345, 4-AV-123-456." : "",
  correo: v => !v ? "El correo es obligatorio."
    : !reCorreo.test(v) ? "Ingresa un correo válido (usuario@dominio.com)." : "",
  clave: v => {
    if (!v) return "La contraseña es obligatoria.";
    if (modo === "ingreso") return "";           // al ingresar no se exige formato
    if (v.length < 8) return "Debe tener al menos 8 caracteres.";
    if (!/[a-z]/.test(v)) return "Debe incluir una minúscula.";
    if (!/[A-Z]/.test(v)) return "Debe incluir una mayúscula.";
    if (!/\d/.test(v)) return "Debe incluir un número.";
    return "";
  }
};

const camposPorModo = {
  registro: ["nombre", "apellido", "cedula", "correo", "clave"],
  ingreso: ["correo", "clave"]
};

function validarCampo(id) {
  const el = $(id);
  const valor = id === "clave" ? el.value : el.value.trim();
  const msg = reglas[id](valor);
  $("err-" + id).textContent = msg;
  el.classList.toggle("invalido", !!msg);
  el.classList.toggle("valido", !msg);
  return !msg;
}

["nombre", "apellido", "cedula", "correo", "clave"].forEach(id => {
  $(id).addEventListener("blur", () => validarCampo(id));
  $(id).addEventListener("input", () => { if ($(id).classList.contains("invalido")) validarCampo(id); });
});

$("verClave").addEventListener("click", () => {
  const c = $("clave");
  c.type = c.type === "password" ? "text" : "password";
});

// ===== Pestañas Registro / Ingreso =====
function cambiarModo(nuevo) {
  modo = nuevo;
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("activa", t.dataset.modo === nuevo));
  document.querySelectorAll("[data-solo]").forEach(el => {
    el.hidden = el.dataset.solo !== nuevo;
  });
  $("clave").autocomplete = nuevo === "registro" ? "new-password" : "current-password";
  $("btnEnviar").textContent = nuevo === "registro" ? "Crear cuenta e ingresar" : "Ingresar";
  $("titulo-form").textContent = nuevo === "registro" ? "Crear cuenta" : "Iniciar sesión";
  ["nombre", "apellido", "cedula", "correo", "clave"].forEach(id => {
    $("err-" + id).textContent = "";
    $(id).classList.remove("invalido", "valido");
  });
  mostrarMensaje("", "");
}
document.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => cambiarModo(t.dataset.modo)));

function mostrarMensaje(texto, tipo) {
  const m = $("mensaje");
  m.textContent = texto;
  m.className = "mensaje " + tipo;
}

function traducirError(e) {
  const mapa = {
    "auth/email-already-in-use": "Ya existe una cuenta con ese correo.",
    "auth/invalid-credential": "Correo o contraseña incorrectos.",
    "auth/wrong-password": "Correo o contraseña incorrectos.",
    "auth/user-not-found": "Correo o contraseña incorrectos.",
    "auth/invalid-email": "El correo no es válido.",
    "auth/weak-password": "La contraseña es demasiado débil.",
    "auth/too-many-requests": "Demasiados intentos. Espera unos minutos e inténtalo de nuevo.",
    "auth/network-request-failed": "Sin conexión. Revisa tu internet.",
    "auth/operation-not-allowed": "El acceso por correo no está activado en Firebase.",
    "app/cedula-duplicada": "Esa cédula ya está registrada con otra cuenta."
  };
  return mapa[e.code] || "Ocurrió un error inesperado. Inténtalo de nuevo.";
}

// ===== Envío =====
$("formAcceso").addEventListener("submit", async e => {
  e.preventDefault();
  mostrarMensaje("", "");

  if (!configurado) {
    mostrarMensaje("Falta configurar Firebase: completa los datos en firebase-config.js.", "error-msg");
    return;
  }
  if (!camposPorModo[modo].map(validarCampo).every(Boolean)) {
    mostrarMensaje("Revisa los campos marcados en rojo.", "error-msg");
    return;
  }

  const nombre = $("nombre").value.trim();
  const apellido = $("apellido").value.trim();
  const cedula = $("cedula").value.trim().toUpperCase();
  const correo = $("correo").value.trim().toLowerCase();
  const clave = $("clave").value;

  $("btnEnviar").disabled = true;
  procesando = true;
  try {
    if (modo === "registro") {
      const cred = await createUserWithEmailAndPassword(auth, correo, clave);
      try {
        // Perfil del usuario + reserva de la cédula (única) en una sola operación
        const batch = writeBatch(db);
        batch.set(doc(db, "usuarios", cred.user.uid), {
          nombre, apellido, cedula, correo, creado: serverTimestamp()
        });
        batch.set(doc(db, "cedulas", cedula), { uid: cred.user.uid });
        await batch.commit();
      } catch (err) {
        await deleteUser(cred.user);          // revierte la cuenta si la cédula ya existe
        throw { code: "app/cedula-duplicada" };
      }
      await updateProfile(cred.user, { displayName: nombre + " " + apellido });
      mostrarMensaje("Cuenta creada. Redirigiendo…", "ok-msg");
    } else {
      await signInWithEmailAndPassword(auth, correo, clave);
      mostrarMensaje("Acceso concedido. Redirigiendo…", "ok-msg");
    }
    setTimeout(() => { window.location.href = "index.html"; }, 700);
  } catch (err) {
    procesando = false;
    $("btnEnviar").disabled = false;
    mostrarMensaje(traducirError(err), "error-msg");
  }
});

// ===== Recuperar contraseña =====
$("olvido").addEventListener("click", async () => {
  mostrarMensaje("", "");
  if (!configurado) { mostrarMensaje("Falta configurar Firebase en firebase-config.js.", "error-msg"); return; }
  if (!validarCampo("correo")) { mostrarMensaje("Escribe tu correo para enviarte el enlace.", "error-msg"); return; }
  try {
    await sendPasswordResetEmail(auth, $("correo").value.trim().toLowerCase());
  } catch (err) {
    if (err.code !== "auth/user-not-found") { mostrarMensaje(traducirError(err), "error-msg"); return; }
  }
  mostrarMensaje("Si el correo está registrado, recibirás un enlace para restablecer la contraseña.", "ok-msg");
});

// Si ya hay sesión activa (y no estamos en pleno registro), ir directo al contenido
if (configurado) {
  onAuthStateChanged(auth, user => {
    if (user && !procesando) window.location.replace("index.html");
  });
}
cambiarModo("registro");
