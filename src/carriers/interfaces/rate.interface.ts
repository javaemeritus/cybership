export interface IRateProvider {
  getSupportedServices(): string[];
  calculateRates(request: any): Promise<any>;
  validateRequest(request: any): boolean;
}