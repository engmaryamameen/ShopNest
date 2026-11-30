import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { DemoCatalogService } from './demo-catalog.service';
import { AdminSearchService } from './admin-search.service';
import { AdminFulfillmentService } from './admin-fulfillment.service';

@Module({
  imports: [AuthModule],
  controllers: [AdminController],
  providers: [AdminService, DemoCatalogService, AdminSearchService, AdminFulfillmentService],
})
export class AdminModule {}
