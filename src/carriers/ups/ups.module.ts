import { Module } from '@nestjs/common';
import { UpsCarrierService } from './ups-carrier.service';
import { UpsAuthService } from './services/ups-auth.service';
import { UpsRatingService } from './services/ups-rating.service';
import { UpsLabelService } from './services/ups-label.service';
import { UpsTrackingService } from './services/ups-tracking.service';
import { HttpClientModule } from '@/common/http/http.module';
import { ConfigModule } from '@/config/config.module';

@Module({
  imports: [HttpClientModule, ConfigModule],
  providers: [
    UpsCarrierService, 
    UpsAuthService, 
    UpsRatingService, 
    UpsLabelService, 
    UpsTrackingService
  ],
  exports: [UpsCarrierService],
})
export class UpsModule {}