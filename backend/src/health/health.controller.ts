import { Controller, Get, Inject } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.constants';
@Controller('health')
export class HealthController {
 constructor(@Inject(PG_POOL) private readonly pool: Pool) {}
 @Get() async check() { await this.pool.query('SELECT 1'); return { status: 'ok', database: 'connected', timestamp: new Date().toISOString() }; }
}
