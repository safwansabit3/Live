import 'server-only';
import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

function productionCredential(projectId: string) {
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (serviceAccountJson) {
    try {
      const serviceAccount = JSON.parse(serviceAccountJson) as { project_id?: string; client_email?: string; private_key?: string };
      if (serviceAccount.client_email && serviceAccount.private_key) {
        return cert({
          projectId: serviceAccount.project_id || projectId,
          clientEmail: serviceAccount.client_email,
          privateKey: serviceAccount.private_key.replace(/\\n/g, '\n'),
        });
      }
    } catch {
      throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is invalid.');
    }
  }

  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;
  if (clientEmail && privateKey) {
    return cert({ projectId, clientEmail, privateKey: privateKey.replace(/\\n/g, '\n') });
  }

  return applicationDefault();
}

function getAdminApp() {
  const existing = getApps()[0];
  if (existing) return existing;

  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error('FIREBASE_PROJECT_ID is required for server-side Firebase access.');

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
    : initializeApp({ projectId, credential: productionCredential(projectId) });
}

export function adminAuth() {
  return getAuth(getAdminApp());
}

export function firestore() {
  return getFirestore(getAdminApp());
}
