import { NotFoundException } from '@nestjs/common';
import { CustomersService } from './customers.service';

describe('CustomersService', () => {
  const db = { query: jest.fn() };
  let service: CustomersService;
  beforeEach(() => { jest.clearAllMocks(); service = new CustomersService(db as any); });

  it('creates a customer with trimmed fields', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ id: 'c1', full_name: 'Ali', phone: '0700000000' }] });
    await expect(service.create({ fullName: ' Ali ', phone: ' 0700000000 ' })).resolves.toMatchObject({ id: 'c1' });
    expect(db.query).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO customers'), ['Ali', '0700000000', null]);
  });

  it('lists customers with safe parameterized search', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });
    await service.findAll('Ali%');
    expect(db.query).toHaveBeenCalledWith(expect.stringContaining('ILIKE'), ['%Ali\\%%']);
  });

  it('throws when customer does not exist', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });
    await expect(service.findOne('missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('updates only supplied fields', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ id: 'c1', full_name: 'New name' }] });
    await service.update('c1', { fullName: ' New name ' });
    expect(db.query).toHaveBeenCalledWith(expect.stringContaining('full_name = $1'), ['New name', 'c1']);
  });

  it('deactivates instead of deleting customer history', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ id: 'c1', is_active: false }] });
    await service.deactivate('c1');
    expect(db.query).toHaveBeenCalledWith(expect.stringContaining('SET is_active = FALSE'), ['c1']);
  });
});
