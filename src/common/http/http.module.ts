import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { HttpClientService } from './http-client.service';
import { MockHttpClientService } from './mock-http-client.service';
import { AppConfig } from '@/config/configuration';

@Module({
  imports: [
    HttpModule.register({
      timeout: 30000,
      maxRedirects: 5,
    }),
  ],
  providers: [
    HttpClientService,
    MockHttpClientService,
    {
      provide: 'IHttpClient',
      useFactory: (configService: ConfigService<AppConfig>, httpClient: HttpClientService, mockClient: MockHttpClientService) => {
        const demoMode = configService.get('app.demoMode', { infer: true });
        return demoMode ? mockClient : httpClient;
      },
      inject: [ConfigService, HttpClientService, MockHttpClientService],
    },
  ],
  exports: ['IHttpClient'],
})
export class HttpClientModule {}