import { NextResponse } from 'next/server';
import { z } from 'zod';
import { NotFoundError, UnauthorizedError } from '@/lib/contracts/errors';
import { jsonError, readJson } from '@/lib/api/response';
import { requireUser } from '@/lib/firebase/auth-guard';
import { firestore } from '@/lib/firebase/admin';

export const runtime = 'nodejs';

const participantUpdateSchema = z.object({
  state: z.enum(['live', 'watching', 'waiting', 'offline']).optional(),
  microphoneEnabled: z.boolean().optional(),
  cameraEnabled: z.boolean().optional(),
}).strict();

type RouteContext = { params: { code: string; uid: string } };

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser(request);
    if (user.uid !== params.uid) throw new UnauthorizedError('You can only update your own participant state.');
    const changes = participantUpdateSchema.parse(await readJson(request));
    const roomRef = firestore().collection('rooms').doc(params.code.toUpperCase());
    const participantRef = roomRef.collection('participants').doc(user.uid);
    const participant = await participantRef.get();
    if (!participant.exists) throw new NotFoundError('Participant is not in this room.');
    await participantRef.update({ ...changes, lastHeartbeatAt: new Date().toISOString() });
    if (participant.data()?.role === 'host' && (changes.cameraEnabled || changes.state === 'live')) {
      await roomRef.update({ status: 'live', updatedAt: new Date().toISOString() });
    }
    return NextResponse.json({ updated: true });
  } catch (error) {
    return jsonError(error);
  }
}
