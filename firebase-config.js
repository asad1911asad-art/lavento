// 🔥 إعدادات Firebase لمشروع LAVENTO

const firebaseConfig = {
  apiKey: "AIzaSyCx_KS1Gc66I8JA5-sQJ7AdJzwHhawY70I",
  authDomain: "lavento-17e7b.firebaseapp.com",
  projectId: "lavento-17e7b",
  storageBucket: "lavento-17e7b.firebasestorage.app",
  messagingSenderId: "913159280855",
  appId: "1:913159280855:web:3fd8b83e37f7b8984a7892",
  measurementId: "G-MJTPBP3SF7"

};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
