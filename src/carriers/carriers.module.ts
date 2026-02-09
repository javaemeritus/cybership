import { Module } from '@nestjs/common';
import { UpsModule } from './ups/ups.module';
import { FedexModule } from './fedex/fedex.module';
import { CarrierFactoryService } from './carrier-factory.service';
import { ShippingService } from './shipping.service';
import { ShippingController } from './controllers/shipping.controller';

@Module({
  imports: [UpsModule, FedexModule],
  controllers: [ShippingController],
  providers: [CarrierFactoryService, ShippingService],
  exports: [ShippingService, CarrierFactoryService],
})
export class CarriersModule {}