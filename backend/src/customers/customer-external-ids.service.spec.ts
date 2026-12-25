import { ConflictException, NotFoundException } from '@nestjs/common';
import { CustomerExternalIdsService } from './customer-external-ids.service';

describe('CustomerExternalIdsService', () => {
 const db = { query: jest.fn() };
 let service: CustomerExternalIdsService;
 beforeEach(() => { jest.clearAllMocks(); service = new CustomerExternalIdsService(db as any); });
 it('adds a trimmed external id for a valid provider', async () => {
  db.query.mockResolvedValueOnce({ rows: [{ id: 'x1', provider_code: 'afghan_pay', external_id: 'A-12' }] });
  await expect(service.create('c1', { providerCode: 'afghan_pay', externalId: ' A-12 ' })).resolves.toMatchObject({ id: 'x1' });
  expect(db.query).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO customer_external_ids'), ['c1', 'afghan_pay', 'A-12']);
 });
 it('maps duplicate provider ids to a conflict response', async () => {
  db.query.mockRejectedValueOnce({ code: '23505' });
  await expect(service.create('c1', { providerCode: 'active', externalId: 'same' })).rejects.toBeInstanceOf(ConflictException);
 });
 it('lists only active ids for a customer', async () => {
  db.query.mockResolvedValueOnce({ rows: [] });
  await service.findAll('c1');
  expect(db.query).toHaveBeenCalledWith(expect.stringContaining('is_active = TRUE'), ['c1']);
 });
 it('deactivates an id without deleting its record', async () => {
  db.query.mockResolvedValueOnce({ rows: [{ id: 'x1', is_active: false }] });
  await service.deactivate('c1', 'x1');
  expect(db.query).toHaveBeenCalledWith(expect.stringContaining('SET is_active = FALSE'), ['c1', 'x1']);
 });
});
