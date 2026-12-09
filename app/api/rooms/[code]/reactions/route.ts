import { NextResponse } from 'next/server';
import { sendReactionSchema } from '@/lib/contracts/schemas';
import { NotFoundError } from '@/lib/contracts/errors';
import { jsonError, readJson } from '@/lib/api/response';
import { requireUser } from '@/lib/firebase/auth-guard';
import { firestore } from '@/lib/firebase/admin';

export const runtime = 'nodejs';

type RouteContext = { params: { code: string } };

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser(request);
    const input = sendReactionSchema.parse(await readJson(request));
    const roomRef = firestore().collection('rooms').doc(params.code.toUpperCase());
    const participant = await roomRef.collection('participants').doc(user.uid).get();
    if (!participant.exists) throw new NotFoundError('Join this room before reacting.');
    const reaction = { uid: user.uid, sender: participant.data()?.name ?? 'Participant', kind: input.kind, createdAt: new Date().toISOString() };
    const created = await roomRef.collection('reactions').add(reaction);
    return NextResponse.json({ id: created.id, ...reaction }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
