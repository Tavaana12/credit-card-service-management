import { IsDateString, IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

export class CreateTransactionDraftDto {
 @IsString() @IsIn(['outgoing', 'incoming']) transactionType!: string;
 @IsUUID() customerId!: string;
 @IsOptional() @IsUUID() counterpartyId?: string;
 @IsString() @Matches(/^(?=.*[1-9])\d{1,16}(\.\d{1,4})?$/) amount!: string;
 @IsDateString() transactionDate!: string;
 @IsOptional() @IsString() @MaxLength(120) externalReference?: string;
 @IsOptional() @IsString() @MaxLength(2000) description?: string;
}
