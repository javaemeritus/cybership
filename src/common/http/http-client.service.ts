import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom, timeout, catchError } from 'rxjs';
import { AxiosError, AxiosResponse } from 'axios';
import { IHttpClient, IHttpResponse } from '@/carriers/interfaces/http-client.interface';
import {
  NetworkException,
  TimeoutException,
  CarrierServiceException,
  AuthenticationException,
  AuthorizationException,
  RateLimitException,
} from '@/common/exceptions/carrier.exception';

@Injectable()
export class HttpClientService implements IHttpClient {
  private readonly logger = new Logger(HttpClientService.name);
  private readonly defaultTimeout = 30000; // 30 seconds

  constructor(private readonly httpService: HttpService) {}

  async get<T>(url: string, headers?: Record<string, string>): Promise<T> {
    return this.makeRequest<T>('GET', url, undefined, headers);
  }

  async post<T>(url: string, data: any, headers?: Record<string, string>): Promise<T> {
    return this.makeRequest<T>('POST', url, data, headers);
  }

  async put<T>(url: string, data: any, headers?: Record<string, string>): Promise<T> {
    return this.makeRequest<T>('PUT', url, data, headers);
  }

  async delete<T>(url: string, headers?: Record<string, string>): Promise<T> {
    return this.makeRequest<T>('DELETE', url, undefined, headers);
  }

  private async makeRequest<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    url: string,
    data?: any,
    headers?: Record<string, string>
  ): Promise<T> {
    const requestConfig = {
      method,
      url,
      data,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...headers,
      },
    };

    this.logger.debug(`Making ${method} request to ${url}`);

    try {
      const response$$ = this.httpService.request<T>(requestConfig).pipe(
        timeout(this.defaultTimeout),
        catchError((error: AxiosError) => {
          throw this.handleAxiosError(error, url);
        })
      );

      const response: AxiosResponse<T> = await firstValueFrom(response$$);
      
      this.logger.debug(`Request successful: ${method} ${url} - Status: ${response.status}`);
      
      return response.data;
    } catch (error) {
      if (error instanceof Error && error.name === 'TimeoutError') {
        throw new TimeoutException(`Request timeout after ${this.defaultTimeout}ms`, { url, method });
      }
      
      if (error instanceof NetworkException ||
          error instanceof CarrierServiceException ||
          error instanceof AuthenticationException ||
          error instanceof AuthorizationException ||
          error instanceof RateLimitException) {
        throw error;
      }

      this.logger.error(`Unexpected error in ${method} request to ${url}:`, error);
      throw new NetworkException('Unexpected network error', { url, method, error: error.message });
    }
  }

  private handleAxiosError(error: AxiosError, url: string): Error {
    const { response, code, message } = error;

    if (code === 'ECONNABORTED') {
      return new TimeoutException(`Request timeout`, { url, code });
    }

    if (code === 'ECONNREFUSED' || code === 'ENOTFOUND' || code === 'EAI_AGAIN') {
      return new NetworkException(`Network connectivity error: ${message}`, { url, code });
    }

    if (!response) {
      return new NetworkException(`Network error: ${message}`, { url, code });
    }

    const { status, statusText, data } = response;

    switch (status) {
      case 401:
        return new AuthenticationException(
          `Authentication failed: ${statusText}`,
          { url, status, data }
        );
      
      case 403:
        return new AuthorizationException(
          `Authorization failed: ${statusText}`,
          { url, status, data }
        );
      
      case 429:
        return new RateLimitException(
          `Rate limit exceeded: ${statusText}`,
          { url, status, data, retryAfter: response.headers['retry-after'] }
        );
      
      case 400:
      case 422:
        return new CarrierServiceException(
          `Client error: ${statusText}`,
          { url, status, data }
        );
      
      case 500:
      case 502:
      case 503:
      case 504:
        return new CarrierServiceException(
          `Server error: ${statusText}`,
          { url, status, data }
        );
      
      default:
        return new CarrierServiceException(
          `HTTP error ${status}: ${statusText}`,
          { url, status, data }
        );
    }
  }
}