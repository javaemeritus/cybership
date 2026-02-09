import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { AppConfig } from './config/configuration';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { ValidationException } from './common/exceptions/carrier.exception';
import 'reflect-metadata';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  try {
    const app = await NestFactory.create(AppModule);
    
    const configService = app.get(ConfigService<AppConfig>);
    const port = configService.get('app.port', { infer: true });
    const nodeEnv = configService.get('app.nodeEnv', { infer: true });

    app.useGlobalFilters(new HttpExceptionFilter());
    
    app.useGlobalInterceptors(new ResponseInterceptor());
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
        disableErrorMessages: nodeEnv === 'production',
        exceptionFactory: (errors) => {
          const messages = errors.map(error => 
            Object.values(error.constraints || {}).join(', ')
          );
          throw new ValidationException(
            `Validation failed: ${messages.join('; ')}`,
            { validationErrors: errors }
          );
        },
      })
    );

    app.enableCors();

    await app.listen(port);
    
    logger.log(`Carrier Integration Service is running on port ${port}`);
    logger.log(`Environment: ${nodeEnv}`);
  } catch (error) {
    logger.error('Failed to start application:', error);
    process.exit(1);
  }
}

bootstrap();