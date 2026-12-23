import { IsUUID, IsInt, IsPositive, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpsertCartItemDto {
  @ApiProperty({ example: 'uuid-of-vendor-offer', description: "The specific seller's listing to add — not the canonical product id" })
  @IsUUID('4')
  vendorOfferId!: string;

  @ApiProperty({ example: 2, minimum: 1, description: 'Quantity to set (not delta)' })
  @IsInt()
  @IsPositive()
  quantity!: number;

  @ApiPropertyOptional({ description: 'Signed recommendation attribution, used only after a successful quantity increase' })
  @IsOptional() @IsString() @MaxLength(8192)
  recommendationToken?: string;
}
