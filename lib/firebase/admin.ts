import 'server-only';
import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

function getAdminApp() {
  const existing = getApps()[0];
  if (existing) return existing;

  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error('FIREBASE_PROJECT_ID is required for server-side Firebase access.');

  // Emulator selection is local-only. Every other environment uses ADC/workload identity.
  const isDevelopment = process.env.NODE_ENV === 'development';
  if (isDevelopment && (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST)) {
    throw new Error('Development requires both Firestore and Auth emulator hosts.');
  }
  if (!isDevelopment) {
    delete process.env.FIRESTORE_EMULATOR_HOST;
    delete process.env.FIREBASE_AUTH_EMULATOR_HOST;
  }

  return isDevelopment
    ? initializeApp({ projectId })
    : initializeApp({ projectId, credential: applicationDefault() });
}

export function adminAuth() {
  return getAuth(getAdminApp());
}

export function firestore() {
  return getFirestore(getAdminApp());
}
