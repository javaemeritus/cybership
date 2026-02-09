# Cybership Carrier Integration Service

> **A NestJs based service for shipping carrier integration with real-time rates, labels, tracking, and more.**

---

## **Quick Start (2 Minutes)**

### **Method 1: Docker (Recommended - Easiest)**

**Requirements:** Just [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed.

```bash
# 1. Download the project
git clone https://github.com/javaemeritus/carrier-integration-service.git
cd carrier-integration-service

# 2. Copy environment file
cp .env.docker .env

# 3. Start everything with one command
docker-compose up -d

```

**That's it! The service is running at http://localhost:3000**

### **Method 2: Local Development**

**Requirements:** [Node.js 18+](https://nodejs.org/) and [npm](https://www.npmjs.com/).

```bash
# 1. Download the project
git clone https://github.com/javaemeritus/carrier-integration-service.git
cd carrier-integration-service

# 2. Install dependencies
npm install

# 3. Copy environment file
cp .env.development .env

# 4. Build and start
npm run build
npm run start:prod

```

---

## **What You Get**

This service provides a **unified API** for shipping operations across multiple carriers:

| Feature | Status | Description |
|---------|---------|-------------|
| **Rate Shopping** | Ready | Get shipping rates from multiple carriers |
| **OAuth 2.0 Authentication** | Ready | Automatic token management with caching |
| **Multi-Carrier Support** | Extensible | Currently UPS, easily add FedEx/USPS/DHL |
| **Input Validation** | Ready | Strong TypeScript types + runtime validation |
| **Error Handling** | Ready | Structured exceptions for all failure modes |

---

## **API Usage Examples**

### **Get Shipping Rates**

```bash
curl -X POST http://localhost:3000/api/rates \
  -H "Content-Type: application/json" \
  -d '{
    "shipper": {
      "name": "Your Company",
      "address": {
        "addressLine1": "123 Business St",
        "city": "Atlanta",
        "stateProvinceCode": "GA",
        "postalCode": "30309",
        "countryCode": "US"
      }
    },
    "shipFrom": {
      "addressLine1": "123 Business St",
      "city": "Atlanta",
      "stateProvinceCode": "GA",
      "postalCode": "30309",
      "countryCode": "US"
    },
    "shipTo": {
      "addressLine1": "456 Customer Ave",
      "city": "New York",
      "stateProvinceCode": "NY",
      "postalCode": "10001",
      "countryCode": "US"
    },
    "packages": [{
      "dimensions": {
        "length": 12.0,
        "width": 8.0,
        "height": 6.0,
        "unitOfMeasurement": "IN"
      },
      "packageWeight": {
        "weight": 5.5,
        "unitOfMeasurement": "LBS"
      }
    }]
  }'
```

### **Expected Response**

```json
{
  "success": true,
  "data": {
    "rates": [
      {
        "serviceCode": "03",
        "serviceName": "UPS Ground",
        "totalCharges": "15.42",
        "currency": "USD",
        "transitTime": "3 business days"
      },
      {
        "serviceCode": "02", 
        "serviceName": "UPS 2nd Day Air",
        "totalCharges": "42.15",
        "currency": "USD",
        "transitTime": "2 business days",
        "guaranteedDelivery": "10:30 AM"
      }
    ],
    "carrier": "UPS",
    "warnings": []
  },
  "timestamp": "2026-02-07T12:00:00Z",
  "path": "/api/rates",
  "method": "POST"
}
```

### **Error Response Example**

```json
{
  "success": false,
  "error": {
    "code": "CONFIGURATION_ERROR",
    "message": "Carrier 'fedex' is not currently supported. We currently support: UPS.",
    "statusCode": 500,
    "timestamp": "2026-02-07T12:00:00Z",
    "path": "/api/carriers/fedex/services",
    "method": "GET",
    "details": {
      "requestedCarrier": "fedex",
      "supportedCarriers": ["UPS"],
      "suggestion": "Please use one of the supported carriers or contact support to request this carrier integration.",
      "availableEndpoints": ["/api/carriers/ups/services"]
    }
  }
}
```

## **Configuration**

### **Environment Variables**

Create a `.env` file with these settings:

```bash
# Application Settings
NODE_ENV=production                    # production, development, test
PORT=3000                             # Port to run the service on
LOG_LEVEL=info                        # error, warn, info, debug
DEMO_MODE=true

# UPS API Configuration (Required for real usage)
UPS_CLIENT_ID=your_ups_client_id
UPS_CLIENT_SECRET=your_ups_client_secret
UPS_BASE_URL=https://onlinetools.ups.com
UPS_OAUTH_URL=https://onlinetools.ups.com/security/v1/oauth/token
UPS_API_VERSION=v1

# UPS API Configuration (Required for real usage)
FEDEX_CLIENT_ID=demo_fedex_client_id
FEDEX_CLIENT_SECRET=demo_fedex_client_secret
FEDEX_BASE_URL=https://apis.fedex.com
FEDEX_OAUTH_URL=https://apis.fedex.com/auth/oauth/v2/token
FEDEX_API_VERSION=v1

# Caching
CACHE_TTL=3600                        # Token cache time (seconds)
```

### **Getting UPS API Credentials**

1. **Sign up** at [UPS Developer Portal](https://developer.ups.com)
2. **Create a new application**
3. **Get your Client ID and Client Secret**
4. **Add them to your `.env` file**

**Note:** The service works without real credentials for testing - it uses demo responses.

---

## **All Available Endpoints**

| Method | Endpoint | Description | Test Command |
|--------|----------|-------------|--------------|
| GET | `/api/carriers` | List supported carriers | `curl http://localhost:3000/api/carriers` |
| GET | `/api/carriers/ups/services` | UPS service codes | `curl http://localhost:3000/api/carriers/ups/services` |
| POST | `/api/rates` | Multi-carrier rates | `curl -X POST http://localhost:3000/api/rates -d @request.json` |
| POST | `/api/rates/ups` | UPS rates only | `curl -X POST http://localhost:3000/api/rates/ups -d @request.json` |
| POST | `/api/rates/:carrier` | Specific carrier rates | `curl -X POST http://localhost:3000/api/rates/ups -d @request.json` |
| POST | `/api/rates/ups/03` | UPS Ground rate | `curl -X POST http://localhost:3000/api/rates/ups/03 -d @request.json` |
| POST | `/api/rates/ups/02` | UPS 2nd Day Air rate | `curl -X POST http://localhost:3000/api/rates/ups/02 -d @request.json` |
| POST | `/api/rates/ups/01` | UPS Next Day Air rate | `curl -X POST http://localhost:3000/api/rates/ups/01 -d @request.json` |


Sample @request.json value
```bash
{
      "shipper": {
        "name": "Your Company",
        "address": {
          "addressLine1": "123 Business St",
          "city": "Atlanta",
          "stateProvinceCode": "GA", 
          "postalCode": "30309",
          "countryCode": "US"
        }
      },
      "shipFrom": {
        "addressLine1": "123 Business St",
        "city": "Atlanta",
        "stateProvinceCode": "GA",
        "postalCode": "30309", 
        "countryCode": "US"
      },
      "shipTo": {
        "addressLine1": "456 Customer Ave",
        "city": "New York",
        "stateProvinceCode": "NY",
        "postalCode": "10001",
        "countryCode": "US"
      },
      "packages": [{
        "dimensions": {
          "length": 12.0,
          "width": 8.0,
          "height": 6.0,
          "unitOfMeasurement": "IN"
        },
        "packageWeight": {
          "weight": 5.5,
          "unitOfMeasurement": "LBS"
        }
      }]
    }
```
---

## **Docker Deployment**

### **Production Setup**

```bash
docker-compose up -d

docker-compose logs -f carrier-service

docker-compose down
```

**What gets deployed:**
- **Carrier Service** (port 3000) - Main application
- **Redis** (port 6379) - Token caching
- **Nginx** (port 80) - Reverse proxy with rate limiting

### **Development Setup**

```bash
docker-compose -f docker-compose.dev.yml up -d

docker-compose -f docker-compose.dev.yml logs -f carrier-service-dev

docker-compose -f docker-compose.dev.yml down
```

---

## **Testing**

### **Run Tests**

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:cov

# Run integration tests
npm run test:integration

# Watch mode (for development)
npm test --watch
```

---

## **Architecture Overview**

### **Adding New Carriers**

The architecture makes adding new carriers straightforward:

1. **Implement the `ICarrier` interface**
2. **Add to the carrier factory**
3. **No changes to existing code required**

Example for FedEx:
```typescript
// src/carriers/fedex/fedex-carrier.service.ts
@Injectable()
export class FedexCarrierService implements ICarrier {
  async getRates(request: RateRequest): Promise<RateResponse> {
    // FedEx-specific implementation
  }
  // ... other methods
}

// src/carriers/carrier-factory.service.ts
getCarrier(carrierType: CarrierType): ICarrier {
  switch (carrierType) {
    case CarrierType.UPS: return this.upsCarrier;
    case CarrierType.FEDEX: return this.fedexCarrier; // Add this line
  }
}
```
---

## **Advanced Usage**

### **Multi-Carrier Rate Shopping**

```typescript
import { ShippingService } from './carriers/shipping.service';

// Get rates from all available carriers
const allRates = await shippingService.getRatesFromMultipleCarriers({
  ...rateRequest,
  sortBy: 'price', // 'price', 'transitTime', or 'service'
});

// Get rate from specific carrier
const upsRates = await shippingService.getRatesFromCarrier(
  rateRequest, 
  CarrierType.UPS
);

// Get specific service rate
const expressRate = await shippingService.getRate(
  rateRequest, 
  CarrierType.UPS, 
  '02' // UPS 2nd Day Air
);
```

### **Error Handling**

```typescript
try {
  const rates = await shippingService.getRates(request);
} catch (error) {
  switch (error.code) {
    case 'AUTHENTICATION_FAILED':
      // Handle auth issues
      break;
    case 'VALIDATION_FAILED':
      // Handle invalid input
      break;
    case 'RATE_LIMIT_EXCEEDED':
      // Handle rate limiting
      break;
    case 'NETWORK_ERROR':
      // Handle connectivity issues
      break;
  }
}
```

---