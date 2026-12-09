import { NextResponse } from 'next/server';
import { UnauthorizedError, NotFoundError } from '@/lib/contracts/errors';
import { jsonError } from '@/lib/api/response';
import { requireUser } from '@/lib/firebase/auth-guard';
import { firestore } from '@/lib/firebase/admin';

export const runtime = 'nodejs';

type RouteContext = { params: { code: string } };

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser(request);
    const roomRef = firestore().collection('rooms').doc(params.code.toUpperCase());
    const room = await roomRef.get();
    if (!room.exists) throw new NotFoundError('Room not found.');
    if (room.data()?.hostUid !== user.uid) throw new UnauthorizedError('Only the host can end this room.');
    await roomRef.update({ status: 'ended', endedAt: new Date().toISOString() });
    return NextResponse.json({ ended: true });
  } catch (error) {
    return jsonError(error);
  }
}
