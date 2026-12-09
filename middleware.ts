import { NextResponse, type NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/api/')) {
    console.info(JSON.stringify({
      event: 'api_request',
      method: request.method,
      path: request.nextUrl.pathname,
      requestId: request.headers.get('x-request-id') ?? crypto.randomUUID(),
      timestamp: new Date().toISOString(),
    }));
  }
  return NextResponse.next();
}

export const config = { matcher: ['/api/:path*'] };
