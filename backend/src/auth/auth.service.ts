import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Pool } from 'pg';
import { createHash } from 'crypto';
import { PG_POOL } from '../database/database.constants';
import { PasswordService } from './password.service';
import { LoginDto } from './dto/login.dto';
import { RecoverPasswordDto } from './dto/recover-password.dto';
@Injectable()
export class AuthService {
 constructor(@Inject(PG_POOL) private readonly db: Pool, private readonly jwt: JwtService, private readonly passwords: PasswordService) {}
 async login(dto: LoginDto) {
  const result = await this.db.query(
   'SELECT u.id, u.username, u.full_name, u.password_hash, u.is_active, r.code AS role_code FROM users u JOIN roles r ON r.id = u.role_id WHERE u.username = $1 LIMIT 1',
   [dto.username.trim().toLowerCase()],
  );
  const user = result.rows[0];
  const valid = user ? await this.passwords.verify(user.password_hash, dto.password) : false;
  if (!user || !valid || !user.is_active) throw new UnauthorizedException('نام کاربری یا رمز عبور نادرست است');
  const payload = { sub: user.id, username: user.username, role: user.role_code };
  return {
   accessToken: await this.jwt.signAsync(payload, { expiresIn: '15m' }),
   tokenType: 'Bearer',
   expiresIn: 900,
   user: { id: user.id, username: user.username, fullName: user.full_name, role: user.role_code },
  };
 }
 async recoverPassword(dto: RecoverPasswordDto) {
  const codeHash = createHash('sha256').update(dto.recoveryCode.trim().toUpperCase()).digest('hex');
  const passwordHash = await this.passwords.hash(dto.newPassword);
  const client = await this.db.connect();
  try {
   await client.query('BEGIN');
   const result = await client.query(
    'UPDATE recovery_codes rc SET used_at = now() FROM users u WHERE rc.user_id = u.id AND u.username = $1 AND u.is_active = TRUE AND rc.code_hash = $2 AND rc.used_at IS NULL RETURNING u.id',
    [dto.username.trim().toLowerCase(), codeHash],
   );
   if (!result.rows[0]) {
    await client.query('ROLLBACK');
    throw new UnauthorizedException('اطلاعات بازیابی معتبر نیست');
   }
   await client.query('UPDATE users SET password_hash = $1, updated_at = now() WHERE id = $2', [passwordHash, result.rows[0].id]);
   await client.query('COMMIT');
   return { message: 'رمز عبور تغییر کرد. برای ورود دوباره از رمز جدید استفاده کنید.' };
  } catch (error) {
   try { await client.query('ROLLBACK'); } catch { /* transaction may already be closed */ }
   throw error;
  } finally {
   client.release();
  }
 }
}