// Firebase web config. These values are public by design (they identify the
// project, they are not secrets). Security is enforced by firestore.rules.
//
// Firebase project: riga-memory (separate from Afterglow).
export const firebaseConfig = {
  apiKey: "AIzaSyAX8AKcZIDA1BHzQCB-8-z7fs5BIEfM1FM",
  authDomain: "riga-memory.firebaseapp.com",
  projectId: "riga-memory",
  storageBucket: "riga-memory.firebasestorage.app",
  messagingSenderId: "303885303696",
  appId: "1:303885303696:web:8fd85a516b356072317d15"
};

export const SDK = "https://www.gstatic.com/firebasejs/10.12.2";
export const HIDE_AFTER_REPORTS = 3;
export const CONFIGURED = !firebaseConfig.apiKey.startsWith("PASTE");
