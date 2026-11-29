import { IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { OrderStatus } from '@prisma/client';

export class UpdateVendorOrderStatusDto {
  @ApiProperty({ enum: ['CONFIRMED', 'SHIPPED', 'READY_FOR_PICKUP'], description: 'A vendor may confirm or ship their own order — see order-state-machine.ts for the full transition table' })
  @IsIn(['CONFIRMED', 'SHIPPED', 'READY_FOR_PICKUP'] satisfies OrderStatus[])
  status!: 'CONFIRMED' | 'SHIPPED' | 'READY_FOR_PICKUP';
}
