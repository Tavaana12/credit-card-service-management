import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CreateTransactionDraftDto } from './dto/create-transaction-draft.dto';
import { TransactionsService } from './transactions.service';

interface AuthenticatedRequest extends Request { user: { id: string; role: string } }

@Controller('transactions')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TransactionsController {
 constructor(private readonly transactions: TransactionsService) {}
 @Get('counterparties') @Roles('super_admin', 'operator', 'viewer') counterparties() { return this.transactions.findCounterparties(); }
 @Get('drafts') @Roles('super_admin', 'operator', 'viewer') drafts() { return this.transactions.findDrafts(); }
 @Post('drafts/:id/approve') @Roles('super_admin') approveDraft(@Req() request: AuthenticatedRequest, @Param('id') id: string) { return this.transactions.approveDraft(request.user.id, id); }
 @Post('drafts') @Roles('super_admin', 'operator') createDraft(@Req() request: AuthenticatedRequest, @Body() dto: CreateTransactionDraftDto) {
  return this.transactions.createDraft(request.user.id, dto);
 }
}
