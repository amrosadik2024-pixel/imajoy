import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  doc,
  getDoc,
  getFirestore,
  setDoc,
  getDocFromServer,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { UserAccountSummary } from '../types/game.ts';

function getFirebaseDb() {
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  return getFirestore(app, firebaseConfig.firestoreDatabaseId);
}

// Initial connection test as recommended by the Firestore integration guidelines
export async function testFirestoreConnection(): Promise<void> {
  try {
    const db = getFirebaseDb();
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch {
    // Ignore initial probe failures
  }
}

export async function persistAccountToFirestore(
  acc: UserAccountSummary,
): Promise<void> {
  try {
    const db = getFirebaseDb();
    const cleanEmail = acc.email.toLowerCase().trim();
    if (!cleanEmail) return;
    const docRef = doc(db, 'accounts', cleanEmail);
    await setDoc(docRef, { ...acc }, { merge: true });
  } catch (err) {
    console.warn('Persist account to Firestore notice:', err);
  }
}

export async function fetchAccountFromFirestore(
  email: string,
): Promise<UserAccountSummary | null> {
  try {
    const db = getFirebaseDb();
    const cleanEmail = email.toLowerCase().trim();
    if (!cleanEmail) return null;
    const docRef = doc(db, 'accounts', cleanEmail);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as UserAccountSummary;
    }
  } catch (err) {
    console.warn('Fetch account from Firestore notice:', err);
  }
  return null;
}
