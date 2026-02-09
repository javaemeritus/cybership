import { Test, TestingModule } from '@nestjs/testing';
import { UpsCarrierService } from '@/carriers/ups/ups-carrier.service';
import { UpsAuthService } from '@/carriers/ups/services/ups-auth.service';
import { UpsRatingService } from '@/carriers/ups/services/ups-rating.service';
import { UpsLabelService } from '@/carriers/ups/services/ups-label.service';
import { UpsTrackingService } from '@/carriers/ups/services/ups-tracking.service';
import { ConfigService } from '@nestjs/config';
import { UpsRatingRequest } from '@/carriers/ups/types/ups-rating.types';
import {
  UPS_OAUTH_SUCCESS_REALISTIC,
  UPS_OAUTH_ERROR_INVALID_CLIENT,
  UPS_OAUTH_ERROR_INVALID_SECRET,
  UPS_RATING_SUCCESS_REALISTIC,
  UPS_RATING_SUCCESS_SINGLE_SERVICE,
  UPS_RATING_SUCCESS_WITH_WARNINGS,
  UPS_RATING_ERROR_INVALID_POSTAL,
  UPS_RATING_ERROR_INVALID_COUNTRY,
  UPS_RATING_ERROR_PACKAGE_TOO_LARGE,
} from '../fixtures/ups-realistic-responses.fixture';
import {
  DOMESTIC_GROUND_REQUEST,
  INTERNATIONAL_EXPRESS_REQUEST,
  MULTI_PACKAGE_REQUEST,
  INVALID_REQUEST_MISSING_SHIPPER,
  INVALID_REQUEST_OVERSIZED_PACKAGE,
} from '../fixtures/domain-model-requests.fixture';
import {
  AuthenticationException,
  ValidationException,
  CarrierServiceException,
  NetworkException,
  TimeoutException,
} from '@/common/exceptions/carrier.exception';

describe('UPS Comprehensive Integration Tests', () => {
  let upsCarrier: UpsCarrierService;
  let mockHttpClient: any;
  let configService: ConfigService;

  const mockConfig = {
    ups: {
      clientId: 'TEST_CLIENT_ID',
      clientSecret: 'TEST_CLIENT_SECRET',
      baseUrl: 'https://onlinetools.ups.com',
      oauthUrl: 'https://onlinetools.ups.com/security/v1/oauth/token',
      apiVersion: 'v1',
    },
  };

  beforeEach(async () => {
    mockHttpClient = {
      post: jest.fn(),
      get: jest.fn(),
      put: jest.fn(),
      delete: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UpsCarrierService,
        UpsAuthService,
        UpsRatingService,
        UpsLabelService,
        UpsTrackingService,
        {
          provide: 'IHttpClient',
          useValue: mockHttpClient,
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'ups') return mockConfig.ups;
              return mockConfig[key as keyof typeof mockConfig];
            }),
          },
        },
      ],
    }).compile();

    upsCarrier = module.get<UpsCarrierService>(UpsCarrierService);
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('CRITICAL REQUIREMENT: Request Payload Building from Domain Models', () => {
    beforeEach(() => {
      mockHttpClient.post
        .mockResolvedValueOnce(UPS_OAUTH_SUCCESS_REALISTIC)
        .mockResolvedValueOnce(UPS_RATING_SUCCESS_REALISTIC);
    });

    it('should correctly build UPS request payload from domestic ground domain model', async () => {
      await upsCarrier.getRates(DOMESTIC_GROUND_REQUEST);

      const ratingCall = mockHttpClient.post.mock.calls[1];
      const upsRequest = ratingCall[1] as UpsRatingRequest;

      expect(upsRequest.RateRequest).toBeDefined();
      expect(upsRequest.RateRequest.Request.RequestOption).toBe('Shop');
      
      expect(upsRequest.RateRequest.Shipment.Shipper.Name).toBe('ABC Corporation');
      expect(upsRequest.RateRequest.Shipment.Shipper.ShipperNumber).toBe('A123B6');
      expect(upsRequest.RateRequest.Shipment.Shipper.Address.AddressLine).toEqual(['1 Infinite Loop']);
      expect(upsRequest.RateRequest.Shipment.Shipper.Address.City).toBe('Cupertino');
      expect(upsRequest.RateRequest.Shipment.Shipper.Address.StateProvinceCode).toBe('CA');
      expect(upsRequest.RateRequest.Shipment.Shipper.Address.PostalCode).toBe('95014');
      expect(upsRequest.RateRequest.Shipment.Shipper.Address.CountryCode).toBe('US');

      expect(upsRequest.RateRequest.Shipment.ShipTo.Address.AddressLine).toEqual(['55 Glenlake Parkway NE']);
      expect(upsRequest.RateRequest.Shipment.ShipTo.Address.City).toBe('Atlanta');
      expect(upsRequest.RateRequest.Shipment.ShipTo.Address.StateProvinceCode).toBe('GA');
      expect(upsRequest.RateRequest.Shipment.ShipTo.Address.PostalCode).toBe('30328');

      expect(upsRequest.RateRequest.Shipment.Package).toHaveLength(1);
      expect(upsRequest.RateRequest.Shipment.Package[0].Dimensions.Length).toBe('10');
      expect(upsRequest.RateRequest.Shipment.Package[0].Dimensions.Width).toBe('7');
      expect(upsRequest.RateRequest.Shipment.Package[0].Dimensions.Height).toBe('5');
      expect(upsRequest.RateRequest.Shipment.Package[0].Dimensions.UnitOfMeasurement.Code).toBe('IN');
      expect(upsRequest.RateRequest.Shipment.Package[0].PackageWeight.Weight).toBe('10');
      expect(upsRequest.RateRequest.Shipment.Package[0].PackageWeight.UnitOfMeasurement.Code).toBe('LBS');

      expect(upsRequest.RateRequest.Shipment.ShipmentRatingOptions?.NegotiatedRatesIndicator).toBe('');
    });

    it('should correctly build UPS request payload from international express domain model', async () => {
      await upsCarrier.getRates(INTERNATIONAL_EXPRESS_REQUEST);

      const ratingCall = mockHttpClient.post.mock.calls[1];
      const upsRequest = ratingCall[1] as UpsRatingRequest;

      expect(upsRequest.RateRequest.Shipment.Shipper.Name).toBe('Global Exports Inc');
      expect(upsRequest.RateRequest.Shipment.Shipper.ShipperNumber).toBe('E567F2');
      expect(upsRequest.RateRequest.Shipment.Shipper.Address.AddressLine).toEqual(['123 Export Drive', 'Suite 200']);

      expect(upsRequest.RateRequest.Shipment.ShipTo.Address.CountryCode).toBe('CA');
      expect(upsRequest.RateRequest.Shipment.ShipTo.Address.PostalCode).toBe('M5V3M6');

      expect(upsRequest.RateRequest.Shipment.Package[0].Dimensions.Length).toBe('15');
      expect(upsRequest.RateRequest.Shipment.Package[0].PackageWeight.Weight).toBe('5');

      expect(upsRequest.RateRequest.Shipment.ShipmentRatingOptions?.NegotiatedRatesIndicator).toBeUndefined();
    });

    it('should correctly build UPS request payload from multi-package domain model', async () => {
      await upsCarrier.getRates(MULTI_PACKAGE_REQUEST);

      const ratingCall = mockHttpClient.post.mock.calls[1];
      const upsRequest = ratingCall[1] as UpsRatingRequest;

      expect(upsRequest.RateRequest.Shipment.Package).toHaveLength(3);
      
      expect(upsRequest.RateRequest.Shipment.Package[0].PackageWeight.Weight).toBe('25');
      expect(upsRequest.RateRequest.Shipment.Package[0].Dimensions.Length).toBe('20');
      
      expect(upsRequest.RateRequest.Shipment.Package[1].PackageWeight.Weight).toBe('2');
      expect(upsRequest.RateRequest.Shipment.Package[1].Dimensions.Length).toBe('8');
      
      expect(upsRequest.RateRequest.Shipment.Package[2].PackageWeight.Weight).toBe('8');
      expect(upsRequest.RateRequest.Shipment.Package[2].Dimensions.Length).toBe('12');
    });

    it('should include correct headers in UPS API calls', async () => {
      await upsCarrier.getRates(DOMESTIC_GROUND_REQUEST);

      const authCall = mockHttpClient.post.mock.calls[0];
      expect(authCall[2]).toEqual({
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': expect.stringMatching(/^Basic [A-Za-z0-9+/]+=*$/),
        'x-merchant-id': 'TEST_CLIENT_ID',
      });

      const ratingCall = mockHttpClient.post.mock.calls[1];
      expect(ratingCall[2]).toEqual({
        'Authorization': 'Bearer eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiIsImtpZCI6IlJTMjU2In0.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiYWRtaW4iOnRydWV9.EkN-DOsnsuRjRO6BxXemmJDm3HbxrbRzXglbN2S4sOkopdU4IsDxTI8jO19W_A4K8ZPJijNLis4EZsHeY559a4DFOd50_OqgHs6tjt5JGU5FBOLGhq_Kw_3s3Z8',
        'Content-Type': 'application/json',
        'transId': expect.stringMatching(/^txn_\d+_[a-z0-9]+$/),
        'transactionSrc': 'testing',
      });
    });
  });

  describe('CRITICAL REQUIREMENT: Response Parsing and Normalization', () => {
    beforeEach(() => {
      mockHttpClient.post.mockResolvedValueOnce(UPS_OAUTH_SUCCESS_REALISTIC);
    });

    it('should parse and normalize UPS multi-service response into internal types', async () => {
      mockHttpClient.post.mockResolvedValueOnce(UPS_RATING_SUCCESS_REALISTIC);

      const response = await upsCarrier.getRates(DOMESTIC_GROUND_REQUEST);

      expect(response.rates).toHaveLength(3);
      expect(response.carrier).toBe('UPS');

      const groundRate = response.rates.find(r => r.serviceCode === '03');
      expect(groundRate).toEqual({
        serviceCode: '03',
        serviceName: 'UPS Ground',
        totalCharges: '13.77',
        currency: 'USD',
        transitTime: '1 business day',
        billableWeight: {
          weight: '10.0',
          unitOfMeasurement: 'LBS',
        },
      });

      const twoDayRate = response.rates.find(r => r.serviceCode === '02');
      expect(twoDayRate).toEqual({
        serviceCode: '02',
        serviceName: 'UPS 2nd Day Air',
        totalCharges: '24.52',
        currency: 'USD',
        transitTime: '2 business days',
        guaranteedDelivery: '10:30 AM',
        billableWeight: {
          weight: '10.0',
          unitOfMeasurement: 'LBS',
        },
      });

      const nextDayRate = response.rates.find(r => r.serviceCode === '01');
      expect(nextDayRate).toEqual({
        serviceCode: '01',
        serviceName: 'UPS Next Day Air',
        totalCharges: '63.77',
        currency: 'USD',
        transitTime: '1 business day',
        guaranteedDelivery: '12:00 Noon',
        billableWeight: {
          weight: '10.0',
          unitOfMeasurement: 'LBS',
        },
      });
    });

    it('should parse single service response correctly', async () => {
      mockHttpClient.post.mockResolvedValueOnce(UPS_RATING_SUCCESS_SINGLE_SERVICE);

      const response = await upsCarrier.getRates(DOMESTIC_GROUND_REQUEST);

      expect(response.rates).toHaveLength(1);
      expect(response.rates[0]).toEqual({
        serviceCode: '03',
        serviceName: 'UPS Ground',
        totalCharges: '13.77',
        currency: 'USD',
        transitTime: '1 business day',
        billableWeight: {
          weight: '10.0',
          unitOfMeasurement: 'LBS',
        },
      });
    });

    it('should handle and include warnings from UPS response', async () => {
      mockHttpClient.post.mockResolvedValueOnce(UPS_RATING_SUCCESS_WITH_WARNINGS);

      const response = await upsCarrier.getRates(DOMESTIC_GROUND_REQUEST);

      expect(response.warnings).toEqual([
        'Your invoice may vary from the displayed reference rates',
        'Ship To Address Classification is changed from Commercial to Residential',
      ]);
      
      expect(response.metadata).toEqual({
        transactionReference: { CustomerContext: 'Rating with Warnings' },
        responseStatus: { Code: '1', Description: 'Success' },
      });
    });

    it('should normalize negotiated rates when available', async () => {
      mockHttpClient.post.mockResolvedValueOnce(UPS_RATING_SUCCESS_REALISTIC);

      const response = await upsCarrier.getRates(DOMESTIC_GROUND_REQUEST);

      const twoDayRate = response.rates.find(r => r.serviceCode === '02');
      expect(twoDayRate?.totalCharges).toBe('24.52');
    });
  });

  describe('CRITICAL REQUIREMENT: Auth Token Lifecycle Management', () => {
    it('should acquire token on first authentication', async () => {
      mockHttpClient.post.mockResolvedValueOnce(UPS_OAUTH_SUCCESS_REALISTIC);

      const token = await upsCarrier.authenticate();

      expect(token.accessToken).toBe('eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiIsImtpZCI6IlJTMjU2In0.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiYWRtaW4iOnRydWV9.EkN-DOsnsuRjRO6BxXemmJDm3HbxrbRzXglbN2S4sOkopdU4IsDxTI8jO19W_A4K8ZPJijNLis4EZsHeY559a4DFOd50_OqgHs6tjt5JGU5FBOLGhq_Kw_3s3Z8');
      expect(token.tokenType).toBe('Bearer');
      expect(token.expiresIn).toBe(14400);
      expect(mockHttpClient.post).toHaveBeenCalledTimes(1);

      expect(mockHttpClient.post).toHaveBeenCalledWith(
        'https://onlinetools.ups.com/security/v1/oauth/token',
        'grant_type=client_credentials',
        expect.objectContaining({
          'Authorization': 'Basic VEVTVF9DTElFTlRfSUQ6VEVTVF9DTElFTlRfU0VDUkVU',
        })
      );
    });

    it('should reuse valid cached tokens', async () => {
      mockHttpClient.post.mockResolvedValueOnce(UPS_OAUTH_SUCCESS_REALISTIC);

      const token1 = await upsCarrier.authenticate();
      const token2 = await upsCarrier.authenticate();
      const token3 = await upsCarrier.authenticate();

      expect(token1).toBe(token2);
      expect(token2).toBe(token3);
      expect(mockHttpClient.post).toHaveBeenCalledTimes(1);
    });

    it('should refresh token when expired', async () => {
      const expiredToken = {
        ...UPS_OAUTH_SUCCESS_REALISTIC,
        expires_in: '0',
        issued_at: (Date.now() - 15000).toString(),
        access_token: 'expired_token_' + Math.random().toString(36).substr(2, 9),
      };

      const freshToken = {
        ...UPS_OAUTH_SUCCESS_REALISTIC,
        access_token: 'fresh_token_' + Math.random().toString(36).substr(2, 9),
      };

      mockHttpClient.post
        .mockResolvedValueOnce(expiredToken)
        .mockResolvedValueOnce(freshToken);

      const token1 = await upsCarrier.authenticate();
      
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const token2 = await upsCarrier.authenticate();

      expect(token1.accessToken).not.toBe(token2.accessToken);
      expect(mockHttpClient.post).toHaveBeenCalledTimes(2);
    });

    it('should handle token validation correctly', () => {
      const validToken = {
        accessToken: 'valid_token',
        tokenType: 'Bearer',
        expiresIn: 3600,
        issuedAt: new Date(),
        isExpired: () => false,
        getExpirationDate: () => new Date(Date.now() + 3600000),
        getRemainingTimeInSeconds: () => 3600,
      };

      const expiredToken = {
        accessToken: 'expired_token',
        tokenType: 'Bearer',
        expiresIn: 3600,
        issuedAt: new Date(Date.now() - 7200000),
        isExpired: () => true,
        getExpirationDate: () => new Date(Date.now() - 3600000),
        getRemainingTimeInSeconds: () => 0,
      };

      expect(upsCarrier.isTokenValid(validToken)).toBe(true);
      expect(upsCarrier.isTokenValid(expiredToken)).toBe(false);
    });

    it('should handle token refresh flow', async () => {
      mockHttpClient.post.mockResolvedValueOnce(UPS_OAUTH_SUCCESS_REALISTIC);

      const expiredToken = {
        accessToken: 'expired_token',
        tokenType: 'Bearer',
        expiresIn: 3600,
        issuedAt: new Date(Date.now() - 7200000),
        isExpired: () => true,
        getExpirationDate: () => new Date(Date.now() - 3600000),
        getRemainingTimeInSeconds: () => 0,
      };

      const newToken = await upsCarrier.refreshToken(expiredToken);

      expect(newToken.accessToken).toBe(UPS_OAUTH_SUCCESS_REALISTIC.access_token);
      expect(mockHttpClient.post).toHaveBeenCalledTimes(1);
    });
  });

  describe('CRITICAL REQUIREMENT: Error Response Handling (4xx, 5xx, malformed, timeouts)', () => {
    it('should handle 401 authentication errors with structured response', async () => {
      mockHttpClient.post.mockRejectedValueOnce(
        new AuthenticationException('Authentication failed: Unauthorized', UPS_OAUTH_ERROR_INVALID_CLIENT)
      );

      try {
        await upsCarrier.authenticate();
        fail('Should have thrown AuthenticationException');
      } catch (error) {
        expect(error).toBeInstanceOf(AuthenticationException);
        expect(error.code).toBe('AUTHENTICATION_FAILED');
        expect(error.statusCode).toBe(401);
        expect(error.message).toBe('Authentication failed: Unauthorized');
        expect(error.details).toEqual(UPS_OAUTH_ERROR_INVALID_CLIENT);
      }
    });

    it('should handle invalid client secret error', async () => {
      mockHttpClient.post.mockRejectedValueOnce(
        new AuthenticationException('Client Secret is Invalid', UPS_OAUTH_ERROR_INVALID_SECRET)
      );

      try {
        await upsCarrier.authenticate();
        fail('Should have thrown AuthenticationException');
      } catch (error) {
        expect(error.details.response.errors[0].code).toBe('10402');
        expect(error.details.response.errors[0].message).toBe('Client Secret is Invalid');
      }
    });

    it('should handle UPS API 400 errors (invalid postal code)', async () => {
      mockHttpClient.post
        .mockResolvedValueOnce(UPS_OAUTH_SUCCESS_REALISTIC)
        .mockRejectedValueOnce(
          new CarrierServiceException('Invalid postal code', UPS_RATING_ERROR_INVALID_POSTAL)
        );

      try {
        await upsCarrier.getRates(DOMESTIC_GROUND_REQUEST);
        fail('Should have thrown CarrierServiceException');
      } catch (error) {
        expect(error).toBeInstanceOf(CarrierServiceException);
        expect(error.code).toBe('CARRIER_SERVICE_ERROR');
        expect(error.statusCode).toBe(502);
        expect(error.details.response.errors[0].code).toBe('110208');
      }
    });

    it('should handle UPS API 422 errors (invalid country)', async () => {
      mockHttpClient.post
        .mockResolvedValueOnce(UPS_OAUTH_SUCCESS_REALISTIC)
        .mockRejectedValueOnce(
          new CarrierServiceException('Invalid country code', UPS_RATING_ERROR_INVALID_COUNTRY)
        );

      try {
        await upsCarrier.getRates(INTERNATIONAL_EXPRESS_REQUEST);
        fail('Should have thrown CarrierServiceException');
      } catch (error) {
        expect(error.details.response.errors[0].code).toBe('110309');
        expect(error.details.response.errors[0].message).toBe('The country code specified is invalid.');
      }
    });

    it('should handle UPS business rule violations (oversized package)', async () => {
      mockHttpClient.post
        .mockResolvedValueOnce(UPS_OAUTH_SUCCESS_REALISTIC)
        .mockRejectedValueOnce(
          new CarrierServiceException('Package too large', UPS_RATING_ERROR_PACKAGE_TOO_LARGE)
        );

      try {
        await upsCarrier.getRates(DOMESTIC_GROUND_REQUEST);
        fail('Should have thrown CarrierServiceException');
      } catch (error) {
        expect(error.details.response.errors[0].code).toBe('110009');
        expect(error.details.response.errors[0].message).toBe('The package is too large for this service.');
      }
    });

    it('should handle network timeouts with structured error', async () => {
      mockHttpClient.post
        .mockResolvedValueOnce(UPS_OAUTH_SUCCESS_REALISTIC)
        .mockRejectedValueOnce(new TimeoutException('Request timeout after 30000ms', { url: '/api/rating', method: 'POST' }));

      try {
        await upsCarrier.getRates(DOMESTIC_GROUND_REQUEST);
        fail('Should have thrown TimeoutException');
      } catch (error) {
        expect(error).toBeInstanceOf(TimeoutException);
        expect(error.code).toBe('REQUEST_TIMEOUT');
        expect(error.statusCode).toBe(504);
        expect(error.details.url).toBe('/api/rating');
        expect(error.details.method).toBe('POST');
      }
    });

    it('should handle network connectivity issues', async () => {
      mockHttpClient.post
        .mockResolvedValueOnce(UPS_OAUTH_SUCCESS_REALISTIC)
        .mockRejectedValueOnce(new NetworkException('ECONNREFUSED: Connection refused', { code: 'ECONNREFUSED' }));

      try {
        await upsCarrier.getRates(DOMESTIC_GROUND_REQUEST);
        fail('Should have thrown NetworkException');
      } catch (error) {
        expect(error).toBeInstanceOf(NetworkException);
        expect(error.code).toBe('NETWORK_ERROR');
        expect(error.statusCode).toBe(503);
        expect(error.details.code).toBe('ECONNREFUSED');
      }
    });

    it('should handle malformed JSON responses', async () => {
      mockHttpClient.post
        .mockResolvedValueOnce(UPS_OAUTH_SUCCESS_REALISTIC)
        .mockResolvedValueOnce({ malformed: 'response', missing: 'required fields' });

      try {
        await upsCarrier.getRates(DOMESTIC_GROUND_REQUEST);
        fail('Should have thrown error for malformed response');
      } catch (error) {
        expect(error.message).toContain('Cannot read properties');
      }
    });

    it('should handle 5xx server errors', async () => {
      mockHttpClient.post
        .mockResolvedValueOnce(UPS_OAUTH_SUCCESS_REALISTIC)
        .mockRejectedValueOnce(
          new CarrierServiceException('Internal Server Error', { status: 500, statusText: 'Internal Server Error' })
        );

      try {
        await upsCarrier.getRates(DOMESTIC_GROUND_REQUEST);
        fail('Should have thrown CarrierServiceException');
      } catch (error) {
        expect(error).toBeInstanceOf(CarrierServiceException);
        expect(error.code).toBe('CARRIER_SERVICE_ERROR');
        expect(error.statusCode).toBe(502);
      }
    });
  });

  describe('CRITICAL REQUIREMENT: Input Validation Before API Calls', () => {
    it('should validate domain models before making API calls', async () => {
      try {
        await upsCarrier.getRates(INVALID_REQUEST_MISSING_SHIPPER as any);
        fail('Should have thrown ValidationException');
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationException);
        expect(error.code).toBe('VALIDATION_FAILED');
        expect(error.statusCode).toBe(400);
      }

      expect(mockHttpClient.post).not.toHaveBeenCalled();
    });

    it('should validate package dimensions before API calls', async () => {
      try {
        await upsCarrier.getRates(INVALID_REQUEST_OVERSIZED_PACKAGE);
        fail('Should have thrown ValidationException');
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationException);
        expect(error.message).toContain('total dimensions exceed maximum');
      }

      expect(mockHttpClient.post).not.toHaveBeenCalled();
    });

    it('should validate maximum package count', async () => {
      const tooManyPackages = {
        ...DOMESTIC_GROUND_REQUEST,
        packages: Array(201).fill(DOMESTIC_GROUND_REQUEST.packages[0]),
      };

      try {
        await upsCarrier.getRates(tooManyPackages);
        fail('Should have thrown ValidationException');
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationException);
        expect(error.message).toContain('Too many packages');
        expect(error.details.maxAllowed).toBe(200);
      }

      expect(mockHttpClient.post).not.toHaveBeenCalled();
    });

    it('should validate package weight limits', async () => {
      const overweightPackage = {
        ...DOMESTIC_GROUND_REQUEST,
        packages: [
          {
            ...DOMESTIC_GROUND_REQUEST.packages[0],
            packageWeight: {
              weight: 200.0,
              unitOfMeasurement: 'LBS' as 'LBS',
            },
          },
        ],
      };

      try {
        await upsCarrier.getRates(overweightPackage);
        fail('Should have thrown ValidationException');
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationException);
        expect(error.message).toContain('exceeds maximum weight');
        expect(error.details.maxWeight).toBe(150);
      }

      expect(mockHttpClient.post).not.toHaveBeenCalled();
    });
  });

  describe('CRITICAL REQUIREMENT: End-to-End Processing Logic', () => {
    it('should complete full rate shopping workflow with realistic UPS payloads', async () => {
      mockHttpClient.post
        .mockResolvedValueOnce(UPS_OAUTH_SUCCESS_REALISTIC)
        .mockResolvedValueOnce(UPS_RATING_SUCCESS_REALISTIC);

      const startTime = Date.now();
      const response = await upsCarrier.getRates(MULTI_PACKAGE_REQUEST);
      const endTime = Date.now();

      expect(response).toBeDefined();
      expect(response.rates).toHaveLength(3);
      expect(response.carrier).toBe('UPS');
      expect(endTime - startTime).toBeLessThan(5000);

      expect(mockHttpClient.post).toHaveBeenCalledTimes(2);

      const authCall = mockHttpClient.post.mock.calls[0];
      expect(authCall[0]).toBe('https://onlinetools.ups.com/security/v1/oauth/token');

      const ratingCall = mockHttpClient.post.mock.calls[1];
      expect(ratingCall[0]).toBe('https://onlinetools.ups.com/api/rating/v1/Rate');

      const upsRequest = ratingCall[1] as UpsRatingRequest;
      expect(upsRequest.RateRequest.Shipment.Package).toHaveLength(3);
      expect(upsRequest.RateRequest.Shipment.Service?.Code).toBe('02');
    });

    it('should handle partial failure scenarios gracefully', async () => {
      mockHttpClient.post
        .mockResolvedValueOnce(UPS_OAUTH_SUCCESS_REALISTIC)
        .mockRejectedValueOnce(new NetworkException('Temporary network issue'));

      try {
        await upsCarrier.getRates(DOMESTIC_GROUND_REQUEST);
        fail('Should have thrown NetworkException');
      } catch (error) {
        expect(error).toBeInstanceOf(NetworkException);
        expect(error.code).toBe('NETWORK_ERROR');
        
        expect(mockHttpClient.post).toHaveBeenCalledTimes(2);
      }
    });

    it('should handle authentication failure followed by retry', async () => {
      mockHttpClient.post
        .mockRejectedValueOnce(new AuthenticationException('Token expired'))
        .mockResolvedValueOnce(UPS_OAUTH_SUCCESS_REALISTIC)
        .mockResolvedValueOnce(UPS_RATING_SUCCESS_REALISTIC);

      const firstAttemptFailed = await upsCarrier.authenticate().catch(() => null);
      expect(firstAttemptFailed).toBeNull();

      const secondAttemptSuccess = await upsCarrier.authenticate();
      expect(secondAttemptSuccess).toBeDefined();
      expect(secondAttemptSuccess.accessToken).toBe(UPS_OAUTH_SUCCESS_REALISTIC.access_token);
    });
  });

  describe('CRITICAL REQUIREMENT: Domain Model Validation and Type Safety', () => {
    beforeEach(() => {
      mockHttpClient.post
        .mockResolvedValueOnce(UPS_OAUTH_SUCCESS_REALISTIC)
        .mockResolvedValueOnce(UPS_RATING_SUCCESS_REALISTIC);
    });

    it('should handle various address formats correctly', async () => {
      const complexAddressRequest = {
        ...DOMESTIC_GROUND_REQUEST,
        shipTo: {
          addressLine1: '123 Main Street',
          addressLine2: 'Apartment 4B',
          addressLine3: 'Building C',
          city: 'New York',
          stateProvinceCode: 'NY',
          postalCode: '10001-1234',
          countryCode: 'US',
        },
      };

      const response = await upsCarrier.getRates(complexAddressRequest);

      const ratingCall = mockHttpClient.post.mock.calls[1];
      const upsRequest = ratingCall[1] as UpsRatingRequest;

      expect(upsRequest.RateRequest.Shipment.ShipTo.Address.AddressLine).toEqual([
        '123 Main Street',
        'Apartment 4B',
        'Building C'
      ]);
      expect(upsRequest.RateRequest.Shipment.ShipTo.Address.PostalCode).toBe('10001-1234');
    });

    it('should handle metric units correctly', async () => {
      const metricRequest = {
        ...DOMESTIC_GROUND_REQUEST,
        packages: [
          {
            dimensions: {
              length: 25.4,
              width: 17.8,
              height: 12.7,
              unitOfMeasurement: 'CM' as 'CM',
            },
            packageWeight: {
              weight: 4.54,
              unitOfMeasurement: 'KGS' as 'KGS',
            },
          },
        ],
      };

      const response = await upsCarrier.getRates(metricRequest);

      const ratingCall = mockHttpClient.post.mock.calls[1];
      const upsRequest = ratingCall[1] as UpsRatingRequest;

      expect(upsRequest.RateRequest.Shipment.Package[0].Dimensions.UnitOfMeasurement.Code).toBe('CM');
      expect(upsRequest.RateRequest.Shipment.Package[0].PackageWeight.UnitOfMeasurement.Code).toBe('KGS');
      expect(upsRequest.RateRequest.Shipment.Package[0].Dimensions.Length).toBe('25.4');
      expect(upsRequest.RateRequest.Shipment.Package[0].PackageWeight.Weight).toBe('4.54');
    });

    it('should handle missing optional fields gracefully', async () => {
      const minimalRequest = {
        shipper: {
          name: 'Minimal Shipper',
          address: {
            addressLine1: '123 Test St',
            city: 'Test City',
            stateProvinceCode: 'TX',
            postalCode: '12345',
            countryCode: 'US',
          },
        },
        shipFrom: {
          addressLine1: '123 Test St',
          city: 'Test City',
          stateProvinceCode: 'TX',
          postalCode: '12345',
          countryCode: 'US',
        },
        shipTo: {
          addressLine1: '456 Dest Ave',
          city: 'Dest City',
          stateProvinceCode: 'NY',
          postalCode: '54321',
          countryCode: 'US',
        },
        packages: [
          {
            dimensions: {
              length: 10.0,
              width: 8.0,
              height: 6.0,
              unitOfMeasurement: 'IN' as 'IN',
            },
            packageWeight: {
              weight: 5.0,
              unitOfMeasurement: 'LBS' as 'LBS',
            },
          },
        ],
      };

      const response = await upsCarrier.getRates(minimalRequest as any);

      const ratingCall = mockHttpClient.post.mock.calls[1];
      const upsRequest = ratingCall[1] as UpsRatingRequest;

      expect(upsRequest.RateRequest.Shipment.Shipper.ShipperNumber).toBeUndefined();
      expect(upsRequest.RateRequest.Shipment.ShipmentRatingOptions).toBeUndefined();
      expect(upsRequest.RateRequest.Shipment.Service).toBeUndefined();
    });
  });

  describe('CRITICAL REQUIREMENT: Realistic UPS API Simulation', () => {
    it('should simulate complete UPS OAuth + Rating flow with documented payloads', async () => {
      const oauthRequest = 'grant_type=client_credentials';
      
      const expectedRatingRequest: Partial<UpsRatingRequest> = {
        RateRequest: {
          Request: {
            RequestOption: 'Shop',
            TransactionReference: expect.objectContaining({
              CustomerContext: expect.any(String),
            }),
          },
          Shipment: {
            Shipper: {
              Name: 'ABC Corporation',
              ShipperNumber: 'A123B6',
              Address: {
                AddressLine: ['1 Infinite Loop'],
                City: 'Cupertino',
                StateProvinceCode: 'CA',
                PostalCode: '95014',
                CountryCode: 'US',
              },
            },
            ShipTo: {
              Name: 'Recipient',
              Address: {
                AddressLine: ['55 Glenlake Parkway NE'],
                City: 'Atlanta',
                StateProvinceCode: 'GA',
                PostalCode: '30328',
                CountryCode: 'US',
              },
            },
            ShipFrom: {
              Name: 'Origin',
              Address: {
                AddressLine: ['1 Infinite Loop'],
                City: 'Cupertino',
                StateProvinceCode: 'CA',
                PostalCode: '95014',
                CountryCode: 'US',
              },
            },
            Package: [
              {
                PackagingType: {
                  Code: '02',
                  Description: 'Package',
                },
                Dimensions: {
                  UnitOfMeasurement: {
                    Code: 'IN',
                    Description: 'Inches',
                  },
                  Length: '10',
                  Width: '7',
                  Height: '5',
                },
                PackageWeight: {
                  UnitOfMeasurement: {
                    Code: 'LBS',
                    Description: 'Pounds',
                  },
                  Weight: '10',
                },
              },
            ],
            ShipmentRatingOptions: {
              NegotiatedRatesIndicator: '',
            },
          },
        },
      };

      mockHttpClient.post
        .mockResolvedValueOnce(UPS_OAUTH_SUCCESS_REALISTIC)
        .mockResolvedValueOnce(UPS_RATING_SUCCESS_REALISTIC);

      const response = await upsCarrier.getRates(DOMESTIC_GROUND_REQUEST);

      expect(mockHttpClient.post.mock.calls[0][1]).toBe(oauthRequest);
      expect(mockHttpClient.post.mock.calls[1][1]).toMatchObject(expectedRatingRequest);

      expect(response.rates).toHaveLength(3);
      expect(response.warnings).toContain('Your invoice may vary from the displayed reference rates');
      expect(response.metadata?.transactionReference?.CustomerContext).toBe('Rating and Service');
    });
  });
});