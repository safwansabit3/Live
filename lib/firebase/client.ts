'use client';

import { getApp, getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';

let emulatorConnected = false;

export function firebaseAuth() {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;
  if (!apiKey || !projectId || !authDomain || !appId) {
    throw new Error('Firebase web configuration is incomplete. Set the NEXT_PUBLIC_FIREBASE_* values.');
  }

  const app = getApps().length ? getApp() : initializeApp({ apiKey, projectId, authDomain, appId });
  const auth = getAuth(app);
  if (process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST && !emulatorConnected) {
    connectAuthEmulator(auth, `http://${process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST}`, { disableWarnings: true });
    emulatorConnected = true;
  }
  return auth;
}
