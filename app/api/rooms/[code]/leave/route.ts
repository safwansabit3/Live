import { NextResponse } from 'next/server';
import { NotFoundError } from '@/lib/contracts/errors';
import { jsonError } from '@/lib/api/response';
import { requireUser } from '@/lib/firebase/auth-guard';
import { firestore } from '@/lib/firebase/admin';

export const runtime = 'nodejs';

type RouteContext = { params: { code: string } };

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser(request);
    const roomRef = firestore().collection('rooms').doc(params.code.toUpperCase());
    const participantRef = roomRef.collection('participants').doc(user.uid);
    const participant = await participantRef.get();
    if (!participant.exists) throw new NotFoundError('Participant is not in this room.');
    await participantRef.update({ state: 'offline', lastHeartbeatAt: new Date().toISOString() });
    return NextResponse.json({ left: true });
  } catch (error) {
    return jsonError(error);
  }
}
