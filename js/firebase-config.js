// Import the functions we need from the Firebase SDKs
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyD-gOfJSKWUWz1FeJOiTh5cBL_7EIsNP_M",
  authDomain: "testing-25bed.firebaseapp.com",
  projectId: "testing-25bed",
  storageBucket: "testing-25bed.firebasestorage.app",
  messagingSenderId: "720068866643",
  appId: "1:720068866643:web:40fef948118cc314ab0ca6",
  measurementId: "G-HXZVXWBMGM"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize and export Firebase services so we can use them in other files
export const auth = getAuth(app);
export const db = getFirestore(app);