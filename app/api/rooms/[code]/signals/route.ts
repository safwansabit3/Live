import { NextResponse } from 'next/server';
import { signalSchema } from '@/lib/contracts/schemas';
import { NotFoundError } from '@/lib/contracts/errors';
import { jsonError, readJson } from '@/lib/api/response';
import { requireUser } from '@/lib/firebase/auth-guard';
import { firestore } from '@/lib/firebase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: { code: string } };

export async function GET(request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser(request);
    const roomRef = firestore().collection('rooms').doc(params.code.toUpperCase());
    const participant = await roomRef.collection('participants').doc(user.uid).get();
    if (!participant.exists) throw new NotFoundError('Join this room before receiving signaling messages.');
    const since = new URL(request.url).searchParams.get('since');
    let query = roomRef.collection('signals').where('toUid', '==', user.uid).orderBy('createdAt', 'asc').limit(80);
    if (since) query = query.where('createdAt', '>', since) as typeof query;
    const snapshot = await query.get();
    return NextResponse.json({ signals: snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })) });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser(request);
    const input = signalSchema.parse(await readJson(request));
    const roomRef = firestore().collection('rooms').doc(params.code.toUpperCase());
    const [sender, recipient] = await Promise.all([
      roomRef.collection('participants').doc(user.uid).get(),
      roomRef.collection('participants').doc(input.toUid).get(),
    ]);
    if (!sender.exists || !recipient.exists) throw new NotFoundError('Both participants must be in the room to exchange a signal.');
    const signal = { fromUid: user.uid, toUid: input.toUid, type: input.type, payload: input.payload, createdAt: new Date().toISOString() };
    const created = await roomRef.collection('signals').add(signal);
    return NextResponse.json({ id: created.id, ...signal }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
