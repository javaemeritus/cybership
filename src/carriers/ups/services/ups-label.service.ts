import { Injectable, Logger, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IHttpClient } from '@/carriers/interfaces/http-client.interface';
import { UpsAuthService } from './ups-auth.service';
import { LabelRequest, LabelResponse, LabelFormat } from '@/common/dto/label.dto';
import { ILabelProvider } from '@/carriers/interfaces/carrier.interface';
import { AppConfig } from '@/config/configuration';
import {
  CarrierServiceException,
} from '@/common/exceptions/carrier.exception';

@Injectable()
export class UpsLabelService implements ILabelProvider {
  private readonly logger = new Logger(UpsLabelService.name);

  constructor(
    @Inject('IHttpClient') private readonly httpClient: IHttpClient,
    private readonly authService: UpsAuthService,
    private readonly configService: ConfigService<AppConfig>
  ) {}

  async generateLabel(request: LabelRequest): Promise<LabelResponse> {
    this.logger.debug('Generating UPS shipping label');

    try {
      const token = await this.authService.authenticate();
      const upsRequest = this.buildUpsLabelRequest(request);
      const upsConfig = this.configService.get('ups', { infer: true });

      const url = `${upsConfig.baseUrl}/api/shipments/${upsConfig.apiVersion}/ship`;
      const headers = {
        'Authorization': `Bearer ${token.accessToken}`,
        'Content-Type': 'application/json',
        'transId': this.generateTransactionId(),
        'transactionSrc': 'testing',
      };

      this.logger.debug(`Making label request to UPS: ${url}`);

      const response = await this.httpClient.post<any>(
        url,
        upsRequest,
        headers
      );

      return this.parseUpsLabelResponse(response);
    } catch (error) {
      this.logger.error('Failed to generate UPS label:', error);
      throw error;
    }
  }

  getSupportedLabelFormats(): string[] {
    return ['PDF', 'PNG', 'ZPL', 'EPL'];
  }

  private buildUpsLabelRequest(request: LabelRequest): any {
    return {
      ShipmentRequest: {
        Request: {
          RequestOption: 'nonvalidate',
          TransactionReference: {
            CustomerContext: this.generateTransactionId(),
          },
        },
        Shipment: {
          Description: 'Package shipment',
          Shipper: {
            Name: request.shipper.name,
            Address: this.buildUpsAddress(request.shipper.address),
          },
          ShipTo: {
            Name: 'Recipient',
            Address: this.buildUpsAddress(request.shipTo),
          },
          ShipFrom: {
            Name: 'Origin',
            Address: this.buildUpsAddress(request.shipFrom),
          },
          PaymentInformation: {
            ShipmentCharge: {
              Type: '01',
              BillShipper: {
                AccountNumber: request.shipper.accountNumber || 'DEMO_ACCOUNT',
              },
            },
          },
          Service: {
            Code: request.serviceCode,
          },
          Package: request.packages.map(pkg => ({
            Description: pkg.description || 'Package',
            Packaging: {
              Code: '02',
            },
            Dimensions: {
              UnitOfMeasurement: {
                Code: pkg.dimensions.unitOfMeasurement,
              },
              Length: pkg.dimensions.length.toString(),
              Width: pkg.dimensions.width.toString(),
              Height: pkg.dimensions.height.toString(),
            },
            PackageWeight: {
              UnitOfMeasurement: {
                Code: pkg.packageWeight.unitOfMeasurement,
              },
              Weight: pkg.packageWeight.weight.toString(),
            },
          })),
        },
        LabelSpecification: {
          LabelImageFormat: {
            Code: request.labelFormat || LabelFormat.PDF,
          },
          HTTPUserAgent: 'Mozilla/4.5',
        },
      },
    };
  }

  private buildUpsAddress(address: any): any {
    const addressLines = [address.addressLine1];
    if (address.addressLine2) addressLines.push(address.addressLine2);
    if (address.addressLine3) addressLines.push(address.addressLine3);

    return {
      AddressLine: addressLines,
      City: address.city,
      StateProvinceCode: address.stateProvinceCode,
      PostalCode: address.postalCode,
      CountryCode: address.countryCode,
    };
  }

  private parseUpsLabelResponse(response: any): LabelResponse {
    const shipmentResponse = response.ShipmentResponse;
    
    if (shipmentResponse.Response.ResponseStatus.Code !== '1') {
      throw new CarrierServiceException(
        `UPS label generation failed: ${shipmentResponse.Response.ResponseStatus.Description}`,
        { response: shipmentResponse.Response }
      );
    }

    const shipmentResults = shipmentResponse.ShipmentResults;
    const packageResults = shipmentResults.PackageResults[0];

    return {
      trackingNumber: packageResults.TrackingNumber,
      labelData: packageResults.ShippingLabel.GraphicImage,
      format: LabelFormat.PDF,
      shipmentIdentificationNumber: shipmentResults.ShipmentIdentificationNumber,
      totalCharges: shipmentResults.ShipmentCharges.TotalCharges.MonetaryValue,
      currency: shipmentResults.ShipmentCharges.TotalCharges.CurrencyCode,
      warnings: shipmentResponse.Response.Alert?.map((alert: any) => alert.Description) || [],
    };
  }

  private generateTransactionId(): string {
    return `ups_label_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}