import cors from '@fastify/cors';
import { DEFAULT_LOCALE, type ApiErrorEnvelope, type SupportedLocale } from '@vetflow/shared';
import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';
import { z } from 'zod';
import { getSystemErrorMessage, resolveLocale } from './lib/i18n.js';
import { createLoggerOptions } from './lib/logger.js';

declare module 'fastify' {
  interface FastifyRequest {
    locale: SupportedLocale;
  }
}

export const HealthResponseSchema = z.object({
  status: z.literal('ok'),
  locale: z.enum(['es', 'en']),
});

export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export interface BuildAppOptions {
  logger?: FastifyServerOptions['logger'];
}

export function buildApp(options: BuildAppOptions = {}): FastifyInstance {
  const app = Fastify({
    logger: options.logger ?? createLoggerOptions(),
  });

  app.register(cors, {
    origin: process.env.CORS_ORIGIN ?? true,
  });

  app.decorateRequest('locale', DEFAULT_LOCALE);

  app.addHook('onRequest', async (request) => {
    const locale = resolveLocale(request.headers['accept-language']);
    request.locale = locale;
    request.log = request.log.child({
      requestId: request.id,
      locale,
    });
  });

  app.setNotFoundHandler(async (request, reply) => {
    const payload: ApiErrorEnvelope = {
      error: {
        code: 'NOT_FOUND',
        message: getSystemErrorMessage('NOT_FOUND', request.locale),
        details: [],
      },
    };
    return reply.status(404).send(payload);
  });

  app.setErrorHandler(async (error, request, reply) => {
    request.log.error({ err: error }, 'Unhandled request error');
    const statusCode =
      typeof (error as { statusCode?: unknown }).statusCode === 'number'
        ? (error as { statusCode: number }).statusCode
        : 500;
    const code = statusCode === 400 ? 'VALIDATION_ERROR' : 'INTERNAL_ERROR';
    const payload: ApiErrorEnvelope = {
      error: {
        code,
        message: getSystemErrorMessage(code, request.locale),
        details: [],
      },
    };
    return reply.status(statusCode).send(payload);
  });

  app.get('/api/v1/health', async (request): Promise<HealthResponse> => {
    return HealthResponseSchema.parse({
      status: 'ok',
      locale: request.locale,
    });
  });

  return app;
}
