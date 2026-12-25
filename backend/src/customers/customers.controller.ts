import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { CustomersService } from './customers.service';

@Controller('customers')
export class CustomersController {
 constructor(private readonly customers: CustomersService) {}
 @Post() create(@Body() dto: CreateCustomerDto) { return this.customers.create(dto); }
 @Get() findAll(@Query('search') search?: string) { return this.customers.findAll(search); }
 @Get(':id') findOne(@Param('id') id: string) { return this.customers.findOne(id); }
 @Patch(':id') update(@Param('id') id: string, @Body() dto: UpdateCustomerDto) { return this.customers.update(id, dto); }
 @Patch(':id/deactivate') deactivate(@Param('id') id: string) { return this.customers.deactivate(id); }
}
