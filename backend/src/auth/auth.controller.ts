import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RecoverPasswordDto } from './dto/recover-password.dto';
@Controller('auth')
export class AuthController {
 constructor(private readonly auth: AuthService) {}
 @Post('login') login(@Body() dto: LoginDto) { return this.auth.login(dto); }
 @Post('recover-password') recoverPassword(@Body() dto: RecoverPasswordDto) { return this.auth.recoverPassword(dto); }
}