import { NextResponse } from 'next/server';
import { NotFoundError } from '@/lib/contracts/errors';
import { jsonError } from '@/lib/api/response';
import { requireUser } from '@/lib/firebase/auth-guard';
import { firestore } from '@/lib/firebase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: { code: string } };

export async function GET(request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser(request);
    const db = firestore();
    const roomRef = db.collection('rooms').doc(params.code.toUpperCase());
    const snapshot = await roomRef.get();
    if (!snapshot.exists) throw new NotFoundError('Room not found. Check the room code and try again.');
    const membership = await roomRef.collection('participants').doc(user.uid).get();
    if (!membership.exists) throw new NotFoundError('Join this room before viewing its live session.');
    const [participants, messages, reactions] = await Promise.all([
      roomRef.collection('participants').orderBy('name').get(),
      roomRef.collection('messages').orderBy('createdAt', 'asc').limitToLast(60).get(),
      roomRef.collection('reactions').orderBy('createdAt', 'asc').limitToLast(24).get(),
    ]);
    return NextResponse.json({
      room: snapshot.data(),
      participants: participants.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
      messages: messages.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
      reactions: reactions.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
    });
  } catch (error) {
    return jsonError(error);
  }
}
