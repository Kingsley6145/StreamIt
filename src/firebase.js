import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyDn1iYeJCGEMksvhCQzBhp0GSCM5-S3jvQ",
  authDomain: "streamit-3ac31.firebaseapp.com",
  projectId: "streamit-3ac31",
  storageBucket: "streamit-3ac31.firebasestorage.app",
  messagingSenderId: "671665422056",
  appId: "1:671665422056:web:5f4bc8cb2a96a51587935d",
  databaseURL: "https://streamit-3ac31-default-rtdb.firebaseio.com/",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);

// Firebase Functions region + project for the add-on proxy
export const FUNCTIONS_REGION = "us-central1";
export const FUNCTIONS_PROJECT_ID = "streamit-3ac31";
export const FUNCTIONS_ORIGIN = `https://${FUNCTIONS_REGION}-${FUNCTIONS_PROJECT_ID}.cloudfunctions.net`;