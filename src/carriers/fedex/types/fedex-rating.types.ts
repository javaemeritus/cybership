export interface FedexRatingRequest {
  accountNumber: {
    value: string;
  };
  requestedShipment: {
    shipper: {
      contact: {
        personName: string;
        phoneNumber?: string;
        emailAddress?: string;
      };
      address: FedexAddress;
    };
    recipients: [{
      contact: {
        personName: string;
        phoneNumber?: string;
        emailAddress?: string;
      };
      address: FedexAddress;
    }];
    shipDatestamp: string;
    serviceType?: string;
    packagingType: string;
    pickupType?: string;
    requestedPackageLineItems: FedexPackage[];
    rateRequestType?: string[];
  };
}

export interface FedexAddress {
  streetLines: string[];
  city: string;
  stateOrProvinceCode: string;
  postalCode: string;
  countryCode: string;
}

export interface FedexPackage {
  weight: {
    units: string;
    value: number;
  };
  dimensions?: {
    length: number;
    width: number;
    height: number;
    units: string;
  };
}

export interface FedexRatingResponse {
  transactionId: string;
  output: {
    rateReplyDetails: FedexRateReply[];
  };
}

export interface FedexRateReply {
  serviceType: string;
  serviceName: string;
  packagingType: string;
  ratedShipmentDetails: [{
    rateType: string;
    totalNetCharge: number;
    totalBaseCharge: number;
    currency: string;
    shipmentRateDetail: {
      rateZone?: string;
      dimDivisor?: number;
      totalSurcharges?: number;
      totalFreightDiscounts?: number;
      freightDiscount?: number;
      totalRebates?: number;
    };
  }];
  operationalDetail?: {
    originLocationIds?: string[];
    commitDays?: string[];
    serviceDescription?: string;
    airportId?: string;
    scac?: string;
  };
  commit?: {
    commodityName?: string;
    dateDetail?: {
      day?: string;
      dayFormat?: string;
      time?: string;
    };
  };
}