import { Module } from '@nestjs/common';
import { CatalogService } from './catalog.service';
import { ProductContentService } from './product-content.service';
import { CatalogController } from './catalog.controller';
import { PromotionsModule } from '../promotions/promotions.module';

@Module({
  imports: [PromotionsModule],
  providers: [CatalogService, ProductContentService],
  controllers: [CatalogController],
  exports: [CatalogService],
})
export class CatalogModule {}
