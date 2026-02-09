import { RateRequest, ServiceLevel } from '@/common/dto/rate.dto';

export const DOMESTIC_GROUND_REQUEST: RateRequest = {
  shipper: {
    name: 'ABC Corporation',
    address: {
      addressLine1: '1 Infinite Loop',
      city: 'Cupertino',
      stateProvinceCode: 'CA',
      postalCode: '95014',
      countryCode: 'US'
    },
    accountNumber: 'A123B6'
  },
  shipFrom: {
    addressLine1: '1 Infinite Loop',
    city: 'Cupertino',
    stateProvinceCode: 'CA',
    postalCode: '95014',
    countryCode: 'US'
  },
  shipTo: {
    addressLine1: '55 Glenlake Parkway NE',
    city: 'Atlanta',
    stateProvinceCode: 'GA',
    postalCode: '30328',
    countryCode: 'US'
  },
  packages: [
    {
      dimensions: {
        length: 10.0,
        width: 7.0,
        height: 5.0,
        unitOfMeasurement: 'IN'
      },
      packageWeight: {
        weight: 10.0,
        unitOfMeasurement: 'LBS'
      },
      packagingType: '02',
      declaredValue: 100.00,
      description: 'Software Package'
    }
  ],
  serviceLevel: ServiceLevel.GROUND,
  negotiatedRates: true,
  customerClassification: 'Retail'
};

export const INTERNATIONAL_EXPRESS_REQUEST: RateRequest = {
  shipper: {
    name: 'Global Exports Inc',
    address: {
      addressLine1: '123 Export Drive',
      addressLine2: 'Suite 200',
      city: 'Miami',
      stateProvinceCode: 'FL',
      postalCode: '33101',
      countryCode: 'US'
    },
    accountNumber: 'E567F2'
  },
  shipFrom: {
    addressLine1: '123 Export Drive',
    addressLine2: 'Suite 200',
    city: 'Miami',
    stateProvinceCode: 'FL',
    postalCode: '33101',
    countryCode: 'US'
  },
  shipTo: {
    addressLine1: '456 International Blvd',
    city: 'Toronto',
    stateProvinceCode: 'ON',
    postalCode: 'M5V3M6',
    countryCode: 'CA'
  },
  packages: [
    {
      dimensions: {
        length: 15.0,
        width: 12.0,
        height: 8.0,
        unitOfMeasurement: 'IN'
      },
      packageWeight: {
        weight: 5.0,
        unitOfMeasurement: 'LBS'
      },
      declaredValue: 250.00,
      description: 'Electronics'
    }
  ],
  serviceLevel: ServiceLevel.EXPRESS,
  negotiatedRates: false
};

export const MULTI_PACKAGE_REQUEST: RateRequest = {
  shipper: {
    name: 'Distribution Center LLC',
    address: {
      addressLine1: '789 Warehouse Way',
      city: 'Denver',
      stateProvinceCode: 'CO',
      postalCode: '80202',
      countryCode: 'US'
    },
    accountNumber: 'W890X5'
  },
  shipFrom: {
    addressLine1: '789 Warehouse Way',
    city: 'Denver',
    stateProvinceCode: 'CO',
    postalCode: '80202',
    countryCode: 'US'
  },
  shipTo: {
    addressLine1: '321 Retail Plaza',
    addressLine2: 'Loading Dock B',
    city: 'Phoenix',
    stateProvinceCode: 'AZ',
    postalCode: '85001',
    countryCode: 'US'
  },
  packages: [
    {
      dimensions: {
        length: 20.0,
        width: 16.0,
        height: 12.0,
        unitOfMeasurement: 'IN'
      },
      packageWeight: {
        weight: 25.0,
        unitOfMeasurement: 'LBS'
      },
      declaredValue: 500.00,
      description: 'Package 1 - Heavy Equipment'
    },
    {
      dimensions: {
        length: 8.0,
        width: 6.0,
        height: 4.0,
        unitOfMeasurement: 'IN'
      },
      packageWeight: {
        weight: 2.0,
        unitOfMeasurement: 'LBS'
      },
      declaredValue: 50.00,
      description: 'Package 2 - Accessories'
    },
    {
      dimensions: {
        length: 12.0,
        width: 12.0,
        height: 12.0,
        unitOfMeasurement: 'IN'
      },
      packageWeight: {
        weight: 8.0,
        unitOfMeasurement: 'LBS'
      },
      declaredValue: 150.00,
      description: 'Package 3 - Documentation'
    }
  ],
  serviceLevel: ServiceLevel.TWO_DAY_AIR,
  negotiatedRates: true
};

export const INVALID_REQUEST_MISSING_SHIPPER = {
  shipFrom: {
    addressLine1: '123 Test St',
    city: 'Test City',
    stateProvinceCode: 'TX',
    postalCode: '12345',
    countryCode: 'US'
  },
  shipTo: {
    addressLine1: '456 Dest Ave',
    city: 'Dest City',
    stateProvinceCode: 'NY',
    postalCode: '54321',
    countryCode: 'US'
  },
  packages: [
    {
      dimensions: {
        length: 10.0,
        width: 8.0,
        height: 6.0,
        unitOfMeasurement: 'IN'
      },
      packageWeight: {
        weight: 5.0,
        unitOfMeasurement: 'LBS'
      }
    }
  ]
};

export const INVALID_REQUEST_OVERSIZED_PACKAGE: RateRequest = {
  shipper: {
    name: 'Test Shipper',
    address: {
      addressLine1: '123 Test St',
      city: 'Test City',
      stateProvinceCode: 'TX',
      postalCode: '12345',
      countryCode: 'US'
    }
  },
  shipFrom: {
    addressLine1: '123 Test St',
    city: 'Test City',
    stateProvinceCode: 'TX',
    postalCode: '12345',
    countryCode: 'US'
  },
  shipTo: {
    addressLine1: '456 Dest Ave',
    city: 'Dest City',
    stateProvinceCode: 'NY',
    postalCode: '54321',
    countryCode: 'US'
  },
  packages: [
    {
      dimensions: {
        length: 120.0,
        width: 120.0,
        height: 120.0,
        unitOfMeasurement: 'IN'
      },
      packageWeight: {
        weight: 5.0,
        unitOfMeasurement: 'LBS'
      }
    }
  ]
};