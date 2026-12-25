import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('returns healthy status when PostgreSQL responds', async () => {
    const controller = new HealthController({ query: jest.fn().mockResolvedValue({ rows: [{ '?column?': 1 }] }) } as any);
    const result = await controller.check();
    expect(result.status).toBe('ok');
    expect(result.database).toBe('connected');
    expect(result.timestamp).toBeTruthy();
  });

  it('propagates database errors instead of reporting a false healthy state', async () => {
    const controller = new HealthController({ query: jest.fn().mockRejectedValue(new Error('database unavailable')) } as any);
    await expect(controller.check()).rejects.toThrow('database unavailable');
  });
});
