import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.constants';

@Injectable()
export class ReportsService {
  constructor(@Inject(PG_POOL) private readonly db: Pool) {}

  private assertDate(value: string, field: string) {
    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) {
      throw new BadRequestException(`${field} باید با فرمت YYYY-MM-DD باشد`);
    }
    const parsed = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
      throw new BadRequestException(`${field} معتبر نیست`);
    }
  }

  async getSummary(from: string, to: string) {
    this.assertDate(from, 'تاریخ شروع');
    this.assertDate(to, 'تاریخ پایان');
    if (from > to) throw new BadRequestException('تاریخ شروع نباید بعد از تاریخ پایان باشد');

    const dailyResult = await this.db.query(
      `SELECT t.transaction_date::text AS report_date,
        COALESCE(SUM(t.amount) FILTER (WHERE t.transaction_type = 'outgoing'), 0)::text AS outgoing_total,
        COALESCE(SUM(t.amount) FILTER (WHERE t.transaction_type = 'incoming'), 0)::text AS incoming_total
       FROM transactions t
       WHERE t.status = 'posted' AND t.transaction_date BETWEEN $1::date AND $2::date
       GROUP BY t.transaction_date
       ORDER BY t.transaction_date ASC`,
      [from, to],
    );
    const totalsResult = await this.db.query(
      `SELECT
        COALESCE(SUM(t.amount) FILTER (WHERE t.transaction_type = 'outgoing'), 0)::text AS total_outgoing,
        COALESCE(SUM(t.amount) FILTER (WHERE t.transaction_type = 'incoming'), 0)::text AS total_incoming
       FROM transactions t
       WHERE t.status = 'posted' AND t.transaction_date BETWEEN $1::date AND $2::date`,
      [from, to],
    );
    const receivableResult = await this.db.query(
      `SELECT COALESCE(SUM(current_balance), 0)::text AS total_receivable
       FROM customer_balances b
       JOIN customers c ON c.id = b.customer_id
       WHERE c.is_active = TRUE`,
    );

    return {
      from,
      to,
      daily: dailyResult.rows,
      totals: {
        outgoing: totalsResult.rows[0]?.total_outgoing ?? '0',
        incoming: totalsResult.rows[0]?.total_incoming ?? '0',
        receivable: receivableResult.rows[0]?.total_receivable ?? '0',
      },
    };
  }
}
