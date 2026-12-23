import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RecommendationQueryDto {
  @ApiPropertyOptional({ default: 6, maximum: 12 })
  @Type(() => Number) @IsInt() @Min(1) @Max(12)
  limit = 6;

  @ApiPropertyOptional({ description: 'Optional delivery postal code; no address is recorded in recommendation measurements' })
  @IsOptional() @IsString() @MaxLength(24) @Matches(/^[\p{L}\p{N} -]+$/u)
  postalCode?: string;

  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(100_000_000)
  minPriceCents?: number;

  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(100_000_000)
  maxPriceCents?: number;
}
export class CartRecommendationQueryDto extends RecommendationQueryDto {
  @ApiProperty({ type: [String], description: 'Up to ten canonical product IDs, comma separated' })
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.split(',') : value)
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(10) @IsUUID('4', { each: true })
  productIds!: string[];
}
export class RecommendationEventDto {
  @ApiProperty() @IsString() @MaxLength(8192)
  token!: string;
  @ApiProperty() @IsUUID('4')
  productId!: string;
  @ApiProperty({ enum: ['impression', 'click'] }) @IsIn(['impression', 'click'])
  type!: 'impression' | 'click';
}

export class ShoppingRecommendationDto extends RecommendationQueryDto {
  @ApiPropertyOptional({ description: 'Use recent shopping activity and the signed-in account’s actual purchases', default: true })
  @IsOptional() @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({ type: [String], maxItems: 12 })
  @IsOptional() @IsArray() @ArrayMaxSize(12) @IsUUID('4', { each: true })
  viewedProductIds?: string[];

  @ApiPropertyOptional({ type: [String], maxItems: 12 })
  @IsOptional() @IsArray() @ArrayMaxSize(12) @IsUUID('4', { each: true })
  clickedProductIds?: string[];

  @ApiPropertyOptional({ type: [String], maxItems: 5 })
  @IsOptional() @IsArray() @ArrayMaxSize(5) @IsString({ each: true }) @MaxLength(80, { each: true })
  searchTerms?: string[];
}
export class ShoppingCartRecommendationDto extends ShoppingRecommendationDto {
  @ApiProperty({ type: [String], maxItems: 10 })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(10) @IsUUID('4', { each: true })
  productIds!: string[];
}
