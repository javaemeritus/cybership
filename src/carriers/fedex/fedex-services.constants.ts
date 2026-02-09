import { ServiceDetail } from '../interfaces/carrier.interface';

export const FEDEX_SERVICES: ServiceDetail[] = [
  { code: 'STANDARD_OVERNIGHT', name: 'FedEx Standard Overnight', type: 'express', description: 'Next business day delivery' },
  { code: 'PRIORITY_OVERNIGHT', name: 'FedEx Priority Overnight', type: 'express', description: 'Next business day priority' },
  { code: 'FEDEX_2_DAY', name: 'FedEx 2Day', type: 'express', description: 'Second business day delivery' },
  { code: 'FEDEX_GROUND', name: 'FedEx Ground', type: 'ground', description: 'Standard ground delivery' },
  { code: 'FEDEX_EXPRESS_SAVER', name: 'FedEx Express Saver', type: 'express', description: 'Third business day delivery' },
  { code: 'FIRST_OVERNIGHT', name: 'FedEx First Overnight', type: 'express', description: 'Early morning delivery' },
];