import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDOEiKtH-gs2nAx8Di45wJf8CY5nPm4xPE",
  authDomain: "tillo-c8de9.firebaseapp.com",
  projectId: "tillo-c8de9",
  storageBucket: "tillo-c8de9.firebasestorage.app",
  messagingSenderId: "200333262782",
  appId: "1:200333262782:web:0d988352ee6a44d7a943ef",
  measurementId: "G-YB01EQT2VW"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
