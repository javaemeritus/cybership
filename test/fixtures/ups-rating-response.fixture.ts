import { UpsRatingResponse } from '@/carriers/ups/types/ups-rating.types';

export const UPS_RATING_SUCCESS_RESPONSE: UpsRatingResponse = {
  RateResponse: {
    Response: {
      ResponseStatus: {
        Code: '1',
        Description: 'Success',
      },
      Alert: [
        {
          Code: 'INFO_001',
          Description: 'Your invoice may vary from the displayed reference rates',
        },
      ],
      TransactionReference: {
        CustomerContext: 'test_transaction_123',
      },
    },
    RatedShipment: [
      {
        Service: {
          Code: '03',
          Description: 'UPS Ground',
        },
        RatedShipmentAlert: [],
        BillingWeight: {
          UnitOfMeasurement: {
            Code: 'LBS',
            Description: 'Pounds',
          },
          Weight: '10.0',
        },
        TransportationCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '15.42',
        },
        BaseServiceCharge: {
          CurrencyCode: 'USD',
          MonetaryValue: '15.42',
        },
        TotalCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '15.42',
        },
        GuaranteedDelivery: {
          BusinessDaysInTransit: '3',
        },
        RatedPackage: [
          {
            TransportationCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '15.42',
            },
            BaseServiceCharge: {
              CurrencyCode: 'USD',
              MonetaryValue: '15.42',
            },
            TotalCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '15.42',
            },
            Weight: '10.0',
            BillingWeight: {
              UnitOfMeasurement: {
                Code: 'LBS',
                Description: 'Pounds',
              },
              Weight: '10.0',
            },
          },
        ],
      },
      {
        Service: {
          Code: '02',
          Description: 'UPS 2nd Day Air',
        },
        RatedShipmentAlert: [],
        BillingWeight: {
          UnitOfMeasurement: {
            Code: 'LBS',
            Description: 'Pounds',
          },
          Weight: '10.0',
        },
        TransportationCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '45.67',
        },
        BaseServiceCharge: {
          CurrencyCode: 'USD',
          MonetaryValue: '45.67',
        },
        TotalCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '45.67',
        },
        NegotiatedRateCharges: {
          TotalCharge: {
            CurrencyCode: 'USD',
            MonetaryValue: '42.15',
          },
        },
        GuaranteedDelivery: {
          BusinessDaysInTransit: '2',
          DeliveryByTime: '10:30 AM',
        },
        RatedPackage: [
          {
            TransportationCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '45.67',
            },
            BaseServiceCharge: {
              CurrencyCode: 'USD',
              MonetaryValue: '45.67',
            },
            TotalCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '45.67',
            },
            Weight: '10.0',
            BillingWeight: {
              UnitOfMeasurement: {
                Code: 'LBS',
                Description: 'Pounds',
              },
              Weight: '10.0',
            },
          },
        ],
      },
    ],
  },
};

export const UPS_RATING_ERROR_RESPONSE = {
  RateResponse: {
    Response: {
      ResponseStatus: {
        Code: '0',
        Description: 'Failure',
      },
      Error: {
        ErrorCode: '110208',
        ErrorDescription: 'Invalid postal code',
      },
    },
  },
};

export const UPS_RATING_MALFORMED_RESPONSE = {
  invalidData: 'This is not a valid UPS response',
};