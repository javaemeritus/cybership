import { RateRequest, ServiceLevel } from '@/common/dto/rate.dto';

export const VALID_RATE_REQUEST: RateRequest = {
  shipper: {
    name: 'Test Shipper Inc.',
    address: {
      addressLine1: '123 Shipper St',
      city: 'Atlanta',
      stateProvinceCode: 'GA',
      postalCode: '30309',
      countryCode: 'US',
    },
    accountNumber: 'SHIP123',
  },
  shipFrom: {
    addressLine1: '123 Shipper St',
    city: 'Atlanta',
    stateProvinceCode: 'GA',
    postalCode: '30309',
    countryCode: 'US',
  },
  shipTo: {
    addressLine1: '456 Recipient Ave',
    addressLine2: 'Suite 100',
    city: 'New York',
    stateProvinceCode: 'NY',
    postalCode: '10001',
    countryCode: 'US',
  },
  packages: [
    {
      dimensions: {
        length: 12.5,
        width: 8.0,
        height: 6.0,
        unitOfMeasurement: 'IN',
      },
      packageWeight: {
        weight: 10.5,
        unitOfMeasurement: 'LBS',
      },
      packagingType: '02',
      declaredValue: 100.00,
      description: 'Test Package',
    },
  ],
  serviceLevel: ServiceLevel.GROUND,
  negotiatedRates: true,
  customerClassification: 'Retail',
};

export const INVALID_RATE_REQUEST_MISSING_ADDRESS = {
  shipper: {
    name: 'Test Shipper Inc.',
    address: {
      city: 'Atlanta',
      stateProvinceCode: 'GA',
      postalCode: '30309',
      countryCode: 'US',
    },
  },
  packages: [
    {
      dimensions: {
        length: 12.5,
        width: 8.0,
        height: 6.0,
        unitOfMeasurement: 'IN',
      },
      packageWeight: {
        weight: 10.5,
        unitOfMeasurement: 'LBS',
      },
    },
  ],
};

export const INVALID_RATE_REQUEST_OVERSIZED_PACKAGE = {
  ...VALID_RATE_REQUEST,
  packages: [
    {
      dimensions: {
        length: 120.0,
        width: 120.0,
        height: 120.0,
        unitOfMeasurement: 'IN',
      },
      packageWeight: {
        weight: 10.5,
        unitOfMeasurement: 'LBS',
      },
    },
  ],
};

export const VALID_MULTI_PACKAGE_REQUEST: RateRequest = {
  ...VALID_RATE_REQUEST,
  packages: [
    {
      dimensions: {
        length: 12.0,
        width: 8.0,
        height: 6.0,
        unitOfMeasurement: 'IN',
      },
      packageWeight: {
        weight: 5.0,
        unitOfMeasurement: 'LBS',
      },
    },
    {
      dimensions: {
        length: 10.0,
        width: 10.0,
        height: 10.0,
        unitOfMeasurement: 'IN',
      },
      packageWeight: {
        weight: 8.0,
        unitOfMeasurement: 'LBS',
      },
    },
  ],
};