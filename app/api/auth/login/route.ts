import { NextResponse } from 'next/server';
import { loginSchema } from '@/lib/contracts/schemas';
import { AppError } from '@/lib/contracts/errors';
import { jsonError, readJson } from '@/lib/api/response';
import { adminAuth } from '@/lib/firebase/admin';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const input = loginSchema.parse(await readJson(request));
    const apiKey = process.env.FIREBASE_API_KEY;
    if (!apiKey) throw new Error('FIREBASE_API_KEY is required for password sign-in.');
    const emulator = process.env.NODE_ENV === 'development' ? process.env.FIREBASE_AUTH_EMULATOR_HOST : undefined;
    const identityHost = emulator ? `http://${emulator}/identitytoolkit.googleapis.com` : 'https://identitytoolkit.googleapis.com';
    const response = await fetch(`${identityHost}/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: input.email, password: input.password, returnSecureToken: true }),
      cache: 'no-store',
    });
    if (!response.ok) throw new AppError(401, 'UNAUTHORIZED', 'Email or password is incorrect.');
    const result = await response.json() as { idToken: string; localId: string; email: string; displayName?: string };
    const auth = adminAuth();
    const verified = await auth.verifyIdToken(result.idToken);
    const customToken = await auth.createCustomToken(verified.uid);
    return NextResponse.json({ customToken, user: { uid: result.localId, displayName: result.displayName || result.email.split('@')[0], email: result.email } });
  } catch (error) {
    if (error instanceof AppError) return jsonError(error);
    if (error instanceof TypeError) {
      return jsonError(new AppError(503, 'INTERNAL_ERROR', 'Sign-in services are temporarily unavailable. Please try again shortly.'));
    }
    if (typeof error === 'object' && error !== null && 'code' in error) {
      const code = String(error.code);
      if (code.includes('auth/user-not-found') || code.includes('auth/wrong-password') || code.includes('auth/invalid-credential')) {
        return jsonError(new AppError(401, 'UNAUTHORIZED', 'Email or password is incorrect.'));
      }
      if (code.includes('unavailable') || code.includes('ECONNREFUSED')) {
        return jsonError(new AppError(503, 'INTERNAL_ERROR', 'Sign-in services are temporarily unavailable. Please try again shortly.'));
      }
    }
    return jsonError(error);
  }
}
