import type { FastifyServerOptions } from 'fastify';

export function createLoggerOptions(): FastifyServerOptions['logger'] {
  const isTest = process.env.NODE_ENV === 'test' || Boolean(process.env.VITEST);

  return {
    level: process.env.LOG_LEVEL ?? (isTest ? 'silent' : 'info'),
    base: {
      service: 'vetflow-backend',
    },
    redact: {
      paths: ['req.headers.authorization', 'req.headers.cookie'],
      censor: '[REDACTED]',
    },
  };
}
