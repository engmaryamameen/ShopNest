import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class UpdateProfileDto {
  @ApiProperty({ example: 'Maryam Ameen', minLength: 2, maxLength: 100 })
  @Transform(({ value }) => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  fullName!: string;

  @ApiProperty({ example: '+923001234567', required: false, nullable: true })
  @IsOptional()
  @IsString()
  @Matches(/^\+?[0-9().\-\s]{7,24}$/)
  phone?: string | null;
}
