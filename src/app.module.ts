import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { CarriersModule } from './carriers/carriers.module';
import { HttpClientModule } from './common/http/http.module';

@Module({
  imports: [ConfigModule, HttpClientModule, CarriersModule],
})
export class AppModule {}