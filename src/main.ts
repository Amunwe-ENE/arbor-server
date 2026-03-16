import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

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

  const port = process.env.PORT || 3100;
  await app.listen(port);
  console.log(`Arbor server running on port ${port}`);
  console.log(`Swagger UI at http://localhost:${port}/api-docs`);
}
bootstrap();
