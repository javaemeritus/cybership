export abstract class CarrierException extends Error {
  public abstract readonly code: string;
  public abstract readonly statusCode: number;
  public readonly timestamp: Date;
  public readonly details?: Record<string, any>;

  constructor(message: string, details?: Record<string, any>) {
    super(message);
    this.name = this.constructor.name;
    this.timestamp = new Date();
    this.details = details;
  }
}

export class AuthenticationException extends CarrierException {
  public readonly code = 'AUTHENTICATION_FAILED';
  public readonly statusCode = 401;

  constructor(message = 'Authentication failed', details?: Record<string, any>) {
    super(message, details);
  }
}

export class AuthorizationException extends CarrierException {
  public readonly code = 'AUTHORIZATION_FAILED';
  public readonly statusCode = 403;

  constructor(message = 'Authorization failed', details?: Record<string, any>) {
    super(message, details);
  }
}

export class ValidationException extends CarrierException {
  public readonly code = 'VALIDATION_FAILED';
  public readonly statusCode = 400;

  constructor(message = 'Validation failed', details?: Record<string, any>) {
    super(message, details);
  }
}

export class RateLimitException extends CarrierException {
  public readonly code = 'RATE_LIMIT_EXCEEDED';
  public readonly statusCode = 429;

  constructor(message = 'Rate limit exceeded', details?: Record<string, any>) {
    super(message, details);
  }
}

export class CarrierServiceException extends CarrierException {
  public readonly code = 'CARRIER_SERVICE_ERROR';
  public readonly statusCode = 502;

  constructor(message = 'Carrier service error', details?: Record<string, any>) {
    super(message, details);
  }
}

export class NetworkException extends CarrierException {
  public readonly code = 'NETWORK_ERROR';
  public readonly statusCode = 503;

  constructor(message = 'Network error', details?: Record<string, any>) {
    super(message, details);
  }
}

export class TimeoutException extends CarrierException {
  public readonly code = 'REQUEST_TIMEOUT';
  public readonly statusCode = 504;

  constructor(message = 'Request timeout', details?: Record<string, any>) {
    super(message, details);
  }
}

export class ConfigurationException extends CarrierException {
  public readonly code = 'CONFIGURATION_ERROR';
  public readonly statusCode = 500;

  constructor(message = 'Configuration error', details?: Record<string, any>) {
    super(message, details);
  }
}