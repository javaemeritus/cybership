import { Injectable, Logger, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IHttpClient } from '@/carriers/interfaces/http-client.interface';
import { UpsAuthService } from './ups-auth.service';
import { TrackingRequest, TrackingResponse, TrackingEvent, TrackingStatus } from '@/common/dto/tracking.dto';
import { ITrackingProvider } from '@/carriers/interfaces/carrier.interface';
import { AppConfig } from '@/config/configuration';
import {
  ValidationException,
  CarrierServiceException,
} from '@/common/exceptions/carrier.exception';

@Injectable()
export class UpsTrackingService implements ITrackingProvider {
  private readonly logger = new Logger(UpsTrackingService.name);

  private readonly statusMap = {
    'I': TrackingStatus.IN_TRANSIT,
    'D': TrackingStatus.DELIVERED,
    'X': TrackingStatus.EXCEPTION,
    'P': TrackingStatus.PICKUP,
    'M': TrackingStatus.MANIFEST,
    'O': TrackingStatus.ORIGIN,
    'A': TrackingStatus.DESTINATION,
  };

  constructor(
    @Inject('IHttpClient') private readonly httpClient: IHttpClient,
    private readonly authService: UpsAuthService,
    private readonly configService: ConfigService<AppConfig>
  ) {}

  async trackPackage(request: TrackingRequest): Promise<TrackingResponse> {
    this.logger.debug(`Tracking UPS package: ${request.trackingNumber}`);

    try {
      const token = await this.authService.authenticate();
      const upsConfig = this.configService.get('ups', { infer: true });

      const url = `${upsConfig.baseUrl}/api/track/${upsConfig.apiVersion}/details/${request.trackingNumber}`;
      const headers = {
        'Authorization': `Bearer ${token.accessToken}`,
        'Content-Type': 'application/json',
        'transId': this.generateTransactionId(),
        'transactionSrc': 'testing',
      };

      this.logger.debug(`Making tracking request to UPS: ${url}`);

      const response = await this.httpClient.get<any>(url, headers);

      return this.parseUpsTrackingResponse(response, request.trackingNumber);
    } catch (error) {
      this.logger.error('Failed to track UPS package:', error);
      throw error;
    }
  }

  async trackMultiplePackages(trackingNumbers: string[]): Promise<TrackingResponse[]> {
    this.logger.debug(`Tracking ${trackingNumbers.length} UPS packages`);

    const trackingPromises = trackingNumbers.map(trackingNumber => 
      this.trackPackage({ trackingNumber })
    );

    try {
      return await Promise.all(trackingPromises);
    } catch (error) {
      this.logger.error('Failed to track multiple UPS packages:', error);
      throw error;
    }
  }

  private parseUpsTrackingResponse(response: any, trackingNumber: string): TrackingResponse {
    const trackResponse = response.trackResponse;
    
    if (!trackResponse?.shipment) {
      throw new CarrierServiceException(
        `No tracking information found for ${trackingNumber}`,
        { trackingNumber, response }
      );
    }

    const shipment = trackResponse.shipment[0];
    const package_ = shipment.package[0];
    
    const events: TrackingEvent[] = package_.activity?.map((activity: any) => ({
      timestamp: new Date(`${activity.date} ${activity.time}`).toISOString(),
      status: this.mapUpsStatus(activity.status?.code || 'I'),
      description: activity.status?.description || 'In Transit',
      location: activity.location?.address?.city,
      city: activity.location?.address?.city,
      state: activity.location?.address?.stateProvinceCode,
      country: activity.location?.address?.countryCode,
    })) || [];

    const currentStatus = events.length > 0 ? events[0].status : TrackingStatus.IN_TRANSIT;

    return {
      trackingNumber,
      currentStatus,
      events,
      estimatedDelivery: shipment.deliveryDate?.[0]?.date,
      carrier: 'UPS',
      warnings: trackResponse.Response?.Alert?.map((alert: any) => alert.Description) || [],
    };
  }

  private mapUpsStatus(upsStatusCode: string): TrackingStatus {
    return this.statusMap[upsStatusCode as keyof typeof this.statusMap] || TrackingStatus.IN_TRANSIT;
  }

  private generateTransactionId(): string {
    return `ups_track_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}