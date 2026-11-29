import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class DiscoverProductsDto {
  @IsOptional() @IsString() @MaxLength(200) q?: string;
  @IsOptional() @IsString() @MaxLength(2000) category?: string;
  @IsOptional() @IsString() @MaxLength(200) brand?: string;
  @IsOptional() @IsString() @MaxLength(2000) vendor?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(100000000) minPrice?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(100000000) maxPrice?: number;
  @IsOptional() @IsIn(['true', 'false']) discounted?: string;
  @IsOptional() @IsIn(['true', 'false']) inStock?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(5) minRating?: number;
  @IsOptional() @IsIn(['best', 'newest', 'price-asc', 'price-desc', 'name-asc']) sort?: 'best' | 'newest' | 'price-asc' | 'price-desc' | 'name-asc';
  @IsOptional() @IsIn(['best', 'specials', 'limited']) collection?: 'best' | 'specials' | 'limited';
  @IsOptional() @IsString() @MaxLength(2048) cursor?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(48) limit?: number;
}
