import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.constants';
import { PasswordService } from './password.service';
import { LoginDto } from './dto/login.dto';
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
}