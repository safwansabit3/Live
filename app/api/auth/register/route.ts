import { NextResponse } from 'next/server';
import { createAccountSchema } from '@/lib/contracts/schemas';
import { AppError } from '@/lib/contracts/errors';
import { jsonError, readJson } from '@/lib/api/response';
import { adminAuth } from '@/lib/firebase/admin';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const input = createAccountSchema.parse(await readJson(request));
    const auth = adminAuth();
    const user = await auth.createUser({ email: input.email, password: input.password, displayName: input.displayName });
    const customToken = await auth.createCustomToken(user.uid);
    return NextResponse.json({ customToken, user: { uid: user.uid, displayName: user.displayName, email: user.email } }, { status: 201 });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error) {
      const code = String(error.code);
      if (code === 'auth/email-already-exists') {
        return jsonError(new AppError(409, 'CONFLICT', 'An account is already registered with this email address.'));
      }
      if (code === 'auth/invalid-email') {
        return jsonError(new AppError(422, 'VALIDATION_ERROR', 'Enter a valid email address.'));
      }
      if (code.includes('unavailable') || code.includes('ECONNREFUSED') || code === 'auth/internal-error') {
        return jsonError(new AppError(503, 'INTERNAL_ERROR', 'Account services are temporarily unavailable. Please try again shortly.'));
      }
    }
    if (error instanceof Error && (error.message.includes('FIREBASE_PROJECT_ID') || error.message.includes('Firebase account configuration'))) {
      return jsonError(new AppError(503, 'INTERNAL_ERROR', 'Account services are temporarily unavailable. Please try again shortly.'));
    }
    return jsonError(error);
  }
}
