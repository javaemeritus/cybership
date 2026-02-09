import { z } from 'zod';

export const AddressSchema = z.object({
  addressLine1: z.string().min(1).max(50),
  addressLine2: z.string().max(50).optional(),
  addressLine3: z.string().max(50).optional(),
  city: z.string().min(1).max(50),
  stateProvinceCode: z.string().min(2).max(10),
  postalCode: z.string().regex(
    /^\d{5}(-\d{4})?$|^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/,
    'Invalid postal code format'
  ),
  countryCode: z.string().length(2).transform(val => val.toUpperCase()),
});

export const PackageSchema = z.object({
  dimensions: z.object({
    length: z.number().min(0.1).max(999.99),
    width: z.number().min(0.1).max(999.99),
    height: z.number().min(0.1).max(999.99),
    unitOfMeasurement: z.enum(['IN', 'CM']),
  }),
  packageWeight: z.object({
    weight: z.number().min(0.1).max(9999.99),
    unitOfMeasurement: z.enum(['LBS', 'KGS']),
  }),
  packagingType: z.string().optional(),
  declaredValue: z.number().min(0).optional(),
  description: z.string().optional(),
});

export const RateRequestSchema = z.object({
  shipper: z.object({
    name: z.string().min(1),
    address: AddressSchema,
    accountNumber: z.string().optional(),
  }),
  shipFrom: AddressSchema,
  shipTo: AddressSchema,
  packages: z.array(PackageSchema).min(1),
  serviceLevel: z.enum([
    'GROUND',
    'NEXT_DAY_AIR',
    'TWO_DAY_AIR',
    'THREE_DAY_SELECT',
    'STANDARD',
    'EXPRESS',
    'EXPRESS_PLUS',
  ]).optional(),
  negotiatedRates: z.boolean().optional(),
  customerClassification: z.string().optional(),
});