// =====================================================================
//  CONFIGURACIÓN DE FIREBASE - Símbolos Patrios de Panamá
// =====================================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDFZe7R4_0KTZd7ZJmYcbf-cq1F0vHgOe8",
  authDomain: "simbolos-patrios-b7b1d.firebaseapp.com",
  projectId: "simbolos-patrios-b7b1d",
  storageBucket: "simbolos-patrios-b7b1d.firebasestorage.app",
  messagingSenderId: "953384748490",
  appId: "1:953384748490:web:167f6184baebb1d48efb33"
};

export const configurado = !firebaseConfig.apiKey.startsWith("TU_");
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);