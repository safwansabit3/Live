import pino from 'pino';

export const logger = pino({
  level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
  base: { service: 'SynovioLive-live-room' },
  redact: { paths: ['req.headers.authorization', 'password', 'customToken'], censor: '[REDACTED]' },
});
