import { ServiceDetail } from '../interfaces/carrier.interface';

export const UPS_SERVICES: ServiceDetail[] = [
  { code: '01', name: 'UPS Next Day Air', type: 'express', description: 'Next business day delivery' },
  { code: '02', name: 'UPS 2nd Day Air', type: 'express', description: 'Second business day delivery' },
  { code: '03', name: 'UPS Ground', type: 'ground', description: 'Standard ground delivery' },
  { code: '07', name: 'UPS Worldwide Express', type: 'international', description: 'International express delivery' },
  { code: '08', name: 'UPS Worldwide Expedited', type: 'international', description: 'International expedited delivery' },
  { code: '11', name: 'UPS Standard', type: 'ground', description: 'Standard delivery service' },
  { code: '12', name: 'UPS 3 Day Select', type: 'ground', description: 'Third business day delivery' },
  { code: '13', name: 'UPS Next Day Air Saver', type: 'express', description: 'Next day afternoon delivery' },
  { code: '14', name: 'UPS Next Day Air Early AM', type: 'express', description: 'Next day early morning delivery' },
  { code: '54', name: 'UPS Worldwide Express Plus', type: 'international', description: 'Premium international express' },
  { code: '65', name: 'UPS Saver', type: 'international', description: 'International economy service' },
];