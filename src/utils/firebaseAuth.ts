import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

function getFirebaseClientApp() {
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
}

export async function signInWithGoogleEmailPicker(): Promise<{
  idToken: string;
  email: string;
  displayName: string;
}> {
  const app = getFirebaseClientApp();
  const auth = getAuth(app);
  const provider = new GoogleAuthProvider();
  // Always display the user's Google account/email list so they can choose any email directly
  provider.setCustomParameters({ prompt: 'select_account' });

  const result = await signInWithPopup(auth, provider);
  const idToken = await result.user.getIdToken();
  const email = result.user.email || '';
  const displayName = result.user.displayName || '';
  return { idToken, email, displayName };
}

export async function signOutFirebaseClient(): Promise<void> {
  try {
    if (!getApps().length) return;
    const auth = getAuth(getApp());
    await signOut(auth);
  } catch {
    // ignore
  }
}
