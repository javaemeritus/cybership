import { IsNotEmpty, IsOptional, IsString, IsEnum, ValidateNested, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';
import { AddressDto } from './address.dto';
import { PackageDto } from './package.dto';

export enum LabelFormat {
  PDF = 'PDF',
  PNG = 'PNG',
  ZPL = 'ZPL',
  EPL = 'EPL',
}

export enum LabelSize {
  SMALL = '4x6',
  LARGE = '8x11',
}

export class LabelRequest {
  @IsNotEmpty()
  @Type(() => AddressDto)
  @ValidateNested()
  shipper: {
    name: string;
    address: AddressDto;
    accountNumber?: string;
  };

  @IsNotEmpty()
  @Type(() => AddressDto)
  @ValidateNested()
  shipFrom: AddressDto;

  @IsNotEmpty()
  @Type(() => AddressDto)
  @ValidateNested()
  shipTo: AddressDto;

  @IsNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => PackageDto)
  packages: PackageDto[];

  @IsNotEmpty()
  @IsString()
  serviceCode: string;

  @IsOptional()
  @IsEnum(LabelFormat)
  labelFormat?: LabelFormat;

  @IsOptional()
  @IsEnum(LabelSize)
  labelSize?: LabelSize;

  @IsOptional()
  @IsBoolean()
  shipmentConfirmation?: boolean;

  @IsOptional()
  @IsString()
  customerReference?: string;
}

export class LabelResponse {
  @IsNotEmpty()
  @IsString()
  trackingNumber: string;

  @IsNotEmpty()
  @IsString()
  labelData: string;

  @IsNotEmpty()
  @IsEnum(LabelFormat)
  format: LabelFormat;

  @IsOptional()
  @IsString()
  shipmentIdentificationNumber?: string;

  @IsOptional()
  @IsString()
  totalCharges?: string;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  warnings?: string[];
}