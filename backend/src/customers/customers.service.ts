import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.constants';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

@Injectable()
export class CustomersService {
 constructor(@Inject(PG_POOL) private readonly db: Pool) {}

 async create(dto: CreateCustomerDto) {
  const fullName = dto.fullName.trim();
  const phone = dto.phone?.trim() || null;
  const notes = dto.notes?.trim() || null;
  const result = await this.db.query(
   'INSERT INTO customers (full_name, phone, notes) VALUES ($1, $2, $3) RETURNING id, full_name, phone, notes, is_active, created_at, updated_at',
   [fullName, phone, notes],
  );
  return result.rows[0];
 }

 async findAll(search?: string) {
  const term = search?.trim();
  if (!term) {
   const result = await this.db.query('SELECT id, full_name, phone, notes, is_active, created_at, updated_at FROM customers WHERE is_active = TRUE ORDER BY full_name ASC LIMIT 100');
   return result.rows;
  }
  const escaped = term.replace(/[\\%_]/g, (value) => `\\${value}`);
  const result = await this.db.query(
   "SELECT id, full_name, phone, notes, is_active, created_at, updated_at FROM customers WHERE is_active = TRUE AND (full_name ILIKE $1 ESCAPE E'\\\\' OR phone ILIKE $1 ESCAPE E'\\\\') ORDER BY full_name ASC LIMIT 100",
   [`%${escaped}%`],
  );
  return result.rows;
 }

 async findOne(id: string) {
  const result = await this.db.query('SELECT id, full_name, phone, notes, is_active, created_at, updated_at FROM customers WHERE id = $1', [id]);
  if (!result.rows[0]) throw new NotFoundException('مشتری پیدا نشد');
  return result.rows[0];
 }

 async update(id: string, dto: UpdateCustomerDto) {
  const fields: string[] = [];
  const values: unknown[] = [];
  const add = (column: string, value: unknown) => { values.push(value); fields.push(`${column} = $${values.length}`); };
  if (dto.fullName !== undefined) add('full_name', dto.fullName.trim());
  if (dto.phone !== undefined) add('phone', dto.phone?.trim() || null);
  if (dto.notes !== undefined) add('notes', dto.notes?.trim() || null);
  if (dto.isActive !== undefined) add('is_active', dto.isActive);
  if (fields.length === 0) return this.findOne(id);
  values.push(id);
  const result = await this.db.query(
   `UPDATE customers SET ${fields.join(', ')}, updated_at = now() WHERE id = $${values.length} RETURNING id, full_name, phone, notes, is_active, created_at, updated_at`,
   values,
  );
  if (!result.rows[0]) throw new NotFoundException('مشتری پیدا نشد');
  return result.rows[0];
 }

 async deactivate(id: string) {
  const result = await this.db.query('UPDATE customers SET is_active = FALSE, updated_at = now() WHERE id = $1 RETURNING id, is_active', [id]);
  if (!result.rows[0]) throw new NotFoundException('مشتری پیدا نشد');
  return result.rows[0];
 }
}
