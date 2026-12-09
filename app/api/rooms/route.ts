import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { createRoomSchema } from '@/lib/contracts/schemas';
import { jsonError, readJson } from '@/lib/api/response';
import { requireUser } from '@/lib/firebase/auth-guard';
import { firestore } from '@/lib/firebase/admin';

export const runtime = 'nodejs';

function createCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = randomBytes(6);
  return `SYNOVIO-${Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('')}`;
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    const input = createRoomSchema.parse(await readJson(request));
    const db = firestore();
    const code = createCode();
    const roomRef = db.collection('rooms').doc(code);
    const participantRef = roomRef.collection('participants').doc(user.uid);
    const now = new Date().toISOString();
    await db.runTransaction(async (transaction) => {
      transaction.create(roomRef, {
        code,
        name: input.name,
        hostUid: user.uid,
        hostName: input.participantName,
        status: 'waiting',
        hostMode: input.hostMode,
        createdAt: now,
      });
      transaction.create(participantRef, {
        uid: user.uid,
        name: input.participantName,
        role: 'host',
        state: 'waiting',
        lastHeartbeatAt: now,
        avatarUrl: `https://i.pravatar.cc/96?u=${encodeURIComponent(user.uid)}`,
        microphoneEnabled: false,
        cameraEnabled: false,
      });
    });
    return NextResponse.json({ code }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
