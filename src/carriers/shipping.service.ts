import { Injectable, Logger } from '@nestjs/common';
import { CarrierFactoryService } from './carrier-factory.service';
import { RateRequest, RateResponse, RateQuote } from '@/common/dto/rate.dto';
import { LabelRequest, LabelResponse } from '@/common/dto/label.dto';
import { TrackingRequest, TrackingResponse } from '@/common/dto/tracking.dto';
import { CarrierType } from './interfaces/carrier.interface';
import {
  ValidationException,
} from '@/common/exceptions/carrier.exception';

export interface MultiCarrierRateRequest extends RateRequest {
  carriers?: CarrierType[];
  includeTransitTime?: boolean;
  sortBy?: 'price' | 'transitTime' | 'service';
}

export interface MultiCarrierRateResponse {
  rates: Array<RateQuote & { carrier: CarrierType }>;
  requestId: string;
  timestamp: Date;
  errors?: Array<{
    carrier: CarrierType;
    error: string;
    code: string;
  }>;
  metadata?: {
    totalCarriersQueried: number;
    successfulCarriers: number;
    failedCarriers: number;
    queryDurationMs: number;
  };
}

@Injectable()
export class ShippingService {
  private readonly logger = new Logger(ShippingService.name);

  constructor(private readonly carrierFactory: CarrierFactoryService) {}

  async getRatesFromCarrier(
    request: RateRequest,
    carrierType: CarrierType
  ): Promise<RateResponse> {
    this.logger.debug(`Getting rates from ${carrierType}`);
    this.validateRequest(request);

    const carrier = this.carrierFactory.getCarrier(carrierType);
    
    try {
      const response = await carrier.getRates(request);
      this.logger.debug(`Successfully retrieved ${response.rates.length} rates from ${carrierType}`);
      return response;
    } catch (error) {
      this.logger.error(`Failed to get rates from ${carrierType}:`, error);
      throw error;
    }
  }

  async getRatesFromMultipleCarriers(
    request: MultiCarrierRateRequest
  ): Promise<MultiCarrierRateResponse> {
    const startTime = Date.now();
    const requestId = this.generateRequestId();
    
    this.logger.debug(`Processing multi-carrier rate request ${requestId}`);

    this.validateRequest(request);

    const carriersToQuery = request.carriers || this.carrierFactory.getSupportedCarriers();
    const results = await this.queryCarriersInParallel(request, carriersToQuery);
    
    const allRates = this.aggregateRates(results);
    const sortedRates = this.sortRates(allRates, request.sortBy || 'price');
    
    const errors = results
      .filter(result => result.error)
      .map(result => ({
        carrier: result.carrier,
        error: result.error!.message,
        code: result.error!.code || 'UNKNOWN_ERROR',
      }));

    const endTime = Date.now();
    
    return {
      rates: sortedRates,
      requestId,
      timestamp: new Date(),
      errors: errors.length > 0 ? errors : undefined,
      metadata: {
        totalCarriersQueried: carriersToQuery.length,
        successfulCarriers: results.filter(r => r.response).length,
        failedCarriers: results.filter(r => r.error).length,
        queryDurationMs: endTime - startTime,
      },
    };
  }

  async getRate(
    request: RateRequest,
    carrierType: CarrierType,
    serviceCode?: string
  ): Promise<RateQuote | null> {
    if (serviceCode) {
      const modifiedRequest = {
        ...request,
        serviceLevel: serviceCode as any,
      };
      const response = await this.getRatesFromCarrier(modifiedRequest, carrierType);
      return response.rates.find(rate => rate.serviceCode === serviceCode) || null;
    }

    const response = await this.getRatesFromCarrier(request, carrierType);
    return response.rates.length > 0 ? response.rates[0] : null;
  }

  getSupportedCarriers(): CarrierType[] {
    return this.carrierFactory.getSupportedCarriers();
  }

  isCarrierSupported(carrierType: CarrierType): boolean {
    return this.carrierFactory.isCarrierSupported(carrierType);
  }

  private async queryCarriersInParallel(
    request: RateRequest,
    carriers: CarrierType[]
  ): Promise<Array<{
    carrier: CarrierType;
    response?: RateResponse;
    error?: { message: string; code?: string };
  }>> {
    const promises = carriers.map(async (carrierType) => {
      try {
        if (!this.isCarrierSupported(carrierType)) {
          return {
            carrier: carrierType,
            error: {
              message: `Carrier ${carrierType} is not supported`,
              code: 'UNSUPPORTED_CARRIER',
            },
          };
        }

        const response = await this.getRatesFromCarrier(request, carrierType);
        return { carrier: carrierType, response };
      } catch (error) {
        this.logger.warn(`Failed to get rates from ${carrierType}:`, error);
        return {
          carrier: carrierType,
          error: {
            message: error.message || 'Unknown error',
            code: error.code || 'CARRIER_ERROR',
          },
        };
      }
    });

    return Promise.all(promises);
  }

  private aggregateRates(
    results: Array<{
      carrier: CarrierType;
      response?: RateResponse;
      error?: { message: string; code?: string };
    }>
  ): Array<RateQuote & { carrier: CarrierType }> {
    const allRates: Array<RateQuote & { carrier: CarrierType }> = [];

    for (const result of results) {
      if (result.response) {
        for (const rate of result.response.rates) {
          allRates.push({
            ...rate,
            carrier: result.carrier,
          });
        }
      }
    }

    return allRates;
  }

  private sortRates(
    rates: Array<RateQuote & { carrier: CarrierType }>,
    sortBy: 'price' | 'transitTime' | 'service'
  ): Array<RateQuote & { carrier: CarrierType }> {
    switch (sortBy) {
      case 'price':
        return rates.sort((a, b) => parseFloat(a.totalCharges) - parseFloat(b.totalCharges));
      
      case 'transitTime':
        return rates.sort((a, b) => {
          const aTime = this.parseTransitTime(a.transitTime);
          const bTime = this.parseTransitTime(b.transitTime);
          return aTime - bTime;
        });
      
      case 'service':
        return rates.sort((a, b) => a.serviceName.localeCompare(b.serviceName));
      
      default:
        return rates;
    }
  }

  private parseTransitTime(transitTime?: string): number {
    if (!transitTime) return Infinity;
    
    const match = transitTime.match(/(\d+)/);
    return match ? parseInt(match[1], 10) : Infinity;
  }

  async generateLabel(
    request: LabelRequest,
    carrierType: CarrierType
  ): Promise<LabelResponse> {
    this.logger.debug(`Generating label with ${carrierType}`);

    this.validateLabelRequest(request);

    const carrier = this.carrierFactory.getCarrier(carrierType);
    
    try {
      const response = await carrier.generateLabel(request);
      this.logger.debug(`Successfully generated label with ${carrierType}`);
      return response;
    } catch (error) {
      this.logger.error(`Failed to generate label with ${carrierType}:`, error);
      throw error;
    }
  }

  async trackPackage(
    request: TrackingRequest,
    carrierType: CarrierType
  ): Promise<TrackingResponse> {
    this.logger.debug(`Tracking package ${request.trackingNumber} with ${carrierType}`);

    this.validateTrackingRequest(request);

    const carrier = this.carrierFactory.getCarrier(carrierType);
    
    try {
      const response = await carrier.trackPackage(request);
      this.logger.debug(`Successfully tracked package with ${carrierType}`);
      return response;
    } catch (error) {
      this.logger.error(`Failed to track package with ${carrierType}:`, error);
      throw error;
    }
  }

  async trackMultiplePackages(
    trackingNumbers: string[],
    carrierType: CarrierType
  ): Promise<TrackingResponse[]> {
    this.logger.debug(`Tracking ${trackingNumbers.length} packages with ${carrierType}`);

    if (!trackingNumbers || trackingNumbers.length === 0) {
      throw new ValidationException('At least one tracking number is required');
    }

    const carrier = this.carrierFactory.getCarrier(carrierType);
    
    try {
      const responses = await carrier.trackMultiplePackages(trackingNumbers);
      this.logger.debug(`Successfully tracked ${responses.length} packages with ${carrierType}`);
      return responses;
    } catch (error) {
      this.logger.error(`Failed to track packages with ${carrierType}:`, error);
      throw error;
    }
  }

  getCarrierCapabilities(carrierType: CarrierType) {
    return this.carrierFactory.getCarrierCapabilities(carrierType);
  }

  getAllCarrierCapabilities() {
    const capabilities = {};
    this.getSupportedCarriers().forEach(carrierType => {
      capabilities[carrierType] = this.getCarrierCapabilities(carrierType);
    });
    return capabilities;
  }

  private validateLabelRequest(request: LabelRequest): void {
    if (!request) {
      throw new ValidationException('Label request is required');
    }

    if (!request.packages || request.packages.length === 0) {
      throw new ValidationException('At least one package is required for label generation');
    }

    if (!request.serviceCode) {
      throw new ValidationException('Service code is required for label generation');
    }
  }

  private validateTrackingRequest(request: TrackingRequest): void {
    if (!request) {
      throw new ValidationException('Tracking request is required');
    }

    if (!request.trackingNumber) {
      throw new ValidationException('Tracking number is required');
    }

    if (!/^[A-Z0-9]{10,35}$/.test(request.trackingNumber)) {
      throw new ValidationException(
        'Invalid tracking number format. Must be 10-35 alphanumeric characters.',
        { trackingNumber: request.trackingNumber }
      );
    }
  }

  private validateRequest(request: RateRequest): void {
    if (!request) {
      throw new ValidationException('Rate request is required');
    }

    if (!request.packages || request.packages.length === 0) {
      throw new ValidationException('At least one package is required');
    }

    if (!request.shipFrom || !request.shipTo) {
      throw new ValidationException('Ship from and ship to addresses are required');
    }
  }

  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}