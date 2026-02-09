import { IsNotEmpty, IsOptional, IsString, IsEnum, IsArray } from 'class-validator';

export class TrackingRequest {
  @IsNotEmpty()
  @IsString()
  trackingNumber: string;

  @IsOptional()
  @IsString()
  carrierCode?: string;
}

export enum TrackingStatus {
  IN_TRANSIT = 'IN_TRANSIT',
  DELIVERED = 'DELIVERED',
  EXCEPTION = 'EXCEPTION',
  PICKUP = 'PICKUP',
  MANIFEST = 'MANIFEST',
  ORIGIN = 'ORIGIN',
  DESTINATION = 'DESTINATION',
}

export class TrackingEvent {
  @IsNotEmpty()
  @IsString()
  timestamp: string;

  @IsNotEmpty()
  @IsEnum(TrackingStatus)
  status: TrackingStatus;

  @IsNotEmpty()
  @IsString()
  description: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  state?: string;

  @IsOptional()
  @IsString()
  country?: string;
}

export class TrackingResponse {
  @IsNotEmpty()
  @IsString()
  trackingNumber: string;

  @IsNotEmpty()
  @IsEnum(TrackingStatus)
  currentStatus: TrackingStatus;

  @IsNotEmpty()
  @IsArray()
  events: TrackingEvent[];

  @IsOptional()
  @IsString()
  estimatedDelivery?: string;

  @IsOptional()
  @IsString()
  carrier?: string;

  @IsOptional()
  warnings?: string[];
}