import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsEmail, IsIn, IsInt, IsObject, IsOptional, IsPhoneNumber, IsString, IsUUID, Matches, MaxLength, Min, ValidateIf, ValidateNested } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class FulfillmentSelectionDto {
  @IsUUID() vendorId!: string;
  @IsIn(['DELIVERY', 'PICKUP']) method!: 'DELIVERY' | 'PICKUP';
  @ValidateIf(o => o.method === 'PICKUP') @IsUUID() pickupLocationId?: string;
  @ValidateIf(o => o.method === 'PICKUP' && o.pickupTime !== undefined) @IsString() @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'pickupTime must use HH:mm' }) pickupTime?: string;
}

export class CheckoutFulfillmentDto {
  @IsOptional() @IsString() @MaxLength(20) postalCode?: string;
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => FulfillmentSelectionDto)
  selections!: FulfillmentSelectionDto[];
}

export class CheckoutContactDto {
  @IsString() @MaxLength(120) @Matches(/\S/) name!: string;
  @IsEmail() @MaxLength(254) email!: string;
  @IsString() @MaxLength(40) @IsPhoneNumber(undefined, { message: 'phone must be a valid international phone number' }) phone!: string;
  @IsOptional() @IsString() @MaxLength(500) address?: string;
}

export class CheckoutDto {
  @ApiProperty({
    description: 'Client-generated idempotency key — use same key to safely retry',
    example: 'client-uuid-v4-here',
  })
  @IsString()
  @IsUUID('4')
  idempotencyKey!: string;

  @IsOptional() @IsObject() @ValidateNested() @Type(() => CheckoutFulfillmentDto)
  fulfillment?: CheckoutFulfillmentDto;

  @IsOptional() @IsInt() @Min(0)
  expectedTotalCents?: number;

  @IsOptional() @IsObject() @ValidateNested() @Type(() => CheckoutContactDto)
  contact?: CheckoutContactDto;

  @IsOptional() @IsIn(['CASH', 'STRIPE'])
  paymentMethod?: 'CASH' | 'STRIPE';
}
