import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DrizzleModule } from '@nestjs/drizzle';
import { createObserveModule } from '@nestjs/observe';
import { drizzle } from 'drizzle-orm/node-postgres';
import { envSchema, type Env } from './config.js';
import { NotesModule } from './notes/notes.module.js';
import { AuthenticationModule } from '@nestjs/authentication';
import { UsersModule } from './users/users.module.js';
import { AuthModule } from './auth/auth.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
	imports: [
		// First, so it shuts down last and still sends what the other modules did.
		ObserveModule.forRoot({
			// Empty until `npx @nestjs/observe link` writes the key pair into .env: the SDK then sends nothing.
			appKey: process.env.OBSERVE_APP_KEY ?? '',
			appSecret: process.env.OBSERVE_APP_SECRET ?? '',
			serviceId: 'notes-api',
		}),
		ConfigModule.forRoot({ isGlobal: true, validationSchema: envSchema }),
		DrizzleModule.forRootAsync({
			inject: [ConfigService],
			useFactory: (config: ConfigService<Env, true>) => ({
				drizzle,
				connection: config.get('DATABASE_URL', { infer: true }),
			}),
		}),
		AuthenticationModule.forRootAsync({
			inject: [ConfigService],
			useFactory: (config: ConfigService<Env, true>) => ({
				accessToken: {
					key: config.get('JWT_SECRET', { infer: true }),
					issuer: 'notes-api',
					audience: 'notes-api',
					ttl: '15m',
				},
				refreshToken: { ttl: '30d', absoluteTtl: '90d' },
			}),
		}),
		UsersModule,
		AuthModule,
		NotesModule,
	],
	providers: [{ provide: APP_PIPE, useClass: StandardSchemaValidationPipe }],
})
export class AppModule {}
