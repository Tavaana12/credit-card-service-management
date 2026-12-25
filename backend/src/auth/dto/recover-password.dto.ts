import { IsString, MinLength } from 'class-validator';
export class RecoverPasswordDto {
 @IsString() username!: string;
 @IsString() recoveryCode!: string;
 @IsString() @MinLength(12) newPassword!: string;
}