import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { CreateCustomerExternalIdDto } from './dto/create-customer-external-id.dto';
import { CustomerExternalIdsService } from './customer-external-ids.service';
@Controller('customers/:customerId/external-ids')
export class CustomerExternalIdsController {
 constructor(private readonly ids: CustomerExternalIdsService) {}
 @Post() create(@Param('customerId') customerId: string, @Body() dto: CreateCustomerExternalIdDto) { return this.ids.create(customerId, dto); }
 @Get() findAll(@Param('customerId') customerId: string) { return this.ids.findAll(customerId); }
 @Delete(':id') deactivate(@Param('customerId') customerId: string, @Param('id') id: string) { return this.ids.deactivate(customerId, id); }
}
