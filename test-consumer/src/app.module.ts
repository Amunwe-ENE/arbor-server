import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthzModule } from '@arbor-authz/nestjs';
import { TestEntityResolver } from './authz/test-entity-resolver';
import { TestPrincipalResolver } from './authz/test-principal-resolver';
import { PaymentsController } from './payments.controller';
import { FakeAuthMiddleware } from './fake-auth.middleware';
import { MiddlewareConsumer, NestModule } from '@nestjs/common';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AuthzModule.forRoot({
      serviceUrl: process.env.AUTHZ_SERVICE_URL || 'http://localhost:3100',
      entityResolver: TestEntityResolver,
      principalResolver: TestPrincipalResolver,
    }),
  ],
  controllers: [PaymentsController],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(FakeAuthMiddleware).forRoutes('*');
  }
}
