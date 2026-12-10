import { describe, it, expect } from 'vitest';
import {
  DOMESTIC_ECOMMERCE_COURIERS,
  INTERNATIONAL_EXPRESS_COURIERS,
  INDUSTRY_DIRECTORY_NOTICE,
  INTEGRATION_STATUS_LABEL,
} from './courierDirectory';

describe('courierDirectory', () => {
  it('lists all 12 domestic/e-commerce couriers and 4 international/express couriers', () => {
    expect(DOMESTIC_ECOMMERCE_COURIERS.map((c) => c.name)).toEqual([
      'Blue Dart',
      'DTDC',
      'Delhivery',
      'Xpressbees',
      'Shadowfax',
      'India Post',
      'Ekart Logistics',
      'Gati',
      'Safexpress',
      'Trackon',
      'The Professional Couriers',
      'TCI Express',
    ]);

    expect(INTERNATIONAL_EXPRESS_COURIERS.map((c) => c.name)).toEqual([
      'DHL Express',
      'FedEx',
      'Aramex',
      'UPS',
    ]);
  });

  it('includes accurate transparency status and industry-identification notice without false claims', () => {
    expect(INTEGRATION_STATUS_LABEL).toBe('Industry Network – Integration Not Yet Available');
    expect(INDUSTRY_DIRECTORY_NOTICE).toBe(
      'Company names are displayed for industry identification. Live rates, serviceability, and integrations depend on authorized provider access and availability.'
    );
  });
});
