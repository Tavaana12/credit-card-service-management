import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.constants';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

const CUSTOMER_FIELDS = `c.id, c.full_name, c.phone, c.address, c.opening_balance::text AS opening_balance,
 c.notes, c.is_active, c.created_at, c.updated_at,
 COALESCE(b.total_outgoing, 0)::text AS total_outgoing,
 COALESCE(b.total_incoming, 0)::text AS total_incoming,
 COALESCE(b.current_balance, c.opening_balance)::text AS current_balance`;

@Injectable()
export class CustomersService {
 constructor(@Inject(PG_POOL) private readonly db: Pool) {}

 async create(dto: CreateCustomerDto) {
  const fullName = dto.fullName.trim();
  const phone = dto.phone?.trim() || null;
  const address = dto.address?.trim() || null;
  const openingBalance = dto.openingBalance || '0';
  const notes = dto.notes?.trim() || null;
  const result = await this.db.query(
   'INSERT INTO customers (full_name, phone, address, opening_balance, notes) VALUES ($1, $2, $3, $4::numeric, $5) RETURNING id, full_name, phone, address, opening_balance::text AS opening_balance, notes, is_active, created_at, updated_at',
   [fullName, phone, address, openingBalance, notes],
  );
  return result.rows[0];
 }

 async findAll(search?: string) {
  const term = search?.trim();
  const where = term
   ? `WHERE c.is_active = TRUE AND (c.full_name ILIKE $1 ESCAPE E'\\' OR c.phone ILIKE $1 ESCAPE E'\\' OR c.address ILIKE $1 ESCAPE E'\\')`
   : 'WHERE c.is_active = TRUE';
  const escaped = term?.replace(/[\\\\%_]/g, (value) => `\\${value}`);
  const result = await this.db.query(
   `SELECT ${CUSTOMER_FIELDS} FROM customers c LEFT JOIN customer_balances b ON b.customer_id = c.id ${where} ORDER BY c.full_name ASC LIMIT 100`,
   term ? [`%${escaped}%`] : [],
  );
  return result.rows;
 }

 async getBalance(id: string) {
  const result = await this.db.query(
   `SELECT customer_id, opening_balance::text AS opening_balance,
    total_outgoing::text AS total_outgoing, total_incoming::text AS total_incoming,
    current_balance::text AS current_balance
    FROM customer_balances WHERE customer_id = $1`, [id],
  );
  if (!result.rows[0]) throw new NotFoundException('مشتری پیدا نشد');
  return result.rows[0];
 }

 async getStatement(id: string) {
  const customerResult = await this.db.query(
   'SELECT id, full_name, phone, address, opening_balance::text AS opening_balance FROM customers WHERE id = $1',
   [id],
  );
  if (!customerResult.rows[0]) throw new NotFoundException('مشتری پیدا نشد');
  const transactionsResult = await this.db.query(
   `SELECT t.id, t.transaction_type, t.amount::text AS amount, t.currency_code,
    t.transaction_date, t.external_reference, t.description, t.status,
    t.approved_by, t.approved_at, t.created_at,
    (c.opening_balance + COALESCE(SUM(
      CASE WHEN t.transaction_type = 'outgoing' THEN t.amount ELSE -t.amount END
     ) OVER (
      ORDER BY t.transaction_date, t.created_at, t.id
      ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
     ), 0))::text AS previous_balance,
    (c.opening_balance + SUM(
      CASE WHEN t.transaction_type = 'outgoing' THEN t.amount ELSE -t.amount END
     ) OVER (
      ORDER BY t.transaction_date, t.created_at, t.id
      ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
     ))::text AS current_balance
    FROM transactions t
    JOIN customers c ON c.id = t.customer_id
    WHERE t.customer_id = $1 AND t.status = 'posted'
    ORDER BY t.transaction_date ASC, t.created_at ASC, t.id ASC`,
   [id],
  );
  return { customer: customerResult.rows[0], transactions: transactionsResult.rows };
 }

 async findOne(id: string) {
  const result = await this.db.query(
   `SELECT ${CUSTOMER_FIELDS} FROM customers c LEFT JOIN customer_balances b ON b.customer_id = c.id WHERE c.id = $1`, [id],
  );
  if (!result.rows[0]) throw new NotFoundException('مشتری پیدا نشد');
  return result.rows[0];
 }

 async update(id: string, dto: UpdateCustomerDto) {
  const fields: string[] = [];
  const values: unknown[] = [];
  const add = (column: string, value: unknown) => { values.push(value); fields.push(`${column} = $${values.length}`); };
  if (dto.fullName !== undefined) add('full_name', dto.fullName.trim());
  if (dto.phone !== undefined) add('phone', dto.phone?.trim() || null);
  if (dto.address !== undefined) add('address', dto.address?.trim() || null);
  if (dto.openingBalance !== undefined) add('opening_balance', dto.openingBalance);
  if (dto.notes !== undefined) add('notes', dto.notes?.trim() || null);
  if (dto.isActive !== undefined) add('is_active', dto.isActive);
  if (fields.length === 0) return this.findOne(id);
  values.push(id);
  const result = await this.db.query(
   `UPDATE customers SET ${fields.join(', ')}, updated_at = now() WHERE id = $${values.length} RETURNING id`,
   values,
  );
  if (!result.rows[0]) throw new NotFoundException('مشتری پیدا نشد');
  return this.findOne(id);
 }

 async deactivate(id: string) {
  const result = await this.db.query('UPDATE customers SET is_active = FALSE, updated_at = now() WHERE id = $1 RETURNING id, is_active', [id]);
  if (!result.rows[0]) throw new NotFoundException('مشتری پیدا نشد');
  return result.rows[0];
 }
}
