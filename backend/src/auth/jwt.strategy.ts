import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
 constructor(config: ConfigService) {
  const secret = config.get<string>('JWT_SECRET');
  if (!secret || secret.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters');
  super({ jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(), ignoreExpiration: false, secretOrKey: secret });
 }
 validate(payload: { sub: string; username: string; role: string }) {
  if (!payload?.sub || !payload?.role) throw new UnauthorizedException();
  return { id: payload.sub, username: payload.username, role: payload.role };
 }
}