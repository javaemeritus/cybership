import { Injectable, Logger } from '@nestjs/common';
import { ICarrier } from '@/carriers/interfaces/carrier.interface';
import { RateRequest, RateResponse } from '@/common/dto/rate.dto';
import { LabelRequest, LabelResponse } from '@/common/dto/label.dto';
import { TrackingRequest, TrackingResponse } from '@/common/dto/tracking.dto';
import { AuthToken } from '@/common/entities/auth-token.entity';
import { UpsAuthService } from './services/ups-auth.service';
import { UpsRatingService } from './services/ups-rating.service';
import { UpsLabelService } from './services/ups-label.service';
import { UpsTrackingService } from './services/ups-tracking.service';
import { RateRequestSchema } from '@/common/validators/address.validator';
import { ValidationException } from '@/common/exceptions/carrier.exception';
import { UPS_SERVICES } from './ups-services.constants';
import { ServiceDetail } from '../interfaces/carrier.interface';

@Injectable()
export class UpsCarrierService implements ICarrier {
  private readonly logger = new Logger(UpsCarrierService.name);

  constructor(
    private readonly authService: UpsAuthService,
    private readonly ratingService: UpsRatingService,
    private readonly labelService: UpsLabelService,
    private readonly trackingService: UpsTrackingService
  ) {}

  async getRates(request: RateRequest): Promise<RateResponse> {
    this.logger.debug('Processing rate request');

    this.validateRateRequest(request);

    try {
      const response = await this.ratingService.getRates(request);
      this.logger.debug(`Retrieved ${response.rates.length} rates from UPS`);
      return response;
    } catch (error) {
      this.logger.error('Failed to get rates:', error);
      throw error;
    }
  }

  async authenticate(): Promise<AuthToken> {
    return this.authService.authenticate();
  }

  isTokenValid(token: AuthToken): boolean {
    return this.authService.isTokenValid(token);
  }

  async refreshToken(token: AuthToken): Promise<AuthToken> {
    return this.authService.refreshToken(token);
  }

  getSupportedServices(): string[] {
    return this.ratingService.getSupportedServices ? this.ratingService.getSupportedServices() : ['01', '02', '03'];
  }

  getServiceDetails(): ServiceDetail[] {
    return UPS_SERVICES;
  }

  async generateLabel(request: LabelRequest): Promise<LabelResponse> {
    this.logger.debug('Processing label generation request');
    return this.labelService.generateLabel(request);
  }

  getSupportedLabelFormats(): string[] {
    return this.labelService.getSupportedLabelFormats();
  }

  async trackPackage(request: TrackingRequest): Promise<TrackingResponse> {
    this.logger.debug('Processing tracking request');
    return this.trackingService.trackPackage(request);
  }

  async trackMultiplePackages(trackingNumbers: string[]): Promise<TrackingResponse[]> {
    this.logger.debug(`Processing batch tracking request for ${trackingNumbers.length} packages`);
    return this.trackingService.trackMultiplePackages(trackingNumbers);
  }

  private validateRateRequest(request: RateRequest): void {
    try {
      RateRequestSchema.parse(request);
    } catch (error) {
      throw new ValidationException(
        'Invalid rate request format',
        { validationErrors: error.errors }
      );
    }

    if (!request.packages || request.packages.length === 0) {
      throw new ValidationException(
        'At least one package is required',
        { field: 'packages' }
      );
    }

    const maxPackages = 200;
    if (request.packages.length > maxPackages) {
      throw new ValidationException(
        `Too many packages. Maximum allowed: ${maxPackages}`,
        { field: 'packages', maxAllowed: maxPackages, provided: request.packages.length }
      );
    }

    for (let i = 0; i < request.packages.length; i++) {
      const pkg = request.packages[i];
      
      const maxWeight = pkg.packageWeight.unitOfMeasurement === 'LBS' ? 150 : 70;
      if (pkg.packageWeight.weight > maxWeight) {
        throw new ValidationException(
          `Package ${i + 1} exceeds maximum weight of ${maxWeight} ${pkg.packageWeight.unitOfMeasurement}`,
          { packageIndex: i, maxWeight, unit: pkg.packageWeight.unitOfMeasurement }
        );
      }

      const maxDimension = pkg.dimensions.unitOfMeasurement === 'IN' ? 108 : 270;
      const totalDimensions = pkg.dimensions.length + pkg.dimensions.width + pkg.dimensions.height;
      if (totalDimensions > maxDimension) {
        throw new ValidationException(
          `Package ${i + 1} total dimensions exceed maximum of ${maxDimension} ${pkg.dimensions.unitOfMeasurement}`,
          { packageIndex: i, maxDimension, unit: pkg.dimensions.unitOfMeasurement }
        );
      }
    }
  }
}