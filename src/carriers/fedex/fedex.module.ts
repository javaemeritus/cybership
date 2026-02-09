import { Module } from '@nestjs/common';
import { FedexCarrierService } from './fedex-carrier.service';
import { FedexAuthService } from './services/fedex-auth.service';
import { FedexRatingService } from './services/fedex-rating.service';
import { HttpClientModule } from '@/common/http/http.module';
import { ConfigModule } from '@/config/config.module';

@Module({
  imports: [HttpClientModule, ConfigModule],
  providers: [FedexCarrierService, FedexAuthService, FedexRatingService],
  exports: [FedexCarrierService],
})
export class FedexModule {}