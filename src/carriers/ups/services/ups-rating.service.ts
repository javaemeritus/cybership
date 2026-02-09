import { Injectable, Logger, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IHttpClient } from '@/carriers/interfaces/http-client.interface';
import { UpsAuthService } from './ups-auth.service';
import { RateRequest, RateResponse, RateQuote } from '@/common/dto/rate.dto';
import { ServiceDetail } from '@/carriers/interfaces/carrier.interface';
import { AppConfig } from '@/config/configuration';
import { UPS_SERVICES } from '../ups-services.constants';
import {
  UpsRatingRequest,
  UpsRatingResponse,
  UpsAddress,
  UpsPackage,
  UpsRatedShipment,
  UpsErrorResponse,
} from '../types/ups-rating.types';
import {
  CarrierServiceException,
} from '@/common/exceptions/carrier.exception';

@Injectable()
export class UpsRatingService {
  private readonly logger = new Logger(UpsRatingService.name);

  private readonly serviceCodeMap = {
    GROUND: '03',
    NEXT_DAY_AIR: '01',
    TWO_DAY_AIR: '02',
    THREE_DAY_SELECT: '12',
    STANDARD: '11',
    EXPRESS: '07',
    EXPRESS_PLUS: '54',
  };

  private readonly serviceNameMap = {
    '01': 'UPS Next Day Air',
    '02': 'UPS 2nd Day Air',
    '03': 'UPS Ground',
    '07': 'UPS Worldwide Express',
    '08': 'UPS Worldwide Expedited',
    '11': 'UPS Standard',
    '12': 'UPS 3 Day Select',
    '13': 'UPS Next Day Air Saver',
    '14': 'UPS Next Day Air Early AM',
    '54': 'UPS Worldwide Express Plus',
    '65': 'UPS Saver',
  };

  constructor(
    @Inject('IHttpClient') private readonly httpClient: IHttpClient,
    private readonly authService: UpsAuthService,
    private readonly configService: ConfigService<AppConfig>
  ) {}

  async getRates(request: RateRequest): Promise<RateResponse> {
    this.logger.debug('Getting rates from UPS');

    try {
      const token = await this.authService.authenticate();
      const upsRequest = this.buildUpsRateRequest(request);
      const upsConfig = this.configService.get('ups', { infer: true });

      const url = `${upsConfig.baseUrl}/api/rating/${upsConfig.apiVersion}/Rate`;
      const headers = {
        'Authorization': `Bearer ${token.accessToken}`,
        'Content-Type': 'application/json',
        'transId': this.generateTransactionId(),
        'transactionSrc': 'testing',
      };

      this.logger.debug(`Making rate request to UPS: ${url}`);

      const response = await this.httpClient.post<UpsRatingResponse>(
        url,
        upsRequest,
        headers
      );

      return this.parseUpsRateResponse(response);
    } catch (error) {
      this.logger.error('Failed to get rates from UPS:', error);

      if (this.isUpsErrorResponse(error)) {
        throw new CarrierServiceException(
          `UPS rating service error: ${error.response.errors[0]?.message || 'Unknown error'}`,
          { upsErrors: error.response.errors }
        );
      }

      throw error;
    }
  }

  private buildUpsRateRequest(request: RateRequest): UpsRatingRequest {
    const shipperAddress = this.buildUpsAddress(request.shipper.address);
    const shipFromAddress = this.buildUpsAddress(request.shipFrom);
    const shipToAddress = this.buildUpsAddress(request.shipTo);
    const packages = request.packages.map(pkg => this.buildUpsPackage(pkg));

    const upsRequest: UpsRatingRequest = {
      RateRequest: {
        Request: {
          RequestOption: 'Shop',
          TransactionReference: {
            CustomerContext: this.generateTransactionId(),
          },
        },
        Shipment: {
          Shipper: {
            Name: request.shipper.name,
            ShipperNumber: request.shipper.accountNumber,
            Address: shipperAddress,
          },
          ShipTo: {
            Name: 'Recipient',
            Address: shipToAddress,
          },
          ShipFrom: {
            Name: 'Origin',
            Address: shipFromAddress,
          },
          Package: packages,
        },
      },
    };

    if (request.serviceLevel) {
      const serviceCode = this.serviceCodeMap[request.serviceLevel];
      if (serviceCode) {
        upsRequest.RateRequest.Shipment.Service = {
          Code: serviceCode,
          Description: this.serviceNameMap[serviceCode],
        };
      }
    }

    if (request.negotiatedRates) {
      upsRequest.RateRequest.Shipment.ShipmentRatingOptions = {
        NegotiatedRatesIndicator: '',
      };
    }

    return upsRequest;
  }

  private buildUpsAddress(address: any): UpsAddress {
    const addressLines = [address.addressLine1];
    if (address.addressLine2) addressLines.push(address.addressLine2);
    if (address.addressLine3) addressLines.push(address.addressLine3);

    return {
      AddressLine: addressLines,
      City: address.city,
      StateProvinceCode: address.stateProvinceCode,
      PostalCode: address.postalCode,
      CountryCode: address.countryCode,
    };
  }

  private buildUpsPackage(pkg: any): UpsPackage {
    return {
      PackagingType: {
        Code: '02',
        Description: 'Package',
      },
      Dimensions: {
        UnitOfMeasurement: {
          Code: pkg.dimensions.unitOfMeasurement === 'IN' ? 'IN' : 'CM',
          Description: pkg.dimensions.unitOfMeasurement === 'IN' ? 'Inches' : 'Centimeters',
        },
        Length: pkg.dimensions.length.toString(),
        Width: pkg.dimensions.width.toString(),
        Height: pkg.dimensions.height.toString(),
      },
      PackageWeight: {
        UnitOfMeasurement: {
          Code: pkg.packageWeight.unitOfMeasurement,
          Description: pkg.packageWeight.unitOfMeasurement === 'LBS' ? 'Pounds' : 'Kilograms',
        },
        Weight: pkg.packageWeight.weight.toString(),
      },
    };
  }

  private parseUpsRateResponse(response: UpsRatingResponse): RateResponse {
    const { RateResponse } = response;
    
    if (RateResponse.Response.ResponseStatus.Code !== '1') {
      throw new CarrierServiceException(
        `UPS rate request failed: ${RateResponse.Response.ResponseStatus.Description}`,
        { response: RateResponse.Response }
      );
    }

    const rates = RateResponse.RatedShipment.map(shipment => this.buildRateQuote(shipment));
    const warnings = RateResponse.Response.Alert?.map(alert => alert.Description) || [];

    return {
      rates,
      carrier: 'UPS',
      warnings,
      metadata: {
        transactionReference: RateResponse.Response.TransactionReference,
        responseStatus: RateResponse.Response.ResponseStatus,
      },
    };
  }

  private buildRateQuote(shipment: UpsRatedShipment): RateQuote {
    const serviceCode = shipment.Service.Code;
    const serviceName = this.serviceNameMap[serviceCode] || shipment.Service.Description || `UPS Service ${serviceCode}`;
    
    const totalCharges = shipment.NegotiatedRateCharges?.TotalCharge || shipment.TotalCharges;
    
    const quote: RateQuote = {
      serviceCode,
      serviceName,
      totalCharges: totalCharges.MonetaryValue,
      currency: totalCharges.CurrencyCode,
    };

    if (shipment.GuaranteedDelivery) {
      const days = shipment.GuaranteedDelivery.BusinessDaysInTransit;
      quote.transitTime = `${days} business day${days !== '1' ? 's' : ''}`;
      if (shipment.GuaranteedDelivery.DeliveryByTime) {
        quote.guaranteedDelivery = shipment.GuaranteedDelivery.DeliveryByTime;
      }
    }

    if (shipment.BillingWeight) {
      quote.billableWeight = {
        weight: shipment.BillingWeight.Weight,
        unitOfMeasurement: shipment.BillingWeight.UnitOfMeasurement.Code,
      };
    }

    return quote;
  }

  private isUpsErrorResponse(error: any): error is UpsErrorResponse {
    return error?.response?.errors && Array.isArray(error.response.errors);
  }

  getSupportedServices(): string[] {
    return Object.keys(this.serviceCodeMap);
  }

  getServiceDetails(): ServiceDetail[] {
    return UPS_SERVICES;
  }

  private generateTransactionId(): string {
    return `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}