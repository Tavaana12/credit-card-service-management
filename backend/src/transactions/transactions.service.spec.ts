import { NotFoundException } from '@nestjs/common';
import { TransactionsService } from './transactions.service';

describe('TransactionsService', () => {
 const db = { query: jest.fn() };
 let service: TransactionsService;
 beforeEach(() => { jest.clearAllMocks(); service = new TransactionsService(db as any); });

 it('creates an outgoing draft without posting ledger entries', async () => {
  db.query.mockResolvedValueOnce({ rows: [{ id: 't1', status: 'draft', transaction_type: 'outgoing', amount: '250' }] });
  const result = await service.createDraft('user-1', {
   transactionType: 'outgoing', customerId: 'customer-1', counterpartyId: 'company-1',
   amount: '250', transactionDate: '2026-12-25', externalReference: 'REF-1', description: 'test'
  });
  expect(result).toMatchObject({ id: 't1', status: 'draft' });
  expect(db.query).toHaveBeenCalledWith(expect.stringContaining("'draft'"), [
   'outgoing', 'customer-1', 'company-1', '250', '2026-12-25', 'REF-1', 'test', 'user-1'
  ]);
  expect(db.query.mock.calls[0][0]).not.toMatch(/INSERT INTO ledger_entries/i);
  expect(db.query.mock.calls[0][0]).toMatch(/INSERT INTO audit_logs/i);
 });

 it('rejects a draft when the customer or selected counterparty is inactive or missing', async () => {
  db.query.mockResolvedValueOnce({ rows: [] });
  await expect(service.createDraft('user-1', {
   transactionType: 'incoming', customerId: 'customer-404', amount: '10', transactionDate: '2026-12-25'
  })).rejects.toBeInstanceOf(NotFoundException);
 });
});
