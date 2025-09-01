// Import the functions we need from the Firebase SDKs
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDfpKr3M-AnyLVaJi-wP9_h0DPWtj9g8Sk",
  authDomain: "ainationsfcofficial.firebaseapp.com",
  projectId: "ainationsfcofficial",
  storageBucket: "ainationsfcofficial.firebasestorage.app",
  messagingSenderId: "814988096529",
  appId: "1:814988096529:web:959a214443cf780283adb0",
  measurementId: "G-M9N6SJ105G"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize and export Firebase services so we can use them in other files
export const auth = getAuth(app);
export const db = getFirestore(app);