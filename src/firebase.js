import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getDatabase } from "firebase/database"; 

const firebaseConfig = {
  apiKey: "AIzaSyBAe0ip6i0fR-xgbrDcVZ_qDvBgkEripKE",
  authDomain: "pid-fan.firebaseapp.com",
  // GUNAKAN URL ASLI SINGAPURA KAMU DI SINI
  databaseURL: "https://pid-fan-default-rtdb.asia-southeast1.firebasedatabase.app/", 
  projectId: "pid-fan",
  storageBucket: "pid-fan.firebasestorage.app",
  messagingSenderId: "1007976525704",
  appId: "1:1007976525704:web:677234de8cd33820c1143d",
  measurementId: "G-Z3JZQ6MGSW"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

export const db = getDatabase(app);