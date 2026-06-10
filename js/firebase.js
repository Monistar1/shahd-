// ==========================================================
// Shared Firebase Module — unified config for all pages
// ==========================================================

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import { getDatabase, ref, push, onValue } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js';

const firebaseConfig = {
  apiKey: "AIzaSyAENc3TUjTBl47xSmIfuGYjBKxBWaMOVnE",
  authDomain: "yahya-90c6b.firebaseapp.com",
  databaseURL: "https://yahya-90c6b-default-rtdb.firebaseio.com",
  projectId: "yahya-90c6b",
  storageBucket: "yahya-90c6b.firebasestorage.app",
  messagingSenderId: "445642285585",
  appId: "1:445642285585:web:1e3fc3f66b35962aec87b0",
  measurementId: "G-HP5J23BW5Z"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const wishesRef = ref(db, 'wishes');

function pushWish(wishData) {
  return push(wishesRef, wishData);
}

function onWishUpdate(callback) {
  return onValue(wishesRef, callback);
}

export { db, wishesRef, pushWish, onWishUpdate };
