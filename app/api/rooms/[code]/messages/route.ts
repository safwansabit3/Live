import { NextResponse } from 'next/server';
import { sendMessageSchema } from '@/lib/contracts/schemas';
import { NotFoundError } from '@/lib/contracts/errors';
import { jsonError, readJson } from '@/lib/api/response';
import { requireUser } from '@/lib/firebase/auth-guard';
import { firestore } from '@/lib/firebase/admin';

export const runtime = 'nodejs';

type RouteContext = { params: { code: string } };

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser(request);
    const input = sendMessageSchema.parse(await readJson(request));
    const db = firestore();
    const roomRef = db.collection('rooms').doc(params.code.toUpperCase());
    const room = await roomRef.get();
    if (!room.exists || room.data()?.status === 'ended') throw new NotFoundError('This room is no longer available.');
    const participant = await roomRef.collection('participants').doc(user.uid).get();
    if (!participant.exists) throw new NotFoundError('Join this room before sending a message.');
    const message = { uid: user.uid, sender: participant.data()?.name ?? 'Participant', text: input.text, createdAt: new Date().toISOString() };
    const created = await roomRef.collection('messages').add(message);
    return NextResponse.json({ id: created.id, ...message }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
