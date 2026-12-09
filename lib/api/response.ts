import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { AppError } from '@/lib/contracts/errors';
import { logger } from './logger';

export function jsonError(error: unknown) {
  if (error instanceof AppError) {
    logger.warn({ code: error.code, status: error.status }, error.message);
    return NextResponse.json({ error: { code: error.code, message: error.message, details: error.details ?? null } }, { status: error.status });
  }
  if (error instanceof ZodError) {
    logger.warn({ code: 'VALIDATION_ERROR', issues: error.issues }, 'Request validation failed');
    return NextResponse.json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Please check the submitted fields.',
        details: { fields: error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })) },
      },
    }, { status: 422 });
  }
  logger.error({ err: error }, 'Unhandled API error');
  return NextResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'An internal error occurred.' } }, { status: 500 });
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AppError(400, 'BAD_REQUEST', 'Request body must be valid JSON.');
  }
}
