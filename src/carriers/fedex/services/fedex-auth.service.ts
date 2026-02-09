import { Injectable, Logger, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IHttpClient } from '@/carriers/interfaces/http-client.interface';
import { AuthToken } from '@/common/entities/auth-token.entity';
import { FedexOAuthRequest, FedexOAuthResponse } from '../types/fedex-auth.types';
import { AppConfig } from '@/config/configuration';
import { IAuthProvider } from '@/carriers/interfaces/carrier.interface';
import {
  AuthenticationException,
  ConfigurationException,
} from '@/common/exceptions/carrier.exception';

@Injectable()
export class FedexAuthService implements IAuthProvider {
  private readonly logger = new Logger(FedexAuthService.name);
  private tokenCache: Map<string, AuthToken> = new Map();

  constructor(
    @Inject('IHttpClient') private readonly httpClient: IHttpClient,
    private readonly configService: ConfigService<AppConfig>
  ) {}

  async authenticate(): Promise<AuthToken> {
    const cacheKey = 'fedex_token';
    const cachedToken = this.tokenCache.get(cacheKey);

    if (cachedToken && !cachedToken.isExpired()) {
      this.logger.debug('Returning cached FedEx token');
      return cachedToken;
    }

    this.logger.debug('Requesting new FedEx access token');

    try {
      const token = await this.requestNewToken();
      this.tokenCache.set(cacheKey, token);
      
      this.logger.debug(`FedEx token acquired successfully, expires in ${token.expiresIn} seconds`);
      return token;
    } catch (error) {
      this.logger.error('Failed to authenticate with FedEx:', error);
      throw error;
    }
  }

  isTokenValid(token: AuthToken): boolean {
    return !token.isExpired();
  }

  async refreshToken(token: AuthToken): Promise<AuthToken> {
    this.logger.debug('Refreshing FedEx token');
    return this.authenticate();
  }

  private async requestNewToken(): Promise<AuthToken> {
    const fedexConfig = this.configService.get('fedex', { infer: true });
    
    if (!fedexConfig?.clientId || !fedexConfig?.clientSecret) {
      throw new ConfigurationException(
        'FedEx client credentials not configured',
        { missingFields: ['clientId', 'clientSecret'] }
      );
    }
    
    const requestBody: FedexOAuthRequest = {
      grant_type: 'client_credentials',
      client_id: fedexConfig.clientId,
      client_secret: fedexConfig.clientSecret,
    };

    try {
      const response = await this.httpClient.post<FedexOAuthResponse>(
        fedexConfig.oauthUrl,
        requestBody,
        {
          'Content-Type': 'application/x-www-form-urlencoded',
        }
      );

      return new AuthToken(
        response.access_token,
        response.token_type,
        response.expires_in
      );
    } catch (error) {
      throw new AuthenticationException(
        'Failed to request FedEx access token',
        { originalError: error.message }
      );
    }
  }

  clearTokenCache(): void {
    this.tokenCache.clear();
    this.logger.debug('FedEx token cache cleared');
  }
}