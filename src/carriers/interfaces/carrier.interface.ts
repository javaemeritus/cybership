import { RateRequest, RateResponse } from '@/common/dto/rate.dto';
import { LabelRequest, LabelResponse } from '@/common/dto/label.dto';
import { TrackingRequest, TrackingResponse } from '@/common/dto/tracking.dto';
import { AuthToken } from '@/common/entities/auth-token.entity';

export interface ICarrier extends IRateProvider, ILabelProvider, ITrackingProvider, IAuthProvider {
}

export interface IRateProvider {
  getRates(request: RateRequest): Promise<RateResponse>;
  getSupportedServices(): string[];
  getServiceDetails(): ServiceDetail[];
}

export interface ServiceDetail {
  code: string;
  name: string;
  type: 'express' | 'ground' | 'international';
  description: string;
}

export interface ILabelProvider {
  generateLabel(request: LabelRequest): Promise<LabelResponse>;
  getSupportedLabelFormats(): string[];
}

export interface ITrackingProvider {
  trackPackage(request: TrackingRequest): Promise<TrackingResponse>;
  trackMultiplePackages(trackingNumbers: string[]): Promise<TrackingResponse[]>;
}

export interface IAuthProvider {
  authenticate(): Promise<AuthToken>;
  isTokenValid(token: AuthToken): boolean;
  refreshToken(token: AuthToken): Promise<AuthToken>;
}

export interface ICarrierConfig {
  clientId: string;
  clientSecret: string;
  baseUrl: string;
  oauthUrl: string;
  apiVersion: string;
}

export enum CarrierType {
  UPS = 'UPS',
  FEDEX = 'FEDEX',
  USPS = 'USPS',
  DHL = 'DHL',
}