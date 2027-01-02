import { NotFoundException } from '@nestjs/common';
import { CustomersService } from './customers.service';

describe('CustomersService', () => {
  const db = { query: jest.fn() };
  let service: CustomersService;
  beforeEach(() => { jest.clearAllMocks(); service = new CustomersService(db as any); });

  it('creates a customer with trimmed profile and opening balance fields', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ id: 'c1', full_name: 'Ali', phone: '0700000000', address: 'Herat' }] });
    await expect(service.create({ fullName: ' Ali ', phone: ' 0700000000 ', address: ' Herat ', openingBalance: '125.50' })).resolves.toMatchObject({ id: 'c1' });
    expect(db.query).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO customers'), ['Ali', '0700000000', 'Herat', '125.50', null]);
  });

  it('lists customers with safe parameterized search across name, phone and address', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });
    await service.findAll('Ali%');
    expect(db.query).toHaveBeenCalledWith(expect.stringContaining('c.address ILIKE'), ['%Ali\\%%']);
  });

  it('throws when customer does not exist', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });
    await expect(service.findOne('missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('updates only supplied profile fields and reloads calculated balance', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ id: 'c1' }] });
    db.query.mockResolvedValueOnce({ rows: [{ id: 'c1', address: 'New address', current_balance: '20' }] });
    await expect(service.update('c1', { address: ' New address ' })).resolves.toMatchObject({ current_balance: '20' });
    expect(db.query).toHaveBeenNthCalledWith(1, expect.stringContaining('address = $1'), ['New address', 'c1']);
  });

  it('returns the approved customer balance breakdown from posted transactions only', async () => {
    db.query.mockResolvedValueOnce({ rows: [{
      customer_id: 'c1', opening_balance: '1000.00',
      total_outgoing: '500.00', total_incoming: '200.00',
      current_balance: '1300.00'
    }] });
    await expect(service.getBalance('c1')).resolves.toEqual({
      customer_id: 'c1', opening_balance: '1000.00',
      total_outgoing: '500.00', total_incoming: '200.00',
      current_balance: '1300.00'
    });
    expect(db.query).toHaveBeenCalledWith(expect.stringContaining('FROM customer_balances'), ['c1']);
  });

  it('returns a chronological statement with running balances from posted transactions', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ id: 'c1', full_name: 'Ali', opening_balance: '1000.00' }] });
    db.query.mockResolvedValueOnce({ rows: [
      { id: 't1', transaction_type: 'outgoing', amount: '500.00', previous_balance: '1000.00', current_balance: '1500.00', status: 'posted' },
      { id: 't2', transaction_type: 'incoming', amount: '200.00', previous_balance: '1500.00', current_balance: '1300.00', status: 'posted' }
    ] });
    await expect(service.getStatement('c1')).resolves.toMatchObject({
      customer: { id: 'c1', full_name: 'Ali', opening_balance: '1000.00' },
      transactions: [
        { id: 't1', previous_balance: '1000.00', current_balance: '1500.00' },
        { id: 't2', previous_balance: '1500.00', current_balance: '1300.00' }
      ]
    });
    expect(db.query.mock.calls[1][0]).toContain("t.status = 'posted'");
    expect(db.query.mock.calls[1][0]).toContain('ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING');
  });

  it('rejects statement lookup for a missing customer', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });
    await expect(service.getStatement('missing')).rejects.toBeInstanceOf(NotFoundException);
    expect(db.query).toHaveBeenCalledTimes(1);
  });

  it('rejects balance lookup for a customer without a balance record', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });
    await expect(service.getBalance('missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('deactivates instead of deleting customer history', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ id: 'c1', is_active: false }] });
    await service.deactivate('c1');
    expect(db.query).toHaveBeenCalledWith(expect.stringContaining('SET is_active = FALSE'), ['c1']);
  });
});
