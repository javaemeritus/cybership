import { Injectable, Logger, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IHttpClient } from '@/carriers/interfaces/http-client.interface';
import { AuthToken } from '@/common/entities/auth-token.entity';
import { UpsOAuthRequest, UpsOAuthResponse, UpsAuthHeaders } from '../types/ups-auth.types';
import { AppConfig } from '@/config/configuration';
import {
  AuthenticationException,
  ConfigurationException,
} from '@/common/exceptions/carrier.exception';

@Injectable()
export class UpsAuthService {
  private readonly logger = new Logger(UpsAuthService.name);
  private tokenCache: Map<string, AuthToken> = new Map();

  constructor(
    @Inject('IHttpClient') private readonly httpClient: IHttpClient,
    private readonly configService: ConfigService<AppConfig>
  ) {}

  async authenticate(): Promise<AuthToken> {
    const cacheKey = 'ups_token';
    const cachedToken = this.tokenCache.get(cacheKey);

    if (cachedToken && !cachedToken.isExpired()) {
      this.logger.debug('Returning cached token');
      return cachedToken;
    }

    this.logger.debug('Requesting new access token from UPS');
    
    try {
      const token = await this.requestNewToken();
      this.tokenCache.set(cacheKey, token);
      
      this.logger.debug(`Token acquired successfully, expires in ${token.expiresIn} seconds`);
      return token;
    } catch (error) {
      this.logger.error('Failed to authenticate with UPS:', error);
      throw error;
    }
  }

  isTokenValid(token: AuthToken): boolean {
    return !token.isExpired();
  }

  async refreshToken(token: AuthToken): Promise<AuthToken> {
    this.logger.debug('Refreshing UPS token');
    return this.authenticate();
  }

  private async requestNewToken(): Promise<AuthToken> {
    const upsConfig = this.configService.get('ups', { infer: true });
    
    if (!upsConfig?.clientId || !upsConfig?.clientSecret) {
      throw new ConfigurationException(
        'UPS client credentials not configured',
        { missingFields: ['clientId', 'clientSecret'] }
      );
    }

    const credentials = Buffer.from(
      `${upsConfig.clientId}:${upsConfig.clientSecret}`
    ).toString('base64');

    const headers: UpsAuthHeaders = {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': `Basic ${credentials}`,
      'x-merchant-id': upsConfig.clientId,
    };

    const requestBody = new URLSearchParams({
      grant_type: 'client_credentials',
    }).toString();

    try {
      const response = await this.httpClient.post<UpsOAuthResponse>(
        upsConfig.oauthUrl,
        requestBody,
        headers
      );

      if (response.status !== 'approved') {
        throw new AuthenticationException(
          `UPS authentication failed: ${response.status}`,
          { response }
        );
      }

      const expiresIn = parseInt(response.expires_in, 10);
      if (isNaN(expiresIn)) {
        throw new AuthenticationException(
          'Invalid expires_in value in UPS response',
          { expires_in: response.expires_in }
        );
      }

      return new AuthToken(
        response.access_token,
        response.token_type,
        expiresIn
      );
    } catch (error) {
      if (error instanceof AuthenticationException) {
        throw error;
      }

      throw new AuthenticationException(
        'Failed to request UPS access token',
        { originalError: error.message }
      );
    }
  }

  clearTokenCache(): void {
    this.tokenCache.clear();
    this.logger.debug('Token cache cleared');
  }
}