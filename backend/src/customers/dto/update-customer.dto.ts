import { IsBoolean, IsOptional, IsString, MaxLength, MinLength, Matches } from 'class-validator';
export class UpdateCustomerDto {
 @IsOptional() @IsString() @MinLength(2) @MaxLength(160) fullName?: string;
 @IsOptional() @IsString() @MaxLength(40) phone?: string | null;
 @IsOptional() @IsString() @MaxLength(500) address?: string | null;
 @IsOptional() @IsString() @Matches(/^\\d{1,16}(\\.\\d{1,4})?$/) openingBalance?: string;
 @IsOptional() @IsString() @MaxLength(2000) notes?: string | null;
 @IsOptional() @IsBoolean() isActive?: boolean;
}
