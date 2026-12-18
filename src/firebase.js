import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDn1iYeJCGEMksvhCQzBhp0GSCM5-S3jvQ",
  authDomain: "streamit-3ac31.firebaseapp.com",
  projectId: "streamit-3ac31",
  storageBucket: "streamit-3ac31.firebasestorage.app",
  messagingSenderId: "671665422056",
  appId: "1:671665422056:web:5f4bc8cb2a96a51587935d",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);