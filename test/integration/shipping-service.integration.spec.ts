import { Test, TestingModule } from '@nestjs/testing';
import { ShippingService } from '@/carriers/shipping.service';
import { CarrierFactoryService } from '@/carriers/carrier-factory.service';
import { UpsCarrierService } from '@/carriers/ups/ups-carrier.service';
import { FedexCarrierService } from '@/carriers/fedex/fedex-carrier.service';
import { CarrierType } from '@/carriers/interfaces/carrier.interface';
import { VALID_RATE_REQUEST, VALID_MULTI_PACKAGE_REQUEST } from '../fixtures/rate-request.fixture';
import {
  ValidationException,
  ConfigurationException,
} from '@/common/exceptions/carrier.exception';

describe('Shipping Service Integration', () => {
  let shippingService: ShippingService;
  let upsCarrier: UpsCarrierService;
  let fedexCarrier: FedexCarrierService;
  let carrierFactory: CarrierFactoryService;

  const mockUpsResponse = {
    rates: [
      {
        serviceCode: '03',
        serviceName: 'UPS Ground',
        totalCharges: '15.42',
        currency: 'USD',
        transitTime: '3 business days',
      },
      {
        serviceCode: '02',
        serviceName: 'UPS 2nd Day Air',
        totalCharges: '42.15',
        currency: 'USD',
        transitTime: '2 business days',
        guaranteedDelivery: '10:30 AM',
      },
    ],
    carrier: 'UPS',
    warnings: [],
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ShippingService,
        {
          provide: CarrierFactoryService,
          useValue: {
            getCarrier: jest.fn(),
            getSupportedCarriers: jest.fn(() => [CarrierType.UPS, CarrierType.FEDEX]),
            isCarrierSupported: jest.fn((type: CarrierType) => [CarrierType.UPS, CarrierType.FEDEX].includes(type)),
            getCarrierCapabilities: jest.fn(() => ({
              supportsRates: true,
              supportsLabels: true,
              supportsTracking: true,
            })),
            getAllCarrierCapabilities: jest.fn(() => ({
              UPS: { supportsRates: true, supportsLabels: true, supportsTracking: true },
              FEDEX: { supportsRates: true, supportsLabels: false, supportsTracking: false },
            })),
          },
        },
        {
          provide: UpsCarrierService,
          useValue: {
            getRates: jest.fn(),
            authenticate: jest.fn(),
            isTokenValid: jest.fn(),
            refreshToken: jest.fn(),
            getSupportedServices: jest.fn(() => ['01', '02', '03']),
            generateLabel: jest.fn(),
            getSupportedLabelFormats: jest.fn(() => ['PDF', 'PNG']),
            trackPackage: jest.fn(),
            trackMultiplePackages: jest.fn(),
          },
        },
        {
          provide: FedexCarrierService,
          useValue: {
            getRates: jest.fn(),
            authenticate: jest.fn(),
            isTokenValid: jest.fn(),
            refreshToken: jest.fn(),
            getSupportedServices: jest.fn(() => ['FEDEX_GROUND', 'FEDEX_2_DAY']),
            generateLabel: jest.fn(),
            getSupportedLabelFormats: jest.fn(() => ['PDF']),
            trackPackage: jest.fn(),
            trackMultiplePackages: jest.fn(),
          },
        },
      ],
    }).compile();

    shippingService = module.get<ShippingService>(ShippingService);
    carrierFactory = module.get<CarrierFactoryService>(CarrierFactoryService);
    upsCarrier = module.get<UpsCarrierService>(UpsCarrierService);
    fedexCarrier = module.get<FedexCarrierService>(FedexCarrierService);

    (carrierFactory.getCarrier as jest.Mock).mockImplementation((type: CarrierType) => {
      switch (type) {
        case CarrierType.UPS: return upsCarrier;
        case CarrierType.FEDEX: return fedexCarrier;
        default: throw new Error(`Unsupported carrier: ${type}`);
      }
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Single Carrier Rate Requests', () => {
    it('should successfully get rates from UPS', async () => {
      (upsCarrier.getRates as jest.Mock).mockResolvedValueOnce(mockUpsResponse);

      const response = await shippingService.getRatesFromCarrier(
        VALID_RATE_REQUEST,
        CarrierType.UPS
      );

      expect(response).toEqual(mockUpsResponse);
      expect(upsCarrier.getRates).toHaveBeenCalledWith(VALID_RATE_REQUEST);
      expect(carrierFactory.getCarrier).toHaveBeenCalledWith(CarrierType.UPS);
    });

    it('should throw error for unsupported carrier', async () => {
      (carrierFactory.getCarrier as jest.Mock).mockImplementation(() => {
        throw new ConfigurationException('Carrier DHL is not yet implemented');
      });

      await expect(
        shippingService.getRatesFromCarrier(VALID_RATE_REQUEST, CarrierType.DHL)
      ).rejects.toThrow(ConfigurationException);
    });

    it('should validate request before processing', async () => {
      const invalidRequest = { ...VALID_RATE_REQUEST, packages: [] };

      await expect(
        shippingService.getRatesFromCarrier(invalidRequest, CarrierType.UPS)
      ).rejects.toThrow(ValidationException);
    });
  });

  describe('Multi-Carrier Rate Requests', () => {
    it('should get rates from multiple carriers successfully', async () => {
      (upsCarrier.getRates as jest.Mock).mockResolvedValueOnce(mockUpsResponse);

      const response = await shippingService.getRatesFromMultipleCarriers({
        ...VALID_RATE_REQUEST,
        carriers: [CarrierType.UPS],
      });

      expect(response.rates).toHaveLength(2);
      expect(response.rates[0].carrier).toBe(CarrierType.UPS);
      expect(response.metadata?.totalCarriersQueried).toBe(1);
      expect(response.metadata?.successfulCarriers).toBe(1);
      expect(response.metadata?.failedCarriers).toBe(0);
      expect(response.requestId).toMatch(/^req_\d+_[a-z0-9]+$/);
      expect(response.timestamp).toBeInstanceOf(Date);
    });

    it('should handle partial failures in multi-carrier requests', async () => {
      const mockError = new Error('UPS service temporarily unavailable');
      (upsCarrier.getRates as jest.Mock).mockRejectedValueOnce(mockError);

      const response = await shippingService.getRatesFromMultipleCarriers({
        ...VALID_RATE_REQUEST,
        carriers: [CarrierType.UPS],
      });

      expect(response.rates).toHaveLength(0);
      expect(response.errors).toHaveLength(1);
      expect(response.errors![0].carrier).toBe(CarrierType.UPS);
      expect(response.errors![0].error).toBe('UPS service temporarily unavailable');
      expect(response.metadata?.totalCarriersQueried).toBe(1);
      expect(response.metadata?.successfulCarriers).toBe(0);
      expect(response.metadata?.failedCarriers).toBe(1);
    });

    it('should handle unsupported carriers gracefully', async () => {
      (carrierFactory.isCarrierSupported as jest.Mock)
        .mockReturnValueOnce(false); // FEDEX not supported

      const response = await shippingService.getRatesFromMultipleCarriers({
        ...VALID_RATE_REQUEST,
        carriers: [CarrierType.FEDEX],
      });

      expect(response.rates).toHaveLength(0);
      expect(response.errors).toHaveLength(1);
      expect(response.errors![0].carrier).toBe(CarrierType.FEDEX);
      expect(response.errors![0].code).toBe('UNSUPPORTED_CARRIER');
    });

    it('should use all supported carriers when none specified', async () => {
      (upsCarrier.getRates as jest.Mock).mockResolvedValueOnce(mockUpsResponse);
      (fedexCarrier.getRates as jest.Mock).mockRejectedValueOnce(new Error('FedEx service unavailable'));

      const response = await shippingService.getRatesFromMultipleCarriers(VALID_RATE_REQUEST);

      expect(carrierFactory.getSupportedCarriers).toHaveBeenCalled();
      expect(response.metadata?.totalCarriersQueried).toBe(2);
    });
  });

  describe('Rate Sorting', () => {
    const multipleRatesResponse = {
      rates: [
        {
          serviceCode: '02',
          serviceName: 'UPS 2nd Day Air',
          totalCharges: '42.15',
          currency: 'USD',
          transitTime: '2 business days',
        },
        {
          serviceCode: '03',
          serviceName: 'UPS Ground',
          totalCharges: '15.42',
          currency: 'USD',
          transitTime: '3 business days',
        },
        {
          serviceCode: '01',
          serviceName: 'UPS Next Day Air',
          totalCharges: '89.99',
          currency: 'USD',
          transitTime: '1 business day',
        },
      ],
      carrier: 'UPS',
      warnings: [],
    };

    it('should sort rates by price (default)', async () => {
      (upsCarrier.getRates as jest.Mock).mockResolvedValueOnce(multipleRatesResponse);

      const response = await shippingService.getRatesFromMultipleCarriers({
        ...VALID_RATE_REQUEST,
        sortBy: 'price',
      });

      expect(response.rates[0].totalCharges).toBe('15.42'); // Cheapest first
      expect(response.rates[1].totalCharges).toBe('42.15');
      expect(response.rates[2].totalCharges).toBe('89.99'); // Most expensive last
    });

    it('should sort rates by transit time', async () => {
      (upsCarrier.getRates as jest.Mock).mockResolvedValueOnce(multipleRatesResponse);

      const response = await shippingService.getRatesFromMultipleCarriers({
        ...VALID_RATE_REQUEST,
        sortBy: 'transitTime',
      });

      expect(response.rates[0].transitTime).toBe('1 business day'); // Fastest first
      expect(response.rates[1].transitTime).toBe('2 business days');
      expect(response.rates[2].transitTime).toBe('3 business days'); // Slowest last
    });

    it('should sort rates by service name', async () => {
      (upsCarrier.getRates as jest.Mock).mockResolvedValueOnce(multipleRatesResponse);

      const response = await shippingService.getRatesFromMultipleCarriers({
        ...VALID_RATE_REQUEST,
        sortBy: 'service',
      });

      expect(response.rates[0].serviceName).toBe('UPS 2nd Day Air'); // Alphabetically first
      expect(response.rates[1].serviceName).toBe('UPS Ground');
      expect(response.rates[2].serviceName).toBe('UPS Next Day Air'); // Alphabetically last
    });
  });

  describe('Individual Rate Lookup', () => {
    it('should get specific rate by service code', async () => {
      (upsCarrier.getRates as jest.Mock).mockResolvedValueOnce(mockUpsResponse);

      const rate = await shippingService.getRate(
        VALID_RATE_REQUEST,
        CarrierType.UPS,
        '03'
      );

      expect(rate).toBeDefined();
      expect(rate!.serviceCode).toBe('03');
      expect(rate!.serviceName).toBe('UPS Ground');
      expect(rate!.totalCharges).toBe('15.42');
    });

    it('should return null for non-existent service code', async () => {
      (upsCarrier.getRates as jest.Mock).mockResolvedValueOnce(mockUpsResponse);

      const rate = await shippingService.getRate(
        VALID_RATE_REQUEST,
        CarrierType.UPS,
        '99' // Non-existent service
      );

      expect(rate).toBeNull();
    });

    it('should return first rate when no service code specified', async () => {
      (upsCarrier.getRates as jest.Mock).mockResolvedValueOnce(mockUpsResponse);

      const rate = await shippingService.getRate(VALID_RATE_REQUEST, CarrierType.UPS);

      expect(rate).toBeDefined();
      expect(rate!.serviceCode).toBe('03'); // First rate in the response
    });

    it('should return null when no rates available', async () => {
      (upsCarrier.getRates as jest.Mock).mockResolvedValueOnce({
        rates: [],
        carrier: 'UPS',
      });

      const rate = await shippingService.getRate(VALID_RATE_REQUEST, CarrierType.UPS);

      expect(rate).toBeNull();
    });
  });

  describe('Carrier Support Queries', () => {
    it('should return supported carriers', () => {
      const supportedCarriers = shippingService.getSupportedCarriers();

      expect(supportedCarriers).toEqual([CarrierType.UPS, CarrierType.FEDEX]);
      expect(carrierFactory.getSupportedCarriers).toHaveBeenCalled();
    });

    it('should check if carrier is supported', () => {
      const isUpsSupported = shippingService.isCarrierSupported(CarrierType.UPS);
      const isFedexSupported = shippingService.isCarrierSupported(CarrierType.FEDEX);
      const isDhlSupported = shippingService.isCarrierSupported(CarrierType.DHL);

      expect(isUpsSupported).toBe(true);
      expect(isFedexSupported).toBe(true);
      expect(isDhlSupported).toBe(false);
    });
  });

  describe('Request Validation', () => {
    it('should reject null/undefined requests', async () => {
      await expect(
        shippingService.getRatesFromCarrier(null as any, CarrierType.UPS)
      ).rejects.toThrow(ValidationException);
    });

    it('should reject requests without packages', async () => {
      const invalidRequest = { ...VALID_RATE_REQUEST };
      delete (invalidRequest as any).packages;

      await expect(
        shippingService.getRatesFromCarrier(invalidRequest, CarrierType.UPS)
      ).rejects.toThrow(ValidationException);
    });

    it('should reject requests without ship addresses', async () => {
      const invalidRequest = { ...VALID_RATE_REQUEST };
      delete (invalidRequest as any).shipFrom;

      await expect(
        shippingService.getRatesFromCarrier(invalidRequest, CarrierType.UPS)
      ).rejects.toThrow(ValidationException);
    });
  });

  describe('Performance and Timing', () => {
    it('should include timing metadata in multi-carrier responses', async () => {
      (upsCarrier.getRates as jest.Mock).mockImplementation(
        () => new Promise(resolve => 
          setTimeout(() => resolve(mockUpsResponse), 100)
        )
      );

      const response = await shippingService.getRatesFromMultipleCarriers(VALID_RATE_REQUEST);

      expect(response.metadata?.queryDurationMs).toBeGreaterThanOrEqual(100);
      expect(response.timestamp).toBeInstanceOf(Date);
    });

    it('should generate unique request IDs', async () => {
      (upsCarrier.getRates as jest.Mock).mockResolvedValue(mockUpsResponse);

      const response1 = await shippingService.getRatesFromMultipleCarriers(VALID_RATE_REQUEST);
      const response2 = await shippingService.getRatesFromMultipleCarriers(VALID_RATE_REQUEST);

      expect(response1.requestId).not.toBe(response2.requestId);
      expect(response1.requestId).toMatch(/^req_\d+_[a-z0-9]+$/);
      expect(response2.requestId).toMatch(/^req_\d+_[a-z0-9]+$/);
    });
  });
});