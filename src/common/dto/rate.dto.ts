import { IsNotEmpty, IsOptional, IsArray, ValidateNested, IsString, IsEnum, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';
import { AddressDto } from './address.dto';
import { PackageDto } from './package.dto';

export enum ServiceLevel {
  GROUND = 'GROUND',
  NEXT_DAY_AIR = 'NEXT_DAY_AIR',
  TWO_DAY_AIR = 'TWO_DAY_AIR',
  THREE_DAY_SELECT = 'THREE_DAY_SELECT',
  STANDARD = 'STANDARD',
  EXPRESS = 'EXPRESS',
  EXPRESS_PLUS = 'EXPRESS_PLUS',
}

export class ShipperDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @Type(() => AddressDto)
  @ValidateNested()
  address: AddressDto;

  @IsOptional()
  @IsString()
  accountNumber?: string;
}

export class RateRequest {
  @IsNotEmpty()
  @Type(() => ShipperDto)
  @ValidateNested()
  shipper: ShipperDto;

  @IsNotEmpty()
  @Type(() => AddressDto)
  @ValidateNested()
  shipFrom: AddressDto;

  @IsNotEmpty()
  @Type(() => AddressDto)
  @ValidateNested()
  shipTo: AddressDto;

  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PackageDto)
  packages: PackageDto[];

  @IsOptional()
  @IsEnum(ServiceLevel)
  serviceLevel?: ServiceLevel;

  @IsOptional()
  @IsBoolean()
  negotiatedRates?: boolean;

  @IsOptional()
  @IsString()
  customerClassification?: string;
}

export class RateQuote {
  @IsNotEmpty()
  @IsString()
  serviceCode: string;

  @IsNotEmpty()
  @IsString()
  serviceName: string;

  @IsNotEmpty()
  @IsString()
  totalCharges: string;

  @IsNotEmpty()
  @IsString()
  currency: string;

  @IsOptional()
  @IsString()
  transitTime?: string;

  @IsOptional()
  @IsString()
  guaranteedDelivery?: string;

  @IsOptional()
  billableWeight?: {
    weight: string;
    unitOfMeasurement: string;
  };
}

export class RateResponse {
  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RateQuote)
  rates: RateQuote[];

  @IsOptional()
  @IsString()
  carrier?: string;

  @IsOptional()
  warnings?: string[];

  @IsOptional()
  metadata?: Record<string, any>;
}