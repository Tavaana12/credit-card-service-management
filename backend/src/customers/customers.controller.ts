import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { CustomersService } from './customers.service';

@Controller('customers')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CustomersController {
 constructor(private readonly customers: CustomersService) {}
 @Post() @Roles('super_admin', 'operator') create(@Body() dto: CreateCustomerDto) { return this.customers.create(dto); }
 @Get() @Roles('super_admin', 'operator', 'viewer') findAll(@Query('search') search?: string) { return this.customers.findAll(search); }
 @Get(':id/statement') @Roles('super_admin', 'operator', 'viewer') statement(@Param('id') id: string) { return this.customers.getStatement(id); }
 @Get(':id/balance') @Roles('super_admin', 'operator', 'viewer') balance(@Param('id') id: string) { return this.customers.getBalance(id); }
 @Get(':id') @Roles('super_admin', 'operator', 'viewer') findOne(@Param('id') id: string) { return this.customers.findOne(id); }
 @Patch(':id') @Roles('super_admin', 'operator') update(@Param('id') id: string, @Body() dto: UpdateCustomerDto) { return this.customers.update(id, dto); }
 @Patch(':id/deactivate') @Roles('super_admin') deactivate(@Param('id') id: string) { return this.customers.deactivate(id); }
}