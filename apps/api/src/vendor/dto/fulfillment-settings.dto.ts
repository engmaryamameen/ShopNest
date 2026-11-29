import { IsBoolean, IsInt, IsNumber, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

export class DeliveryAreaDto {
  @IsString() @MinLength(1) @MaxLength(20) @Matches(/\S/) postalCode!: string;
  @IsInt() @Min(0) @Max(10000000) feeCents!: number;
  @IsBoolean() active!: boolean;
}

export class PickupLocationDto {
  @IsString() @MinLength(1) @MaxLength(120) @Matches(/\S/) name!: string;
  @IsString() @MinLength(1) @MaxLength(500) @Matches(/\S/) address!: string;
  @IsString() @MinLength(1) @MaxLength(500) @Matches(/\S/) openingHours!: string;
  @IsNumber() @Min(-90) @Max(90) latitude!: number;
  @IsNumber() @Min(-180) @Max(180) longitude!: number;
  @IsBoolean() active!: boolean;
}

export class PickupStockDto {
  @IsUUID() vendorOfferId!: string;
  @IsInt() @Min(0) @Max(10000000) quantity!: number;
}
