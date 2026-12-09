'use client';

import { getApp, getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';

let emulatorConnected = false;

export function firebaseAuth() {
  const app = getApps().length
    ? getApp()
    : initializeApp({
        apiKey: 'AIzaSyD1TQNpblh4zxhoJU7oU10yx6dFfFFLg4I',
        authDomain: 'synoviolive.firebaseapp.com',
        projectId: 'synoviolive',
        appId: '1:319948448930:web:5bd026219c055bef2c23fb',
      });

  const auth = getAuth(app);
  if (process.env.NODE_ENV === 'development' && !emulatorConnected) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    emulatorConnected = true;
  }
  return auth;
}
