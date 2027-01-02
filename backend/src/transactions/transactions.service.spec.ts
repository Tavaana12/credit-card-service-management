import { ConflictException, NotFoundException } from '@nestjs/common';
import { TransactionsService } from './transactions.service';

describe('TransactionsService', () => {
 const client = { query: jest.fn(), release: jest.fn() };
 const db = { query: jest.fn(), connect: jest.fn() };
 let service: TransactionsService;
 beforeEach(() => { jest.clearAllMocks(); db.connect.mockResolvedValue(client); service = new TransactionsService(db as any); });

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
 it('approves a pending draft atomically and records the approving manager', async () => {
  client.query.mockResolvedValueOnce({ rows: [] }); // BEGIN
  client.query.mockResolvedValueOnce({ rows: [{ id: 't1', status: 'posted', approved_by: 'admin-1' }] });
  client.query.mockResolvedValueOnce({ rows: [] }); // audit
  client.query.mockResolvedValueOnce({ rows: [] }); // COMMIT
  await expect(service.approveDraft('admin-1', 't1')).resolves.toMatchObject({ id: 't1', status: 'posted', approved_by: 'admin-1' });
  expect(client.query.mock.calls[1][0]).toContain("WHERE id = $1 AND status = 'draft'");
  expect(client.query.mock.calls[2][0]).toContain("transaction.draft.approved");
  expect(client.query).toHaveBeenLastCalledWith('COMMIT');
  expect(client.release).toHaveBeenCalled();
 });

 it('does not approve a transaction that is already processed', async () => {
  client.query.mockResolvedValueOnce({ rows: [] }); // BEGIN
  client.query.mockResolvedValueOnce({ rows: [] }); // UPDATE
  client.query.mockResolvedValueOnce({ rows: [{ status: 'posted' }] }); // existing
  client.query.mockResolvedValueOnce({ rows: [] }); // ROLLBACK
  await expect(service.approveDraft('admin-1', 't1')).rejects.toBeInstanceOf(ConflictException);
  expect(client.query).toHaveBeenLastCalledWith('ROLLBACK');
 });

 it('returns not found when the pending transaction does not exist', async () => {
  client.query.mockResolvedValueOnce({ rows: [] }); // BEGIN
  client.query.mockResolvedValueOnce({ rows: [] }); // UPDATE
  client.query.mockResolvedValueOnce({ rows: [] }); // existing
  client.query.mockResolvedValueOnce({ rows: [] }); // ROLLBACK
  await expect(service.approveDraft('admin-1', 'missing')).rejects.toBeInstanceOf(NotFoundException);
 });

});
