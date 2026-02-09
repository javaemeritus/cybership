import { Injectable, Logger } from '@nestjs/common';
import { ICarrier, ServiceDetail } from '@/carriers/interfaces/carrier.interface';
import { RateRequest, RateResponse } from '@/common/dto/rate.dto';
import { LabelRequest, LabelResponse } from '@/common/dto/label.dto';
import { TrackingRequest, TrackingResponse } from '@/common/dto/tracking.dto';
import { AuthToken } from '@/common/entities/auth-token.entity';
import { FedexAuthService } from './services/fedex-auth.service';
import { FedexRatingService } from './services/fedex-rating.service';
import { ConfigurationException } from '@/common/exceptions/carrier.exception';
import { FEDEX_SERVICES } from './fedex-services.constants';

@Injectable()
export class FedexCarrierService implements ICarrier {
  private readonly logger = new Logger(FedexCarrierService.name);

  constructor(
    private readonly authService: FedexAuthService,
    private readonly ratingService: FedexRatingService
  ) {}

  async getRates(request: RateRequest): Promise<RateResponse> {
    this.logger.debug('Processing FedEx rate request');
    return this.ratingService.getRates(request);
  }

  getSupportedServices(): string[] {
    return this.ratingService.getSupportedServices();
  }

  getServiceDetails(): ServiceDetail[] {
    return FEDEX_SERVICES;
  }

  async generateLabel(request: LabelRequest): Promise<LabelResponse> {
    throw new ConfigurationException(
      'FedEx label generation not yet implemented',
      { operation: 'generateLabel', carrier: 'FedEx' }
    );
  }

  getSupportedLabelFormats(): string[] {
    return ['PDF', 'PNG', 'ZPL'];
  }

  async trackPackage(request: TrackingRequest): Promise<TrackingResponse> {
    throw new ConfigurationException(
      'FedEx tracking not yet implemented',
      { operation: 'trackPackage', carrier: 'FedEx' }
    );
  }

  async trackMultiplePackages(trackingNumbers: string[]): Promise<TrackingResponse[]> {
    throw new ConfigurationException(
      'FedEx batch tracking not yet implemented',
      { operation: 'trackMultiplePackages', carrier: 'FedEx' }
    );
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
}