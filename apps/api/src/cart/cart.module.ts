import { Module } from '@nestjs/common';
import { PromotionsModule } from '../promotions/promotions.module';
import { CartService } from './cart.service';
import { CartController } from './cart.controller';
import { FulfillmentOptionsService } from './fulfillment-options.service';

@Module({
  imports: [PromotionsModule],
  providers: [CartService, FulfillmentOptionsService],
  controllers: [CartController],
  exports: [CartService],
})
export class CartModule {}
