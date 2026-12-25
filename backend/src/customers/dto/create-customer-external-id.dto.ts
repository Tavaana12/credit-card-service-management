import { IsIn, IsString, MaxLength, MinLength } from 'class-validator';
export class CreateCustomerExternalIdDto {
 @IsString() @IsIn(['afghan_pay', 'active', 'zood_pay', 'other']) providerCode!: string;
 @IsString() @MinLength(1) @MaxLength(120) externalId!: string;
}
