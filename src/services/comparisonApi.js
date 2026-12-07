import { buildShipmentSummary } from '../utils/weightCalculator';
import { DEMO_COURIER_RECORDS } from '../data/demoCourierData';

/**
 * Service boundary separating UI components from the comparison backend/engine.
 *
 * Future API integration flow:
 *   Shipment Details -> Secure Backend / Edge Functions -> Authorized Courier APIs
 *     -> Normalized Quotes -> Comparison Engine -> Results
 *
 * Currently returns clearly labelled demonstration courier records without exposing
 * any API secrets or inventing live carrier endpoints.
 */
export async function prepareShipmentComparison(formValues) {
  await new Promise((resolve) => setTimeout(resolve, 450));
  const shipment = buildShipmentSummary(formValues);
  return {
    status: 'ready',
    source: 'demonstration',
    shipment,
    couriers: DEMO_COURIER_RECORDS,
  };
}
