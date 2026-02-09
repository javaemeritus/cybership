export interface UpsRatingRequest {
  RateRequest: {
    Request: {
      RequestOption: string;
      TransactionReference?: {
        CustomerContext?: string;
      };
    };
    Shipment: {
      Shipper: {
        Name: string;
        ShipperNumber?: string;
        Address: UpsAddress;
      };
      ShipTo: {
        Name?: string;
        Address: UpsAddress;
      };
      ShipFrom: {
        Name?: string;
        Address: UpsAddress;
      };
      Service?: {
        Code: string;
        Description?: string;
      };
      Package: UpsPackage[];
      ShipmentRatingOptions?: {
        NegotiatedRatesIndicator?: string;
        FRSShipmentIndicator?: string;
        RateChartIndicator?: string;
        UserLevelDiscountIndicator?: string;
      };
      TaxInformationIndicator?: string;
      DeliveryTimeInformation?: {
        PackageBillType?: string;
        Pickup?: {
          Date: string;
          Time: string;
        };
      };
    };
  };
}

export interface UpsAddress {
  AddressLine: string[];
  City: string;
  StateProvinceCode: string;
  PostalCode: string;
  CountryCode: string;
}

export interface UpsPackage {
  PackagingType: {
    Code: string;
    Description?: string;
  };
  Dimensions: {
    UnitOfMeasurement: {
      Code: string;
      Description?: string;
    };
    Length: string;
    Width: string;
    Height: string;
  };
  PackageWeight: {
    UnitOfMeasurement: {
      Code: string;
      Description?: string;
    };
    Weight: string;
  };
  PackageServiceOptions?: any;
  InsuredValue?: {
    CurrencyCode: string;
    MonetaryValue: string;
  };
}

export interface UpsRatingResponse {
  RateResponse: {
    Response: {
      ResponseStatus: {
        Code: string;
        Description: string;
      };
      Alert?: Array<{
        Code: string;
        Description: string;
      }>;
      TransactionReference?: {
        CustomerContext?: string;
      };
    };
    RatedShipment: UpsRatedShipment[];
  };
}

export interface UpsRatedShipment {
  Service: {
    Code: string;
    Description?: string;
  };
  RatedShipmentAlert?: Array<{
    Code: string;
    Description: string;
  }>;
  BillingWeight?: {
    UnitOfMeasurement: {
      Code: string;
      Description?: string;
    };
    Weight: string;
  };
  TransportationCharges: {
    CurrencyCode: string;
    MonetaryValue: string;
  };
  BaseServiceCharge: {
    CurrencyCode: string;
    MonetaryValue: string;
  };
  ServiceOptionsCharges?: {
    CurrencyCode: string;
    MonetaryValue: string;
  };
  TaxCharges?: Array<{
    Type: string;
    MonetaryValue: string;
  }>;
  TotalCharges: {
    CurrencyCode: string;
    MonetaryValue: string;
  };
  NegotiatedRateCharges?: {
    TotalCharge: {
      CurrencyCode: string;
      MonetaryValue: string;
    };
  };
  GuaranteedDelivery?: {
    BusinessDaysInTransit: string;
    DeliveryByTime?: string;
  };
  RatedPackage: Array<{
    TransportationCharges: {
      CurrencyCode: string;
      MonetaryValue: string;
    };
    BaseServiceCharge: {
      CurrencyCode: string;
      MonetaryValue: string;
    };
    ServiceOptionsCharges?: {
      CurrencyCode: string;
      MonetaryValue: string;
    };
    TotalCharges: {
      CurrencyCode: string;
      MonetaryValue: string;
    };
    Weight: string;
    BillingWeight?: {
      UnitOfMeasurement: {
        Code: string;
        Description?: string;
      };
      Weight: string;
    };
  }>;
}

export interface UpsErrorResponse {
  response: {
    errors: Array<{
      code: string;
      message: string;
    }>;
  };
}