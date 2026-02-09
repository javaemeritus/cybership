import { Injectable, Logger } from '@nestjs/common';
import { IHttpClient } from '@/carriers/interfaces/http-client.interface';
import { UpsOAuthResponse } from '@/carriers/ups/types/ups-auth.types';
import { UpsRatingResponse } from '@/carriers/ups/types/ups-rating.types';
import { FedexOAuthResponse } from '@/carriers/fedex/types/fedex-auth.types';
import { FedexRatingResponse } from '@/carriers/fedex/types/fedex-rating.types';

@Injectable()
export class MockHttpClientService implements IHttpClient {
  private readonly logger = new Logger(MockHttpClientService.name);

  async get<T>(url: string, headers?: Record<string, string>): Promise<T> {
    this.logger.debug(`[MOCK] GET ${url}`);
    return this.getMockResponse<T>(url, 'GET');
  }

  async post<T>(url: string, data: any, headers?: Record<string, string>): Promise<T> {
    this.logger.debug(`[MOCK] POST ${url}`);
    return this.getMockResponse<T>(url, 'POST', data);
  }

  async put<T>(url: string, data: any, headers?: Record<string, string>): Promise<T> {
    this.logger.debug(`[MOCK] PUT ${url}`);
    return this.getMockResponse<T>(url, 'PUT', data);
  }

  async delete<T>(url: string, headers?: Record<string, string>): Promise<T> {
    this.logger.debug(`[MOCK] DELETE ${url}`);
    return this.getMockResponse<T>(url, 'DELETE');
  }

  private getMockResponse<T>(url: string, method: string, data?: any): T {
    if (url.includes('/oauth/token') || url.includes('/auth/oauth')) {
      return this.getMockAuthResponse(url) as T;
    }

    if (url.includes('/api/rating') && method === 'POST') {
      return this.getMockRatingResponse(data) as T;
    }

    if (url.includes('/rate/v1/rates') && method === 'POST') {
      return this.getMockFedexRatingResponse(data) as T;
    }

    if (url.includes('/api/shipments') && method === 'POST') {
      return this.getMockLabelResponse(data) as T;
    }

    if (url.includes('/api/track') && method === 'GET') {
      return this.getMockTrackingResponse(url) as T;
    }

    throw new Error(`Mock response not implemented for ${method} ${url}`);
  }

  private getMockAuthResponse(url: string): UpsOAuthResponse | FedexOAuthResponse {
    if (url.includes('fedex') || url.includes('/auth/oauth')) {
      return {
        access_token: 'mock_fedex_token_' + Math.random().toString(36).substr(2, 9),
        token_type: 'Bearer',
        expires_in: 14400,
        scope: 'oob',
      };
    }

    return {
      token_type: 'Bearer',
      issued_at: (Date.now() + Math.random()).toString(),
      client_id: 'demo_client_id',
      access_token: 'mock_ups_token_' + Math.random().toString(36).substr(2, 9),
      expires_in: '14400',
      status: 'approved',
    };
  }

  private getMockRatingResponse(requestData?: any): UpsRatingResponse {
    const isGroundOnly = requestData?.RateRequest?.Shipment?.Service?.Code === '03';
    const hasNegotiatedRates = requestData?.RateRequest?.Shipment?.ShipmentRatingOptions?.NegotiatedRatesIndicator !== undefined;

    const baseRates: any[] = [
      {
        Service: {
          Code: '03',
          Description: 'UPS Ground',
        },
        RatedShipmentAlert: [],
        BillingWeight: {
          UnitOfMeasurement: {
            Code: 'LBS',
            Description: 'Pounds',
          },
          Weight: '10.0',
        },
        TransportationCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '15.42',
        },
        BaseServiceCharge: {
          CurrencyCode: 'USD',
          MonetaryValue: '15.42',
        },
        TotalCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '15.42',
        },
        GuaranteedDelivery: {
          BusinessDaysInTransit: '3',
        },
        RatedPackage: [
          {
            TransportationCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '15.42',
            },
            BaseServiceCharge: {
              CurrencyCode: 'USD',
              MonetaryValue: '15.42',
            },
            TotalCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '15.42',
            },
            Weight: '10.0',
            BillingWeight: {
              UnitOfMeasurement: {
                Code: 'LBS',
                Description: 'Pounds',
              },
              Weight: '10.0',
            },
          },
        ],
      },
    ];

    if (!isGroundOnly) {
      baseRates.push({
        Service: {
          Code: '02',
          Description: 'UPS 2nd Day Air',
        },
        RatedShipmentAlert: [],
        BillingWeight: {
          UnitOfMeasurement: {
            Code: 'LBS',
            Description: 'Pounds',
          },
          Weight: '10.0',
        },
        TransportationCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '45.67',
        },
        BaseServiceCharge: {
          CurrencyCode: 'USD',
          MonetaryValue: '45.67',
        },
        TotalCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '45.67',
        },
        NegotiatedRateCharges: hasNegotiatedRates ? {
          TotalCharge: {
            CurrencyCode: 'USD',
            MonetaryValue: '42.15',
          },
        } : undefined,
        GuaranteedDelivery: {
          BusinessDaysInTransit: '2',
          DeliveryByTime: '10:30 AM',
        } as any,
        RatedPackage: [
          {
            TransportationCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '45.67',
            },
            BaseServiceCharge: {
              CurrencyCode: 'USD',
              MonetaryValue: '45.67',
            },
            TotalCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '45.67',
            },
            Weight: '10.0',
            BillingWeight: {
              UnitOfMeasurement: {
                Code: 'LBS',
                Description: 'Pounds',
              },
              Weight: '10.0',
            },
          },
        ],
      });

      baseRates.push({
        Service: {
          Code: '01',
          Description: 'UPS Next Day Air',
        },
        RatedShipmentAlert: [],
        BillingWeight: {
          UnitOfMeasurement: {
            Code: 'LBS',
            Description: 'Pounds',
          },
          Weight: '10.0',
        },
        TransportationCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '89.99',
        },
        BaseServiceCharge: {
          CurrencyCode: 'USD',
          MonetaryValue: '89.99',
        },
        TotalCharges: {
          CurrencyCode: 'USD',
          MonetaryValue: '89.99',
        },
        GuaranteedDelivery: {
          BusinessDaysInTransit: '1',
          DeliveryByTime: '9:00 AM',
        } as any,
        RatedPackage: [
          {
            TransportationCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '89.99',
            },
            BaseServiceCharge: {
              CurrencyCode: 'USD',
              MonetaryValue: '89.99',
            },
            TotalCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '89.99',
            },
            Weight: '10.0',
            BillingWeight: {
              UnitOfMeasurement: {
                Code: 'LBS',
                Description: 'Pounds',
              },
              Weight: '10.0',
            },
          },
        ],
      });
    }

    return {
      RateResponse: {
        Response: {
          ResponseStatus: {
            Code: '1',
            Description: 'Success',
          },
          Alert: [
            {
              Code: 'INFO_001',
              Description: 'Your invoice may vary from the displayed reference rates',
            },
          ],
          TransactionReference: {
            CustomerContext: `mock_txn_${Date.now()}`,
          },
        },
        RatedShipment: baseRates,
      },
    };
  }

  private getMockFedexRatingResponse(requestData?: any): FedexRatingResponse {
    const requestedService = requestData?.requestedShipment?.serviceType;
    
    const allServices: any[] = [
      {
        serviceType: 'FEDEX_GROUND',
        serviceName: 'FedEx Ground',
        packagingType: 'YOUR_PACKAGING',
        ratedShipmentDetails: [{
          rateType: 'PAYOR_ACCOUNT_PACKAGE',
          totalNetCharge: 12.85,
          totalBaseCharge: 12.85,
          currency: 'USD',
          shipmentRateDetail: { rateZone: '4', dimDivisor: 139 },
        }],
        operationalDetail: { commitDays: ['2'], serviceDescription: 'Ground service' },
      },
      {
        serviceType: 'FEDEX_2_DAY',
        serviceName: 'FedEx 2Day',
        packagingType: 'YOUR_PACKAGING',
        ratedShipmentDetails: [{
          rateType: 'PAYOR_ACCOUNT_PACKAGE',
          totalNetCharge: 38.50,
          totalBaseCharge: 38.50,
          currency: 'USD',
          shipmentRateDetail: { rateZone: '4', dimDivisor: 139 },
        }],
        operationalDetail: { commitDays: ['2'], serviceDescription: '2 business day service' },
        commit: { dateDetail: { day: 'TUE', time: '12:00:00' } },
      },
      {
        serviceType: 'STANDARD_OVERNIGHT',
        serviceName: 'FedEx Standard Overnight',
        packagingType: 'YOUR_PACKAGING',
        ratedShipmentDetails: [{
          rateType: 'PAYOR_ACCOUNT_PACKAGE',
          totalNetCharge: 65.75,
          totalBaseCharge: 65.75,
          currency: 'USD',
          shipmentRateDetail: { rateZone: '4', dimDivisor: 139 },
        }],
        operationalDetail: { commitDays: ['1'], serviceDescription: 'Next business day service' },
        commit: { dateDetail: { day: 'MON', time: '10:30:00' } },
      },
      {
        serviceType: 'PRIORITY_OVERNIGHT',
        serviceName: 'FedEx Priority Overnight',
        packagingType: 'YOUR_PACKAGING',
        ratedShipmentDetails: [{
          rateType: 'PAYOR_ACCOUNT_PACKAGE',
          totalNetCharge: 85.25,
          totalBaseCharge: 85.25,
          currency: 'USD',
          shipmentRateDetail: { rateZone: '4', dimDivisor: 139 },
        }],
        operationalDetail: { commitDays: ['1'], serviceDescription: 'Next business day priority service' },
        commit: { dateDetail: { day: 'MON', time: '9:00:00' } },
      },
    ];

    const servicesToReturn = requestedService 
      ? allServices.filter(s => s.serviceType === requestedService)
      : allServices;

    return {
      transactionId: 'mock_fedex_' + Math.random().toString(36).substr(2, 9),
      output: {
        rateReplyDetails: servicesToReturn,
      },
    };
  }

  private getMockLabelResponse(requestData?: any): any {
    return {
      ShipmentResponse: {
        Response: {
          ResponseStatus: {
            Code: '1',
            Description: 'Success',
          },
        },
        ShipmentResults: {
          ShipmentCharges: {
            TotalCharges: {
              CurrencyCode: 'USD',
              MonetaryValue: '15.42',
            },
          },
          ShipmentIdentificationNumber: 'SHIP' + Math.random().toString(36).substr(2, 9).toUpperCase(),
          PackageResults: [{
            TrackingNumber: '1Z' + Math.random().toString(36).substr(2, 16).toUpperCase(),
            ShippingLabel: {
              GraphicImage: 'JVBERi0xLjQKJdPr6eEKMSAwIG9iago8PAovVHlwZSAvQ2F0YWxvZwovT3V0bGluZXMgMiAwIFIKL1BhZ2VzIDMgMCBSCj4+CmVuZG9iagoK',
            },
          }],
        },
      },
    };
  }

  private getMockTrackingResponse(url: string): any {
    const trackingNumber = url.split('/').pop() || 'UNKNOWN';
    
    return {
      trackResponse: {
        shipment: [{
          package: [{
            trackingNumber,
            activity: [
              {
                location: {
                  address: {
                    city: 'ATLANTA',
                    stateProvinceCode: 'GA',
                    countryCode: 'US',
                  },
                },
                status: {
                  code: 'I',
                  description: 'In Transit',
                },
                date: new Date().toISOString().split('T')[0],
                time: new Date().toTimeString().split(' ')[0],
              },
              {
                location: {
                  address: {
                    city: 'ATLANTA',
                    stateProvinceCode: 'GA',
                    countryCode: 'US',
                  },
                },
                status: {
                  code: 'O',
                  description: 'Origin Scan',
                },
                date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                time: '09:00:00',
              },
            ],
          }],
          deliveryDate: [{
            date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          }],
        }],
      },
    };
  }
}