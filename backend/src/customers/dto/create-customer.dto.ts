import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
export class CreateCustomerDto {
 @IsString() @MinLength(2) @MaxLength(160) fullName!: string;
 @IsOptional() @IsString() @MaxLength(40) phone?: string;
 @IsOptional() @IsString() @MaxLength(2000) notes?: string;
}
