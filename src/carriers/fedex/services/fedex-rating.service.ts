import { Injectable, Logger, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IHttpClient } from '@/carriers/interfaces/http-client.interface';
import { FedexAuthService } from './fedex-auth.service';
import { RateRequest, RateResponse, RateQuote } from '@/common/dto/rate.dto';
import { IRateProvider, ServiceDetail } from '@/carriers/interfaces/carrier.interface';
import { AppConfig } from '@/config/configuration';
import { FEDEX_SERVICES } from '../fedex-services.constants';
import {
  FedexRatingRequest,
  FedexRatingResponse,
  FedexAddress,
  FedexPackage,
  FedexRateReply,
} from '../types/fedex-rating.types';
import {
  ValidationException,
  CarrierServiceException,
} from '@/common/exceptions/carrier.exception';

@Injectable()
export class FedexRatingService implements IRateProvider {
  private readonly logger = new Logger(FedexRatingService.name);

  private readonly serviceCodeMap = {
    STANDARD_OVERNIGHT: 'STANDARD_OVERNIGHT',
    PRIORITY_OVERNIGHT: 'PRIORITY_OVERNIGHT',
    FEDEX_2_DAY: 'FEDEX_2_DAY',
    FEDEX_GROUND: 'FEDEX_GROUND',
    FEDEX_EXPRESS_SAVER: 'FEDEX_EXPRESS_SAVER',
    FIRST_OVERNIGHT: 'FIRST_OVERNIGHT',
  };

  private readonly serviceNameMap = {
    STANDARD_OVERNIGHT: 'FedEx Standard Overnight',
    PRIORITY_OVERNIGHT: 'FedEx Priority Overnight',
    FEDEX_2_DAY: 'FedEx 2Day',
    FEDEX_GROUND: 'FedEx Ground',
    FEDEX_EXPRESS_SAVER: 'FedEx Express Saver',
    FIRST_OVERNIGHT: 'FedEx First Overnight',
  };

  constructor(
    @Inject('IHttpClient') private readonly httpClient: IHttpClient,
    private readonly authService: FedexAuthService,
    private readonly configService: ConfigService<AppConfig>
  ) {}

  async getRates(request: RateRequest): Promise<RateResponse> {
    this.logger.debug('Getting rates from FedEx');

    try {
      const token = await this.authService.authenticate();
      const fedexRequest = this.buildFedexRateRequest(request);

      const fedexConfig = this.configService.get('fedex', { infer: true });
      const url = `${fedexConfig.baseUrl}/rate/${fedexConfig.apiVersion}/rates/quotes`;
      const headers = {
        'Authorization': `Bearer ${token.accessToken}`,
        'Content-Type': 'application/json',
        'X-locale': 'en_US',
      };

      this.logger.debug(`Making rate request to FedEx: ${url}`);

      const response = await this.httpClient.post<FedexRatingResponse>(
        url,
        fedexRequest,
        headers
      );

      return this.parseFedexRateResponse(response);
    } catch (error) {
      this.logger.error('Failed to get rates from FedEx:', error);
      throw error;
    }
  }

  getSupportedServices(): string[] {
    return Object.keys(this.serviceCodeMap);
  }

  getServiceDetails(): ServiceDetail[] {
    return FEDEX_SERVICES;
  }

  private buildFedexRateRequest(request: RateRequest): FedexRatingRequest {
    const shipperAddress = this.buildFedexAddress(request.shipper.address);
    const shipToAddress = this.buildFedexAddress(request.shipTo);
    const packages = request.packages.map(pkg => this.buildFedexPackage(pkg));

    return {
      accountNumber: {
        value: request.shipper.accountNumber || 'DEMO_ACCOUNT',
      },
      requestedShipment: {
        shipper: {
          contact: {
            personName: request.shipper.name,
          },
          address: shipperAddress,
        },
        recipients: [{
          contact: {
            personName: 'Recipient',
          },
          address: shipToAddress,
        }],
        shipDatestamp: new Date().toISOString().split('T')[0],
        serviceType: request.serviceLevel || undefined,
        packagingType: 'YOUR_PACKAGING',
        pickupType: 'DROPOFF_AT_FEDEX_LOCATION',
        requestedPackageLineItems: packages,
        rateRequestType: ['LIST'],
      },
    };
  }

  private buildFedexAddress(address: any): FedexAddress {
    const streetLines = [address.addressLine1];
    if (address.addressLine2) streetLines.push(address.addressLine2);
    if (address.addressLine3) streetLines.push(address.addressLine3);

    return {
      streetLines,
      city: address.city,
      stateOrProvinceCode: address.stateProvinceCode,
      postalCode: address.postalCode,
      countryCode: address.countryCode,
    };
  }

  private buildFedexPackage(pkg: any): FedexPackage {
    const fedexPackage: FedexPackage = {
      weight: {
        units: pkg.packageWeight.unitOfMeasurement === 'LBS' ? 'LB' : 'KG',
        value: pkg.packageWeight.weight,
      },
    };

    if (pkg.dimensions) {
      fedexPackage.dimensions = {
        length: pkg.dimensions.length,
        width: pkg.dimensions.width,
        height: pkg.dimensions.height,
        units: pkg.dimensions.unitOfMeasurement === 'IN' ? 'IN' : 'CM',
      };
    }

    return fedexPackage;
  }

  private parseFedexRateResponse(response: FedexRatingResponse): RateResponse {
    const { output } = response;
    
    if (!output?.rateReplyDetails || output.rateReplyDetails.length === 0) {
      throw new CarrierServiceException(
        'No FedEx rate details found in response',
        { response }
      );
    }

    const rates = output.rateReplyDetails.map(detail => this.buildRateQuote(detail));

    return {
      rates,
      carrier: 'FedEx',
      warnings: [],
      metadata: {
        transactionId: response.transactionId,
      },
    };
  }

  private buildRateQuote(detail: FedexRateReply): RateQuote {
    const serviceCode = detail.serviceType;
    const serviceName = this.serviceNameMap[serviceCode as keyof typeof this.serviceNameMap] || detail.serviceName || serviceCode;
    
    const ratedShipment = detail.ratedShipmentDetails[0];
    
    const quote: RateQuote = {
      serviceCode,
      serviceName,
      totalCharges: ratedShipment.totalNetCharge.toString(),
      currency: ratedShipment.currency,
    };

    if (detail.commit?.dateDetail) {
      const commitDays = detail.operationalDetail?.commitDays?.[0];
      if (commitDays) {
        quote.transitTime = `${commitDays} business day${commitDays !== '1' ? 's' : ''}`;
      }
      
      if (detail.commit.dateDetail.time) {
        quote.guaranteedDelivery = detail.commit.dateDetail.time;
      }
    }

    return quote;
  }
}