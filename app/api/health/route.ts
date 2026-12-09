import { NextResponse } from 'next/server';
import { firestore } from '@/lib/firebase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await firestore().collection('_health').limit(1).get();
    return NextResponse.json({ status: 'healthy', services: { firestore: true } }, { status: 200 });
  } catch {
    return NextResponse.json({ status: 'unhealthy', services: { firestore: false } }, { status: 503 });
  }
}
