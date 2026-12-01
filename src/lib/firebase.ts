import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import {
  getAuth,
  signInAnonymously,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  Auth,
  User,
} from "firebase/auth";
import { getDatabase, Database } from "firebase/database";
import { getFirestore, Firestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "AIzaSyBC6qhN6AFBaicbgGCoexg8c7JcJeXaRAk",
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "vetworms.firebaseapp.com",
  databaseURL:
    process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
    "https://vetworms-default-rtdb.firebaseio.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "vetworms",
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    "vetworms.firebasestorage.app",
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "225971624674",
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    "1:225971624674:web:3cc92f0b5b409085855cbb",
  measurementId:
    process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-M5KVKF8GYB",
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.databaseURL
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let rtdb: Database | null = null;
let firestore: Firestore | null = null;
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

if (typeof window !== "undefined" && isFirebaseConfigured) {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(app);
  rtdb = getDatabase(app);
  firestore = getFirestore(app);
}

export async function signInWithGoogle(): Promise<User | null> {
  if (!auth) throw new Error("Firebase Auth ยังไม่พร้อมใช้งาน");
  try {
    const res = await signInWithPopup(auth, googleProvider);
    return res.user;
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === "auth/popup-blocked") {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function signOutUser(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export function subscribeAuth(cb: (user: User | null) => void): () => void {
  if (!auth) return () => {};
  return onAuthStateChanged(auth, cb);
}

export async function ensureAnonAuth(): Promise<string> {
  if (!auth) {
    let localId = localStorage.getItem("vetviro_uid");
    if (!localId) {
      localId = "local_" + Math.random().toString(36).slice(2, 10);
      localStorage.setItem("vetviro_uid", localId);
    }
    return localId;
  }
  if (auth.currentUser) return auth.currentUser.uid;
  const cred = await signInAnonymously(auth);
  return cred.user.uid;
}

export { app, auth, rtdb, firestore };
