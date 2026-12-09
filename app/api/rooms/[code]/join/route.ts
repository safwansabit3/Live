import { NextResponse } from 'next/server';
import { joinRoomSchema } from '@/lib/contracts/schemas';
import { ConflictError, NotFoundError } from '@/lib/contracts/errors';
import { jsonError, readJson } from '@/lib/api/response';
import { requireUser } from '@/lib/firebase/auth-guard';
import { firestore } from '@/lib/firebase/admin';

export const runtime = 'nodejs';

type RouteContext = { params: { code: string } };

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser(request);
    const input = joinRoomSchema.parse({ ...(await readJson(request) as Record<string, unknown>), code: params.code });
    const db = firestore();
    const roomRef = db.collection('rooms').doc(input.code);
    const participantRef = roomRef.collection('participants').doc(user.uid);
    const participant = {
      uid: user.uid,
      name: input.participantName,
      role: 'viewer',
      state: 'waiting',
      lastHeartbeatAt: new Date().toISOString(),
      avatarUrl: `https://i.pravatar.cc/96?u=${encodeURIComponent(user.uid)}`,
      microphoneEnabled: false,
      cameraEnabled: false,
    };
    await db.runTransaction(async (transaction) => {
      const room = await transaction.get(roomRef);
      if (!room.exists) throw new NotFoundError('Room not found. Check the room code and try again.');
      if (room.data()?.status === 'ended') throw new ConflictError('This broadcast has ended.');
      transaction.set(participantRef, participant, { merge: true });
      transaction.update(roomRef, { updatedAt: new Date().toISOString() });
    });
    return NextResponse.json({ joined: true, role: 'viewer' }, { status: 200 });
  } catch (error) {
    return jsonError(error);
  }
}
