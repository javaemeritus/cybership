import { IsNotEmpty, IsNumber, IsOptional, IsString, Min, Max } from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class DimensionsDto {
  @IsNotEmpty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.1)
  @Max(999.99)
  @Type(() => Number)
  length: number;

  @IsNotEmpty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.1)
  @Max(999.99)
  @Type(() => Number)
  width: number;

  @IsNotEmpty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.1)
  @Max(999.99)
  @Type(() => Number)
  height: number;

  @IsNotEmpty()
  @IsString()
  @Transform(({ value }) => value?.toUpperCase())
  unitOfMeasurement: 'IN' | 'CM';
}

export class WeightDto {
  @IsNotEmpty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.1)
  @Max(9999.99)
  @Type(() => Number)
  weight: number;

  @IsNotEmpty()
  @IsString()
  @Transform(({ value }) => value?.toUpperCase())
  unitOfMeasurement: 'LBS' | 'KGS';
}

export class PackageDto {
  @IsNotEmpty()
  @Type(() => DimensionsDto)
  dimensions: DimensionsDto;

  @IsNotEmpty()
  @Type(() => WeightDto)
  packageWeight: WeightDto;

  @IsOptional()
  @IsString()
  packagingType?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Type(() => Number)
  declaredValue?: number;

  @IsOptional()
  @IsString()
  description?: string;
}