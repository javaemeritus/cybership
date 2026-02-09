import { IsNotEmpty, IsOptional, IsString, Length, Matches } from 'class-validator';
import { Transform } from 'class-transformer';

export class AddressDto {
  @IsNotEmpty()
  @IsString()
  @Length(1, 50)
  addressLine1: string;

  @IsOptional()
  @IsString()
  @Length(1, 50)
  addressLine2?: string;

  @IsOptional()
  @IsString()
  @Length(1, 50)
  addressLine3?: string;

  @IsNotEmpty()
  @IsString()
  @Length(1, 50)
  city: string;

  @IsNotEmpty()
  @IsString()
  @Length(2, 10)
  stateProvinceCode: string;

  @IsNotEmpty()
  @IsString()
  @Matches(/^\d{5}(-\d{4})?$|^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/, {
    message: 'Invalid postal code format'
  })
  postalCode: string;

  @IsNotEmpty()
  @IsString()
  @Length(2, 2)
  @Transform(({ value }) => value?.toUpperCase())
  countryCode: string;
}