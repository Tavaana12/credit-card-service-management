import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';
import { PG_POOL } from './database.constants';
@Module({ providers: [{ provide: PG_POOL, inject: [ConfigService], useFactory: (config: ConfigService) => {
 const connectionString = config.get<string>('DATABASE_URL');
 if (!connectionString) throw new Error('DATABASE_URL is required');
 return new Pool({ connectionString, max: Number(config.get('DB_POOL_MAX') ?? 10), idleTimeoutMillis: 30000, connectionTimeoutMillis: 5000, ssl: config.get('DB_SSL') === 'true' ? { rejectUnauthorized: true } : undefined });
} }], exports: [PG_POOL] })
export class DatabaseModule {}
