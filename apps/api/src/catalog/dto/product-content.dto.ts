import { IsDefined, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class ProductContentDto {
  @IsString() @MinLength(1) @MaxLength(100) groupName!: string;
  @IsString() @MinLength(1) @MaxLength(150) label!: string;
  @IsIn(['TEXT', 'NUMBER', 'BOOLEAN', 'LIST']) valueType!: 'TEXT' | 'NUMBER' | 'BOOLEAN' | 'LIST';
  @IsDefined() value!: unknown;
  @IsOptional() @IsString() @MaxLength(50) unit?: string | null;
  @IsInt() @Min(0) @Max(10000) position!: number;
}
