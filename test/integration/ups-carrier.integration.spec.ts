import { Test, TestingModule } from '@nestjs/testing';
import { UpsCarrierService } from '@/carriers/ups/ups-carrier.service';
import { UpsAuthService } from '@/carriers/ups/services/ups-auth.service';
import { UpsRatingService } from '@/carriers/ups/services/ups-rating.service';
import { UpsLabelService } from '@/carriers/ups/services/ups-label.service';
import { UpsTrackingService } from '@/carriers/ups/services/ups-tracking.service';
import { ConfigService } from '@nestjs/config';
import {
  UPS_AUTH_SUCCESS_RESPONSE,
  UPS_AUTH_FAILURE_RESPONSE,
} from '../fixtures/ups-auth-response.fixture';
import {
  UPS_RATING_SUCCESS_RESPONSE,
  UPS_RATING_ERROR_RESPONSE,
} from '../fixtures/ups-rating-response.fixture';
import {
  VALID_RATE_REQUEST,
  INVALID_RATE_REQUEST_MISSING_ADDRESS,
  INVALID_RATE_REQUEST_OVERSIZED_PACKAGE,
} from '../fixtures/rate-request.fixture';
import {
  AuthenticationException,
  ValidationException,
  CarrierServiceException,
  NetworkException,
  TimeoutException,
} from '@/common/exceptions/carrier.exception';

describe('UPS Carrier Integration', () => {
  let upsCarrier: UpsCarrierService;
  let mockHttpClient: any;
  let configService: ConfigService;

  const mockConfig = {
    ups: {
      clientId: 'test_client_id',
      clientSecret: 'test_client_secret',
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

  describe('Authentication Flow', () => {
    it('should successfully authenticate with valid credentials', async () => {
      mockHttpClient.post.mockResolvedValueOnce(UPS_AUTH_SUCCESS_RESPONSE);

      const token = await upsCarrier.authenticate();

      expect(token).toBeDefined();
      expect(token.accessToken).toBe('test_access_token_1234567890abcdef');
      expect(token.tokenType).toBe('Bearer');
      expect(token.expiresIn).toBe(14400);
      expect(mockHttpClient.post).toHaveBeenCalledWith(
        mockConfig.ups.oauthUrl,
        'grant_type=client_credentials',
        expect.objectContaining({
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': expect.stringContaining('Basic '),
          'x-merchant-id': mockConfig.ups.clientId,
        })
      );
    });

    it('should handle authentication failure', async () => {
      mockHttpClient.post.mockRejectedValueOnce(
        new AuthenticationException('Authentication failed', UPS_AUTH_FAILURE_RESPONSE)
      );

      await expect(upsCarrier.authenticate()).rejects.toThrow(AuthenticationException);
    });

    it('should cache and reuse valid tokens', async () => {
      mockHttpClient.post.mockResolvedValueOnce(UPS_AUTH_SUCCESS_RESPONSE);

      const token1 = await upsCarrier.authenticate();
      const token2 = await upsCarrier.authenticate();

      expect(token1).toBe(token2);
      expect(mockHttpClient.post).toHaveBeenCalledTimes(1);
    });

    it('should refresh expired tokens', async () => {
      const expiredTokenResponse = {
        ...UPS_AUTH_SUCCESS_RESPONSE,
        expires_in: '0',
      };

      mockHttpClient.post
        .mockResolvedValueOnce(expiredTokenResponse)
        .mockResolvedValueOnce(UPS_AUTH_SUCCESS_RESPONSE);

      const token1 = await upsCarrier.authenticate();
      
      await new Promise(resolve => setTimeout(resolve, 10));
      
      const token2 = await upsCarrier.authenticate();

      expect(token1).not.toBe(token2);
      expect(mockHttpClient.post).toHaveBeenCalledTimes(2);
    });
  });

  describe('Rate Request Processing', () => {
    beforeEach(() => {
      mockHttpClient.post
        .mockResolvedValueOnce(UPS_AUTH_SUCCESS_RESPONSE)
        .mockResolvedValueOnce(UPS_RATING_SUCCESS_RESPONSE);
    });

    it('should successfully get rates for valid request', async () => {
      const response = await upsCarrier.getRates(VALID_RATE_REQUEST);

      expect(response).toBeDefined();
      expect(response.rates).toHaveLength(2);
      expect(response.carrier).toBe('UPS');
      
      const groundRate = response.rates.find(r => r.serviceCode === '03');
      expect(groundRate).toBeDefined();
      expect(groundRate!.serviceName).toBe('UPS Ground');
      expect(groundRate!.totalCharges).toBe('15.42');
      expect(groundRate!.currency).toBe('USD');
      expect(groundRate!.transitTime).toBe('3 business days');

      const airRate = response.rates.find(r => r.serviceCode === '02');
      expect(airRate).toBeDefined();
      expect(airRate!.serviceName).toBe('UPS 2nd Day Air');
      expect(airRate!.totalCharges).toBe('42.15');
      expect(airRate!.guaranteedDelivery).toBe('10:30 AM');
    });

    it('should include authentication token in rating request', async () => {
      await upsCarrier.getRates(VALID_RATE_REQUEST);

      const ratingCall = mockHttpClient.post.mock.calls[1];
      expect(ratingCall[2]).toMatchObject({
        'Authorization': 'Bearer test_access_token_1234567890abcdef',
        'Content-Type': 'application/json',
        'transId': expect.any(String),
        'transactionSrc': 'testing',
      });
    });

    it('should build correct UPS request payload', async () => {
      await upsCarrier.getRates(VALID_RATE_REQUEST);

      const ratingCall = mockHttpClient.post.mock.calls[1];
      const upsRequest = ratingCall[1];

      expect(upsRequest.RateRequest).toBeDefined();
      expect(upsRequest.RateRequest.Request.RequestOption).toBe('Shop');
      expect(upsRequest.RateRequest.Shipment.Shipper.Name).toBe('Test Shipper Inc.');
      expect(upsRequest.RateRequest.Shipment.Package).toHaveLength(1);
      expect(upsRequest.RateRequest.Shipment.ShipmentRatingOptions.NegotiatedRatesIndicator).toBe('');
    });
  });

  describe('Request Validation', () => {
    beforeEach(() => {
      mockHttpClient.post.mockResolvedValue(UPS_AUTH_SUCCESS_RESPONSE);
    });

    it('should reject request with missing required address fields', async () => {
      await expect(upsCarrier.getRates(INVALID_RATE_REQUEST_MISSING_ADDRESS as any))
        .rejects.toThrow(ValidationException);
    });

    it('should reject request with no packages', async () => {
      const invalidRequest = { ...VALID_RATE_REQUEST, packages: [] };
      
      await expect(upsCarrier.getRates(invalidRequest))
        .rejects.toThrow(ValidationException);
    });

    it('should reject request with oversized packages', async () => {
      await expect(upsCarrier.getRates(INVALID_RATE_REQUEST_OVERSIZED_PACKAGE as any))
        .rejects.toThrow(ValidationException);
    });

    it('should reject request with overweight packages', async () => {
      const overweightRequest = {
        ...VALID_RATE_REQUEST,
        packages: [
          {
            ...VALID_RATE_REQUEST.packages[0],
            packageWeight: {
              weight: 200.0,
              unitOfMeasurement: 'LBS' as 'LBS',
            },
          },
        ],
      };

      await expect(upsCarrier.getRates(overweightRequest))
        .rejects.toThrow(ValidationException);
    });

    it('should reject request with too many packages', async () => {
      const tooManyPackages = Array(201).fill(VALID_RATE_REQUEST.packages[0]);
      const invalidRequest = { ...VALID_RATE_REQUEST, packages: tooManyPackages };

      await expect(upsCarrier.getRates(invalidRequest))
        .rejects.toThrow(ValidationException);
    });
  });

  describe('Error Handling', () => {
    it('should handle UPS service errors', async () => {
      mockHttpClient.post
        .mockResolvedValueOnce(UPS_AUTH_SUCCESS_RESPONSE)
        .mockResolvedValueOnce(UPS_RATING_ERROR_RESPONSE);

      await expect(upsCarrier.getRates(VALID_RATE_REQUEST))
        .rejects.toThrow(CarrierServiceException);
    });

    it('should handle network timeouts', async () => {
      mockHttpClient.post
        .mockResolvedValueOnce(UPS_AUTH_SUCCESS_RESPONSE)
        .mockRejectedValueOnce(new TimeoutException('Request timeout'));

      await expect(upsCarrier.getRates(VALID_RATE_REQUEST))
        .rejects.toThrow(TimeoutException);
    });

    it('should handle network connectivity issues', async () => {
      mockHttpClient.post
        .mockResolvedValueOnce(UPS_AUTH_SUCCESS_RESPONSE)
        .mockRejectedValueOnce(new NetworkException('Connection refused'));

      await expect(upsCarrier.getRates(VALID_RATE_REQUEST))
        .rejects.toThrow(NetworkException);
    });

    it('should handle malformed responses', async () => {
      mockHttpClient.post
        .mockResolvedValueOnce(UPS_AUTH_SUCCESS_RESPONSE)
        .mockResolvedValueOnce({ invalid: 'response' });

      await expect(upsCarrier.getRates(VALID_RATE_REQUEST))
        .rejects.toThrow();
    });

    it('should handle 401 authentication errors during rating', async () => {
      mockHttpClient.post
        .mockResolvedValueOnce(UPS_AUTH_SUCCESS_RESPONSE)
        .mockRejectedValueOnce(new AuthenticationException('Token expired'));

      await expect(upsCarrier.getRates(VALID_RATE_REQUEST))
        .rejects.toThrow(AuthenticationException);
    });

    it('should handle rate limiting (429 errors)', async () => {
      const rateLimitError = new Error('Too Many Requests');
      (rateLimitError as any).code = 'RATE_LIMIT_EXCEEDED';
      (rateLimitError as any).statusCode = 429;

      mockHttpClient.post
        .mockResolvedValueOnce(UPS_AUTH_SUCCESS_RESPONSE)
        .mockRejectedValueOnce(rateLimitError);

      await expect(upsCarrier.getRates(VALID_RATE_REQUEST))
        .rejects.toThrow();
    });
  });

  describe('New Operations', () => {
    it('should support getting supported services', () => {
      const services = upsCarrier.getSupportedServices();
      expect(services).toContain('GROUND');
      expect(services).toContain('NEXT_DAY_AIR');
      expect(services).toContain('TWO_DAY_AIR');
    });

    it('should support label formats query', () => {
      const formats = upsCarrier.getSupportedLabelFormats();
      expect(formats).toContain('PDF');
      expect(formats).toContain('PNG');
      expect(formats).toContain('ZPL');
      expect(formats).toContain('EPL');
    });
  });

  describe('Token Lifecycle Management', () => {
    it('should detect expired tokens', () => {
      const expiredToken = {
        accessToken: 'test_token',
        tokenType: 'Bearer',
        expiresIn: 3600,
        issuedAt: new Date(Date.now() - 7200000),
        isExpired: () => true,
        getExpirationDate: () => new Date(Date.now() - 3600000),
        getRemainingTimeInSeconds: () => 0,
      };

      expect(upsCarrier.isTokenValid(expiredToken)).toBe(false);
    });

    it('should detect valid tokens', () => {
      const validToken = {
        accessToken: 'test_token',
        tokenType: 'Bearer',
        expiresIn: 3600,
        issuedAt: new Date(),
        isExpired: () => false,
        getExpirationDate: () => new Date(Date.now() + 3600000),
        getRemainingTimeInSeconds: () => 3600,
      };

      expect(upsCarrier.isTokenValid(validToken)).toBe(true);
    });

    it('should refresh tokens when requested', async () => {
      mockHttpClient.post.mockResolvedValueOnce(UPS_AUTH_SUCCESS_RESPONSE);

      const oldToken = {
        accessToken: 'old_token',
        tokenType: 'Bearer',
        expiresIn: 3600,
        issuedAt: new Date(),
        isExpired: () => true,
        getExpirationDate: () => new Date(),
        getRemainingTimeInSeconds: () => 0,
      };

      const newToken = await upsCarrier.refreshToken(oldToken);

      expect(newToken.accessToken).toBe('test_access_token_1234567890abcdef');
      expect(mockHttpClient.post).toHaveBeenCalledTimes(1);
    });
  });
});