import { UpsOAuthResponse } from '@/carriers/ups/types/ups-auth.types';
import { UpsRatingResponse } from '@/carriers/ups/types/ups-rating.types';

export const UPS_OAUTH_SUCCESS_REALISTIC: UpsOAuthResponse = {
  token_type: 'Bearer',
  issued_at: '1640995200000',
  client_id: '1234567890ABCDEF',
  access_token: 'eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiIsImtpZCI6IlJTMjU2In0.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiYWRtaW4iOnRydWV9.EkN-DOsnsuRjRO6BxXemmJDm3HbxrbRzXglbN2S4sOkopdU4IsDxTI8jO19W_A4K8ZPJijNLis4EZsHeY559a4DFOd50_OqgHs6tjt5JGU5FBOLGhq_Kw_3s3Z8',
  expires_in: '14400',
  status: 'approved'
};

export const UPS_OAUTH_ERROR_INVALID_CLIENT: any = {
  response: {
    errors: [
      {
        code: '10401',
        message: 'ClientId is Invalid'
      }
    ]
  }
};

export const UPS_OAUTH_ERROR_INVALID_SECRET: any = {
  response: {
    errors: [
      {
        code: '10402',
        message: 'Client Secret is Invalid'
      }
    ]
  }
};

export const UPS_RATING_SUCCESS_REALISTIC: UpsRatingResponse = {
  RateResponse: {
    Response: {
      ResponseStatus: {
        Code: '1',
        Description: 'Success'
      },
      Alert: [
        {
          Code: '110971',
          Description: 'Your invoice may vary from the displayed reference rates'
        }
      ],
      TransactionReference: {
        CustomerContext: 'Rating and Service'
      }
    },
    RatedShipment: [
      {
        Service: {
          Code: '03',
          Description: 'Ground'
        },
        RatedShipmentAlert: [],
        BillingWeight: {
          UnitOfMeasurement: {
            Code: 'LBS',
            Description: 'Pounds'
          },
          Weight: '10.0'
        },
        TransportationCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '13.77'
        },
        BaseServiceCharge: {
          CurrencyCode: 'USD',
          MonetaryValue: '13.77'
        },
        TotalCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '13.77'
        },
        GuaranteedDelivery: {
          BusinessDaysInTransit: '1'
        },
        RatedPackage: [
          {
            TransportationCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '13.77'
            },
            BaseServiceCharge: {
              CurrencyCode: 'USD',
              MonetaryValue: '13.77'
            },
            TotalCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '13.77'
            },
            Weight: '10.0',
            BillingWeight: {
              UnitOfMeasurement: {
                Code: 'LBS',
                Description: 'Pounds'
              },
              Weight: '10.0'
            }
          }
        ]
      },
      {
        Service: {
          Code: '02',
          Description: '2nd Day Air'
        },
        RatedShipmentAlert: [],
        BillingWeight: {
          UnitOfMeasurement: {
            Code: 'LBS',
            Description: 'Pounds'
          },
          Weight: '10.0'
        },
        TransportationCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '27.03'
        },
        BaseServiceCharge: {
          CurrencyCode: 'USD',
          MonetaryValue: '27.03'
        },
        TotalCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '27.03'
        },
        NegotiatedRateCharges: {
          TotalCharge: {
            CurrencyCode: 'USD',
            MonetaryValue: '24.52'
          }
        },
        GuaranteedDelivery: {
          BusinessDaysInTransit: '2',
          DeliveryByTime: '10:30 AM'
        },
        RatedPackage: [
          {
            TransportationCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '27.03'
            },
            BaseServiceCharge: {
              CurrencyCode: 'USD',
              MonetaryValue: '27.03'
            },
            TotalCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '27.03'
            },
            Weight: '10.0',
            BillingWeight: {
              UnitOfMeasurement: {
                Code: 'LBS',
                Description: 'Pounds'
              },
              Weight: '10.0'
            }
          }
        ]
      },
      {
        Service: {
          Code: '01',
          Description: 'Next Day Air'
        },
        RatedShipmentAlert: [
          {
            Code: '110920',
            Description: 'Ship To Address Classification is changed from Commercial to Residential'
          }
        ],
        BillingWeight: {
          UnitOfMeasurement: {
            Code: 'LBS',
            Description: 'Pounds'
          },
          Weight: '10.0'
        },
        TransportationCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '63.77'
        },
        BaseServiceCharge: {
          CurrencyCode: 'USD',
          MonetaryValue: '59.40'
        },
        ServiceOptionsCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '4.37'
        },
        TotalCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '63.77'
        },
        GuaranteedDelivery: {
          BusinessDaysInTransit: '1',
          DeliveryByTime: '12:00 Noon'
        },
        RatedPackage: [
          {
            TransportationCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '63.77'
            },
            BaseServiceCharge: {
              CurrencyCode: 'USD',
              MonetaryValue: '59.40'
            },
            ServiceOptionsCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '4.37'
            },
            TotalCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '63.77'
            },
            Weight: '10.0',
            BillingWeight: {
              UnitOfMeasurement: {
                Code: 'LBS',
                Description: 'Pounds'
              },
              Weight: '10.0'
            }
          }
        ]
      }
    ]
  }
};

export const UPS_RATING_ERROR_INVALID_POSTAL: any = {
  response: {
    errors: [
      {
        code: '110208',
        message: 'The postal code 99999 is invalid for the state specified.'
      }
    ]
  }
};

export const UPS_RATING_ERROR_INVALID_COUNTRY: any = {
  response: {
    errors: [
      {
        code: '110309',
        message: 'The country code specified is invalid.'
      }
    ]
  }
};

export const UPS_RATING_ERROR_PACKAGE_TOO_LARGE: any = {
  response: {
    errors: [
      {
        code: '110009',
        message: 'The package is too large for this service.'
      }
    ]
  }
};

export const UPS_RATING_SUCCESS_SINGLE_SERVICE: UpsRatingResponse = {
  RateResponse: {
    Response: {
      ResponseStatus: {
        Code: '1',
        Description: 'Success'
      },
      TransactionReference: {
        CustomerContext: 'Rating Request for Ground Service'
      }
    },
    RatedShipment: [
      {
        Service: {
          Code: '03',
          Description: 'Ground'
        },
        RatedShipmentAlert: [],
        BillingWeight: {
          UnitOfMeasurement: {
            Code: 'LBS',
            Description: 'Pounds'
          },
          Weight: '10.0'
        },
        TransportationCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '13.77'
        },
        BaseServiceCharge: {
          CurrencyCode: 'USD',
          MonetaryValue: '13.77'
        },
        TotalCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '13.77'
        },
        GuaranteedDelivery: {
          BusinessDaysInTransit: '1'
        },
        RatedPackage: [
          {
            TransportationCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '13.77'
            },
            BaseServiceCharge: {
              CurrencyCode: 'USD',
              MonetaryValue: '13.77'
            },
            TotalCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '13.77'
            },
            Weight: '10.0',
            BillingWeight: {
              UnitOfMeasurement: {
                Code: 'LBS',
                Description: 'Pounds'
              },
              Weight: '10.0'
            }
          }
        ]
      }
    ]
  }
};

export const UPS_RATING_SUCCESS_WITH_WARNINGS: UpsRatingResponse = {
  RateResponse: {
    Response: {
      ResponseStatus: {
        Code: '1',
        Description: 'Success'
      },
      Alert: [
        {
          Code: '110971',
          Description: 'Your invoice may vary from the displayed reference rates'
        },
        {
          Code: '110920', 
          Description: 'Ship To Address Classification is changed from Commercial to Residential'
        }
      ],
      TransactionReference: {
        CustomerContext: 'Rating with Warnings'
      }
    },
    RatedShipment: [
      {
        Service: {
          Code: '01',
          Description: 'Next Day Air'
        },
        RatedShipmentAlert: [
          {
            Code: '110920',
            Description: 'Ship To Address Classification is changed from Commercial to Residential'
          }
        ],
        BillingWeight: {
          UnitOfMeasurement: {
            Code: 'LBS',
            Description: 'Pounds'
          },
          Weight: '10.0'
        },
        TransportationCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '63.77'
        },
        BaseServiceCharge: {
          CurrencyCode: 'USD',
          MonetaryValue: '59.40'
        },
        ServiceOptionsCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '4.37'
        },
        TotalCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '63.77'
        },
        GuaranteedDelivery: {
          BusinessDaysInTransit: '1',
          DeliveryByTime: '12:00 Noon'
        },
        RatedPackage: [
          {
            TransportationCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '63.77'
            },
            BaseServiceCharge: {
              CurrencyCode: 'USD',
              MonetaryValue: '59.40'
            },
            ServiceOptionsCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '4.37'
            },
            TotalCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '63.77'
            },
            Weight: '10.0'
          }
        ]
      }
    ]
  }
};