import { IsOptional, IsString, MaxLength, MinLength, Matches } from 'class-validator';
export class CreateCustomerDto {
 @IsString() @MinLength(2) @MaxLength(160) fullName!: string;
 @IsOptional() @IsString() @MaxLength(40) phone?: string;
 @IsOptional() @IsString() @MaxLength(500) address?: string;
 @IsOptional() @IsString() @Matches(/^\\d{1,16}(\\.\\d{1,4})?$/) openingBalance?: string;
 @IsOptional() @IsString() @MaxLength(2000) notes?: string;
}
