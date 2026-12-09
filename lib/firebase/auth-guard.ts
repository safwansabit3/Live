import 'server-only';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { UnauthorizedError } from '@/lib/contracts/errors';
import { adminAuth } from './admin';

export async function requireUser(request: Request): Promise<DecodedIdToken> {
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) throw new UnauthorizedError();
  try {
    return await adminAuth().verifyIdToken(authorization.slice(7), true);
  } catch {
    throw new UnauthorizedError('The session is invalid or has expired.');
  }
}
