import { NextResponse } from 'next/server';
import { jsonError } from '@/lib/api/response';
import { requireUser } from '@/lib/firebase/auth-guard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const decoded = await requireUser(request);
    const record = await (await import('@/lib/firebase/admin')).adminAuth().getUser(decoded.uid);
    return NextResponse.json({ user: { uid: decoded.uid, displayName: record.displayName || 'SynovioLive participant', email: record.email, avatarUrl: `https://i.pravatar.cc/96?u=${encodeURIComponent(decoded.uid)}` } });
  } catch (error) {
    return jsonError(error);
  }
}
