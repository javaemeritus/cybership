import { Controller, Post, Body, Get, Param, ValidationPipe, HttpStatus, NotFoundException, BadRequestException } from '@nestjs/common';
import { ShippingService } from '../shipping.service';
import { CarrierFactoryService } from '../carrier-factory.service';
import { RateRequest } from '@/common/dto/rate.dto';
import { LabelRequest } from '@/common/dto/label.dto';
import { CarrierType } from '../interfaces/carrier.interface';
import { ConfigurationException, ValidationException } from '@/common/exceptions/carrier.exception';

@Controller('api')
export class ShippingController {
  constructor(
    private readonly shippingService: ShippingService,
    private readonly carrierFactory: CarrierFactoryService
  ) {}

  @Post('rates')
  async getRatesFromAllCarriers(@Body(new ValidationPipe()) request: RateRequest) {
    return this.shippingService.getRatesFromMultipleCarriers({
      ...request,
      sortBy: 'price',
    });
  }

  @Post('rates/ups')
  async getRatesFromUps(@Body(new ValidationPipe()) request: RateRequest) {
    return this.shippingService.getRatesFromCarrier(request, CarrierType.UPS);
  }

  @Post('rates/:carrier')
  async getRatesFromCarrier(
    @Param('carrier') carrier: string,
    @Body(new ValidationPipe()) request: RateRequest
  ) {
    const carrierType = carrier.toUpperCase() as CarrierType;
    
    if (!this.shippingService.isCarrierSupported(carrierType)) {
      throw new ConfigurationException(
        `Carrier '${carrier}' is not supported. Supported carriers: ${this.shippingService.getSupportedCarriers().join(', ')}`,
        { 
          requestedCarrier: carrier,
          supportedCarriers: this.shippingService.getSupportedCarriers(),
          availableEndpoints: this.shippingService.getSupportedCarriers().map(c => `/api/rates/${c.toLowerCase()}`)
        }
      );
    }

    return this.shippingService.getRatesFromCarrier(request, carrierType);
  }

  @Post('rates/:carrier/:serviceCode')
  async getSpecificRate(
    @Param('carrier') carrier: string,
    @Param('serviceCode') serviceCode: string,
    @Body(new ValidationPipe()) request: RateRequest
  ) {
    const carrierType = carrier.toUpperCase() as CarrierType;
    
    if (!this.shippingService.isCarrierSupported(carrierType)) {
      throw new ConfigurationException(
        `Carrier '${carrier}' is not supported. Supported carriers: ${this.shippingService.getSupportedCarriers().join(', ')}`,
        { 
          requestedCarrier: carrier,
          supportedCarriers: this.shippingService.getSupportedCarriers()
        }
      );
    }

    const rate = await this.shippingService.getRate(request, carrierType, serviceCode);
    
    if (!rate) {
      throw new ValidationException(
        `Service code '${serviceCode}' is not available for carrier '${carrier}'. Please check available services at /api/carriers/${carrier.toLowerCase()}/services`,
        {
          requestedServiceCode: serviceCode,
          carrier: carrier,
          availableServicesEndpoint: `/api/carriers/${carrier.toLowerCase()}/services`
        }
      );
    }

    return rate;
  }

  @Get('carriers')
  async getSupportedCarriers() {
    return {
      carriers: this.shippingService.getSupportedCarriers(),
      count: this.shippingService.getSupportedCarriers().length,
    };
  }

  @Get('carriers/:carrier/services')
  async getCarrierServices(@Param('carrier') carrier: string) {
    const carrierType = carrier.toUpperCase() as CarrierType;
    
    if (!this.shippingService.isCarrierSupported(carrierType)) {
      throw new ConfigurationException(
        `Carrier '${carrier}' is not currently supported. We currently support: ${this.shippingService.getSupportedCarriers().join(', ')}.`,
        { 
          requestedCarrier: carrier,
          supportedCarriers: this.shippingService.getSupportedCarriers(),
          suggestion: 'Please use one of the supported carriers or contact support to request this carrier integration.',
          availableEndpoints: this.shippingService.getSupportedCarriers().map(c => `/api/carriers/${c.toLowerCase()}/services`)
        }
      );
    }

    const carrierInstance = this.carrierFactory.getCarrier(carrierType);
    const services = carrierInstance.getServiceDetails();
    const capabilities = this.shippingService.getCarrierCapabilities(carrierType);

    return {
      carrier: carrierType,
      services,
      serviceCount: services.length,
      capabilities,
    };
  }

  @Get('carriers/:carrier/capabilities')
  async getCarrierCapabilities(@Param('carrier') carrier: string) {
    const carrierType = carrier.toUpperCase() as CarrierType;
    
    if (!this.shippingService.isCarrierSupported(carrierType)) {
      throw new ConfigurationException(
        `Carrier '${carrier}' is not supported`,
        { 
          requestedCarrier: carrier,
          supportedCarriers: this.shippingService.getSupportedCarriers()
        }
      );
    }

    return {
      carrier: carrierType,
      capabilities: this.shippingService.getCarrierCapabilities(carrierType),
    };
  }

  @Get('capabilities')
  async getAllCarrierCapabilities() {
    return {
      carriers: this.shippingService.getAllCarrierCapabilities(),
      supportedCarriers: this.shippingService.getSupportedCarriers(),
    };
  }

  @Post('labels/:carrier')
  async generateLabel(
    @Param('carrier') carrier: string,
    @Body(new ValidationPipe()) request: LabelRequest
  ) {
    const carrierType = carrier.toUpperCase() as CarrierType;
    
    if (!this.shippingService.isCarrierSupported(carrierType)) {
      throw new ConfigurationException(
        `Carrier '${carrier}' is not supported for label generation`,
        { 
          requestedCarrier: carrier,
          supportedCarriers: this.shippingService.getSupportedCarriers()
        }
      );
    }

    return this.shippingService.generateLabel(request, carrierType);
  }

  @Get('tracking/:carrier/:trackingNumber')
  async trackPackage(
    @Param('carrier') carrier: string,
    @Param('trackingNumber') trackingNumber: string
  ) {
    const carrierType = carrier.toUpperCase() as CarrierType;
    
    if (!this.shippingService.isCarrierSupported(carrierType)) {
      throw new ConfigurationException(
        `Carrier '${carrier}' is not supported for tracking`,
        { 
          requestedCarrier: carrier,
          supportedCarriers: this.shippingService.getSupportedCarriers()
        }
      );
    }

    return this.shippingService.trackPackage({ trackingNumber }, carrierType);
  }

  @Post('tracking/:carrier')
  async trackMultiplePackages(
    @Param('carrier') carrier: string,
    @Body() body: { trackingNumbers: string[] }
  ) {
    const carrierType = carrier.toUpperCase() as CarrierType;
    
    if (!this.shippingService.isCarrierSupported(carrierType)) {
      throw new ConfigurationException(
        `Carrier '${carrier}' is not supported for tracking`,
        { 
          requestedCarrier: carrier,
          supportedCarriers: this.shippingService.getSupportedCarriers()
        }
      );
    }

    return this.shippingService.trackMultiplePackages(body.trackingNumbers, carrierType);
  }

  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}