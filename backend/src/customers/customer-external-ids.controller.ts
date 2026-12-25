import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CreateCustomerExternalIdDto } from './dto/create-customer-external-id.dto';
import { CustomerExternalIdsService } from './customer-external-ids.service';
@Controller('customers/:customerId/external-ids')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CustomerExternalIdsController {
 constructor(private readonly ids: CustomerExternalIdsService) {}
 @Post() @Roles('super_admin', 'operator') create(@Param('customerId') customerId: string, @Body() dto: CreateCustomerExternalIdDto) { return this.ids.create(customerId, dto); }
 @Get() @Roles('super_admin', 'operator', 'viewer') findAll(@Param('customerId') customerId: string) { return this.ids.findAll(customerId); }
 @Delete(':id') @Roles('super_admin', 'operator') deactivate(@Param('customerId') customerId: string, @Param('id') id: string) { return this.ids.deactivate(customerId, id); }
}