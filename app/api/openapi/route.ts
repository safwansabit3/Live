import { NextResponse } from 'next/server';
import openApiDocument from '../../../openapi.json';

export async function GET() {
  return NextResponse.json(openApiDocument, {
    headers: { 'cache-control': 'public, max-age=300, stale-while-revalidate=600' },
  });
}
