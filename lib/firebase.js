import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyBpmghBKD3PolaBDHB_m5-LOVrVF7SCubk",
  authDomain: "barta-box.firebaseapp.com",
  projectId: "barta-box",
  storageBucket: "barta-box.firebasestorage.app",
  messagingSenderId: "340305583128",
  appId: "1:340305583128:web:dc075cb25726777a82f76d",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);
const googleProvider = new GoogleAuthProvider();

googleProvider.setCustomParameters({
  prompt: "select_account",
});

export { app, auth, db, googleProvider };
