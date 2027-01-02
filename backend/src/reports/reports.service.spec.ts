import { BadRequestException } from '@nestjs/common';
import { ReportsService } from './reports.service';

describe('ReportsService', () => {
  const db = { query: jest.fn() };
  let service: ReportsService;
  beforeEach(() => { jest.clearAllMocks(); service = new ReportsService(db as any); });

  it('returns posted daily totals and the customer receivable balance for a date range', async () => {
    db.query.mockResolvedValueOnce({ rows: [
      { report_date: '2027-01-02', outgoing_total: '1200.00', incoming_total: '300.00' },
      { report_date: '2027-01-03', outgoing_total: '500.00', incoming_total: '100.00' },
    ] });
    db.query.mockResolvedValueOnce({ rows: [{ total_outgoing: '1700.00', total_incoming: '400.00' }] });
    db.query.mockResolvedValueOnce({ rows: [{ total_receivable: '2300.00' }] });

    await expect(service.getSummary('2027-01-02', '2027-01-03')).resolves.toEqual({
      from: '2027-01-02', to: '2027-01-03',
      daily: [
        { report_date: '2027-01-02', outgoing_total: '1200.00', incoming_total: '300.00' },
        { report_date: '2027-01-03', outgoing_total: '500.00', incoming_total: '100.00' },
      ],
      totals: { outgoing: '1700.00', incoming: '400.00', receivable: '2300.00' },
    });
    expect(db.query.mock.calls[0][0]).toContain("t.status = 'posted'");
    expect(db.query.mock.calls[1][0]).toContain("t.status = 'posted'");
    expect(db.query.mock.calls[2][0]).toContain('customer_balances');
    expect(db.query.mock.calls[0][1]).toEqual(['2027-01-02', '2027-01-03']);
  });

  it('rejects invalid dates', async () => {
    await expect(service.getSummary('2027-02-30', '2027-03-01')).rejects.toBeInstanceOf(BadRequestException);
    expect(db.query).not.toHaveBeenCalled();
  });

  it('rejects a date range whose start is after its end', async () => {
    await expect(service.getSummary('2027-01-04', '2027-01-03')).rejects.toBeInstanceOf(BadRequestException);
    expect(db.query).not.toHaveBeenCalled();
  });
});
