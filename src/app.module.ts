import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PoliciesModule } from './policies/policies.module';
import { SchemaModule } from './schema/schema.module';
import { CedarModule } from './cedar/cedar.module';
import { SigningModule } from './signing/signing.module';
import { AuthorizeModule } from './authorize/authorize.module';
import { AuditModule } from './audit/audit.module';
import { AdminAuthModule } from './admin-auth/admin-auth.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get('DATABASE_HOST', 'localhost'),
        port: config.get<number>('DATABASE_PORT', 5432),
        database: config.get('DATABASE_NAME', 'authz'),
        username: config.get('DATABASE_USER', 'authz'),
        password: config.get('DATABASE_PASSWORD', 'secret'),
        autoLoadEntities: true,
        synchronize: false,
        migrations: ['dist/migrations/*.js'],
        migrationsRun: true,
      }),
    }),
    CedarModule,
    PoliciesModule,
    SchemaModule,
    SigningModule,
    AuthorizeModule,
    AuditModule,
    AdminAuthModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
