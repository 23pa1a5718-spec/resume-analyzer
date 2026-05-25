import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDEv85yjJJ4LXTMXCGZiHncIt4PU65oUns",
  authDomain: "ai-resume-analyzer0307.firebaseapp.com",
  projectId: "ai-resume-analyzer0307",
  storageBucket: "ai-resume-analyzer0307.firebasestorage.app",
  messagingSenderId: "32220066937",
  appId: "1:32220066937:web:00e750ba8a031765172ca8",
  measurementId: "G-G0NE2Q4HR3"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);