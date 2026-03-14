import 'reflect-metadata';
import { NestFactory }    from '@nestjs/core';
import { AppModule }      from './app.module';
import { WsAdapter }      from '@nestjs/platform-ws';
import rateLimit          from 'express-rate-limit';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // CORS
  app.enableCors({ origin: process.env.FRONTEND_URL || '*' });

  // Global prefix for REST endpoints
  app.setGlobalPrefix('api');

  // Rate limiting
  app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 300, standardHeaders: true }));

  // WebSocket adapter (ws — compatible with /ws/ssh and /ws/agent)
  app.useWebSocketAdapter(new WsAdapter(app));

  const port = process.env.PORT || 3000;
  await app.listen(port, '0.0.0.0');
  console.log(`FleetOps API → http://0.0.0.0:${port}`);
}

bootstrap();
