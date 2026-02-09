import { Injectable, Logger } from '@nestjs/common';
import { ICarrier, CarrierType } from './interfaces/carrier.interface';
import { UpsCarrierService } from './ups/ups-carrier.service';
import { FedexCarrierService } from './fedex/fedex-carrier.service';
import { ConfigurationException } from '@/common/exceptions/carrier.exception';

@Injectable()
export class CarrierFactoryService {
  private readonly logger = new Logger(CarrierFactoryService.name);

  constructor(
    private readonly upsCarrier: UpsCarrierService,
    private readonly fedexCarrier: FedexCarrierService
  ) {}

  getCarrier(carrierType: CarrierType): ICarrier {
    this.logger.debug(`Getting carrier for type: ${carrierType}`);

    switch (carrierType) {
      case CarrierType.UPS:
        return this.upsCarrier;
      
      case CarrierType.FEDEX:
        return this.fedexCarrier;
      
      case CarrierType.USPS:
      case CarrierType.DHL:
        throw new ConfigurationException(
          `Carrier ${carrierType} is not yet implemented`,
          { availableCarriers: this.getSupportedCarriers(), requestedCarrier: carrierType }
        );
      
      default:
        throw new ConfigurationException(
          `Unknown carrier type: ${carrierType}`,
          { supportedCarriers: Object.values(CarrierType) }
        );
    }
  }

  getSupportedCarriers(): CarrierType[] {
    return [CarrierType.UPS, CarrierType.FEDEX];
  }

  isCarrierSupported(carrierType: CarrierType): boolean {
    return this.getSupportedCarriers().includes(carrierType);
  }

  getCarrierCapabilities(carrierType: CarrierType): {
    supportsRates: boolean;
    supportsLabels: boolean;
    supportsTracking: boolean;
  } {
    const carrier = this.getCarrier(carrierType);
    
    return {
      supportsRates: typeof carrier.getRates === 'function',
      supportsLabels: typeof carrier.generateLabel === 'function',
      supportsTracking: typeof carrier.trackPackage === 'function',
    };
  }
}