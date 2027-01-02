import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.constants';
import { CreateTransactionDraftDto } from './dto/create-transaction-draft.dto';

@Injectable()
export class TransactionsService {
 constructor(@Inject(PG_POOL) private readonly db: Pool) {}

 async createDraft(userId: string, dto: CreateTransactionDraftDto) {
  const result = await this.db.query(
   `WITH created AS (
    INSERT INTO transactions
     (transaction_type, customer_id, counterparty_id, amount, currency_code, transaction_date, external_reference, description, status, created_by)
    SELECT $1, c.id, cp.id, $4::numeric, 'AFN', $5::date, $6, $7, 'draft', $8
    FROM customers c
    LEFT JOIN counterparties cp ON cp.id = $3::uuid AND cp.is_active = TRUE
    WHERE c.id = $2::uuid AND c.is_active = TRUE AND ($3::uuid IS NULL OR cp.id IS NOT NULL)
    RETURNING id, transaction_type, customer_id, counterparty_id, amount::text AS amount, currency_code, transaction_date, external_reference, description, status, created_by, created_at
   ),
   logged AS (
    INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, after_data)
    SELECT $8, 'transaction.draft.created', 'transaction', created.id, to_jsonb(created)
    FROM created
   )
   SELECT * FROM created`,
   [dto.transactionType, dto.customerId, dto.counterpartyId || null, dto.amount, dto.transactionDate, dto.externalReference?.trim() || null, dto.description?.trim() || null, userId],
  );
  if (!result.rows[0]) throw new NotFoundException('مشتری یا شرکت فعال پیدا نشد');
  return result.rows[0];
 }

 async approveDraft(userId: string, transactionId: string) {
  const client = await this.db.connect();
  try {
   await client.query('BEGIN');
   const result = await client.query(
    `UPDATE transactions
     SET status = 'posted', approved_by = $2, approved_at = now(), updated_at = now()
     WHERE id = $1 AND status = 'draft'
     RETURNING id, transaction_type, customer_id, amount::text AS amount,
      currency_code, transaction_date, status, approved_by, approved_at`,
    [transactionId, userId],
   );
   if (!result.rows[0]) {
    const existing = await client.query('SELECT status FROM transactions WHERE id = $1', [transactionId]);
    if (!existing.rows[0]) throw new NotFoundException('تراکنش پیدا نشد');
    throw new ConflictException('این تراکنش دیگر در حالت انتظار نیست');
   }
   await client.query(
    `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, after_data)
     VALUES ($1, 'transaction.draft.approved', 'transaction', $2, $3::jsonb)`,
    [userId, transactionId, JSON.stringify(result.rows[0])],
   );
   await client.query('COMMIT');
   return result.rows[0];
  } catch (error) {
   await client.query('ROLLBACK');
   throw error;
  } finally {
   client.release();
  }
 }

 async findDrafts() {
  const result = await this.db.query(
   `SELECT t.id, t.transaction_type, t.customer_id, c.full_name AS customer_name,
    t.counterparty_id, cp.name AS counterparty_name, t.amount::text AS amount, t.currency_code,
    t.transaction_date, t.external_reference, t.description, t.status, t.created_at
    FROM transactions t JOIN customers c ON c.id = t.customer_id
    LEFT JOIN counterparties cp ON cp.id = t.counterparty_id
    WHERE t.status = 'draft' ORDER BY t.transaction_date DESC, t.created_at DESC LIMIT 200`,
  );
  return result.rows;
 }

 async findCounterparties() {
  const result = await this.db.query(
   'SELECT id, code, name, category FROM counterparties WHERE is_active = TRUE ORDER BY name ASC',
  );
  return result.rows;
 }
}
