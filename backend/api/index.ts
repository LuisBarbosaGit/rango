import 'reflect-metadata';
import express, { type Express } from 'express';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import { AppModule } from '../dist/app.module.js';

let cachedServer: Express | null = null;

async function getServer(): Promise<Express> {
  if (cachedServer) return cachedServer;

  const expressApp = express();
  const app = await NestFactory.create(AppModule, new ExpressAdapter(expressApp), {
    logger: ['error', 'warn'],
  });
  app.enableCors({ origin: true, credentials: true });
  await app.init();

  cachedServer = expressApp;
  return expressApp;
}

export default async function handler(req: express.Request, res: express.Response) {
  const server = await getServer();
  return server(req, res);
}
