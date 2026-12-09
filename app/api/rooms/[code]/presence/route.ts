import { NextResponse } from 'next/server';
import { z } from 'zod';
import { jsonError, readJson } from '@/lib/api/response';
import { requireUser } from '@/lib/firebase/auth-guard';
import { firestore } from '@/lib/firebase/admin';

export const runtime = 'nodejs';

type RouteContext = { params: { code: string } };
const presenceSchema = z.object({ state: z.enum(['live', 'watching', 'waiting', 'offline']) }).strict();

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser(request);
    const { state } = presenceSchema.parse(await readJson(request));
    const participantRef = firestore().collection('rooms').doc(params.code.toUpperCase()).collection('participants').doc(user.uid);
    await participantRef.update({ state, lastHeartbeatAt: new Date().toISOString() });
    return NextResponse.json({ alive: true });
  } catch (error) {
    return jsonError(error);
  }
}
