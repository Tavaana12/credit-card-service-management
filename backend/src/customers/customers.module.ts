import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CustomersController } from './customers.controller';
import { CustomersService } from './customers.service';
import { CustomerExternalIdsController } from './customer-external-ids.controller';
import { CustomerExternalIdsService } from './customer-external-ids.service';
@Module({ imports: [AuthModule], controllers: [CustomersController, CustomerExternalIdsController], providers: [CustomersService, CustomerExternalIdsService], exports: [CustomersService] })
export class CustomersModule {}