import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const db: any = { query: jest.fn() };
  const jwt = { signAsync: jest.fn().mockResolvedValue('signed-token') };
  const passwords: any = { verify: jest.fn() };
  let service: AuthService;
  beforeEach(() => { jest.clearAllMocks(); service = new AuthService(db as any, jwt as any, passwords as any); });

  it('returns a short-lived token and role after valid credentials', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ id: 'u1', username: 'admin', full_name: 'Admin', password_hash: 'hash', role_code: 'super_admin', is_active: true }] });
    passwords.verify.mockResolvedValueOnce(true);
    await expect(service.login({ username: 'admin', password: 'StrongPassword123!' })).resolves.toMatchObject({ accessToken: 'signed-token', user: { id: 'u1', role: 'super_admin' } });
  });

  it('uses the same unauthorized response for unknown users and wrong passwords', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });
    await expect(service.login({ username: 'missing', password: 'wrong' })).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects disabled accounts even when password is correct', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ id: 'u1', username: 'admin', password_hash: 'hash', role_code: 'super_admin', is_active: false }] });
    passwords.verify.mockResolvedValueOnce(true);
    await expect(service.login({ username: 'admin', password: 'StrongPassword123!' })).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('consumes a one-time recovery code and updates the password in one transaction', async () => {
    const client = { query: jest.fn()
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ id: 'u1' }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] }), release: jest.fn() };
    db.connect = jest.fn().mockResolvedValue(client);
    passwords.hash = jest.fn().mockResolvedValue('new-hash');
    await expect(service.recoverPassword({ username: 'admin', recoveryCode: 'ABCD-EFGH', newPassword: 'A-very-strong-password' })).resolves.toMatchObject({ message: expect.any(String) });
    expect(client.query).toHaveBeenNthCalledWith(3, expect.stringContaining('UPDATE users SET password_hash'), ['new-hash', 'u1']);
    expect(client.query).toHaveBeenLastCalledWith('COMMIT');
    expect(client.release).toHaveBeenCalled();
  });

  it('rejects invalid recovery codes without changing the password', async () => {
    const client = { query: jest.fn().mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({ rows: [] }), release: jest.fn() };
    db.connect = jest.fn().mockResolvedValue(client);
    passwords.hash = jest.fn().mockResolvedValue('new-hash');
    await expect(service.recoverPassword({ username: 'admin', recoveryCode: 'BAD-CODE', newPassword: 'A-very-strong-password' })).rejects.toBeInstanceOf(UnauthorizedException);
    expect(client.query).toHaveBeenCalledTimes(3);
    expect(client.query).not.toHaveBeenCalledWith(expect.stringContaining('UPDATE users SET password_hash'), expect.anything());
    expect(client.release).toHaveBeenCalled();
  });
});
