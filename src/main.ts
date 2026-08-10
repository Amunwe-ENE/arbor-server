import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { existsSync } from 'fs';
import { extname, join } from 'path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.enableCors({
    origin: true,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Arbor — Cedar Authorization Platform')
    .setDescription('Project-agnostic Cedar authorization with signed decisions')
    .setVersion('0.1.0')
    .addApiKey({ type: 'apiKey', name: 'x-api-key', in: 'header' }, 'admin-api-key')
    .addTag('authorize', 'Authorization evaluation endpoints')
    .addTag('policies', 'Cedar policy management')
    .addTag('schema', 'Cedar schema management')
    .addTag('audit', 'Authorization audit log')
    .addTag('keys', 'JWKS public key distribution')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api-docs', app, document);

  // The admin UI is prerendered by `nuxt generate` and copied here by the Docker
  // build. Absent in local dev, where the UI runs on its own Nuxt dev server.
  const adminUiPath = join(__dirname, '..', 'public', 'admin');
  const adminUiBundled = existsSync(adminUiPath);
  if (adminUiBundled) {
    app.useStaticAssets(adminUiPath, { prefix: '/admin' });

    // Routes that could not be prerendered (e.g. /admin/policies/:id) fall back
    // to the SPA entry point so the client-side router can resolve them.
    app.use('/admin', (req: any, res: any, next: any) => {
      if (req.method !== 'GET' || extname(req.path)) return next();
      res.sendFile('200.html', { root: adminUiPath });
    });
  }

  const port = process.env.PORT || 3100;
  await app.listen(port);
  console.log(`Arbor server running on port ${port}`);
  console.log(`Swagger UI at http://localhost:${port}/api-docs`);
  if (adminUiBundled) {
    console.log(`Admin UI at http://localhost:${port}/admin`);
  }
}
bootstrap();
