import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.constants';
import { CreateCustomerExternalIdDto } from './dto/create-customer-external-id.dto';

@Injectable()
export class CustomerExternalIdsService {
 constructor(@Inject(PG_POOL) private readonly db: Pool) {}
 async create(customerId: string, dto: CreateCustomerExternalIdDto) {
  try {
   const result = await this.db.query('INSERT INTO customer_external_ids (customer_id, provider_code, external_id) SELECT id, $2, $3 FROM customers WHERE id = $1 AND is_active = TRUE RETURNING id, customer_id, provider_code, external_id, is_active, created_at', [customerId, dto.providerCode, dto.externalId.trim()]);
   if (!result.rows[0]) throw new NotFoundException('مشتری فعال پیدا نشد');
   return result.rows[0];
  } catch (error) {
   if ((error as { code?: string }).code === '23505') throw new ConflictException('این شناسه برای این سرویس قبلاً ثبت شده است');
   throw error;
  }
 }
 async findAll(customerId: string) {
  const result = await this.db.query('SELECT id, customer_id, provider_code, external_id, is_active, created_at FROM customer_external_ids WHERE customer_id = $1 AND is_active = TRUE ORDER BY provider_code, external_id', [customerId]);
  return result.rows;
 }
 async deactivate(customerId: string, id: string) {
  const result = await this.db.query('UPDATE customer_external_ids SET is_active = FALSE WHERE customer_id = $1 AND id = $2 AND is_active = TRUE RETURNING id, is_active', [customerId, id]);
  if (!result.rows[0]) throw new NotFoundException('شناسه فعال پیدا نشد');
  return result.rows[0];
 }
}
