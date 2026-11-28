import { ApiProperty } from '@nestjs/swagger';
import { PublicReviewDto } from './public-review.dto';

export class StorefrontReviewDto extends PublicReviewDto {
  @ApiProperty()
  productName!: string;

  @ApiProperty()
  productSlug!: string;

  @ApiProperty()
  vendorName!: string;
}

export class StorefrontReviewPageDto {
  @ApiProperty({ type: [StorefrontReviewDto] })
  items!: StorefrontReviewDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  averageRating!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;
}
