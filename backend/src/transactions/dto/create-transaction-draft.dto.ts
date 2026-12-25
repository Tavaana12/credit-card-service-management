import { IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

export class CreateTransactionDraftDto {
 @IsString() @IsIn(['outgoing', 'incoming']) transactionType!: string;
 @IsUUID() customerId!: string;
 @IsOptional() @IsUUID() counterpartyId?: string;
 @IsString() @Matches(/^\\d{1,16}(\\.\\d{1,4})?$/) amount!: string;
 @IsString() @Matches(/^\\d{4}-\\d{2}-\\d{2}$/) transactionDate!: string;
 @IsOptional() @IsString() @MaxLength(120) externalReference?: string;
 @IsOptional() @IsString() @MaxLength(2000) description?: string;
}
