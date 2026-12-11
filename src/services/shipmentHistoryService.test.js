import { describe, it, expect, vi } from 'vitest';
import { DEMO_COURIER_RECORDS } from '../data/demoCourierData';
import { compareCouriers } from '../utils/comparisonEngine';
import {
  buildCalculationRecordPayload,
  saveShipmentCalculation,
  listShipmentCalculations,
  deleteShipmentCalculation,
  mapHistoryRowToShipment,
} from './shipmentHistoryService';

describe('shipmentHistoryService', () => {
  const sampleUser = {
    id: 'user-uuid-123',
    email: 'seller@shipora.in',
  };

  const sampleShipment = {
    pickupPin: '110001',
    deliveryPin: '400001',
    dimensionsCm: { length: 30, width: 20, height: 15 },
    divisor: 5000,
    actualWeightKg: 1.2,
    volumetricWeightKg: 1.8,
    chargeableWeightKg: 1.8,
    billingBasis: 'volumetric',
    paymentMode: 'prepaid',
    shippingPreference: 'domestic',
  };

  it('builds a normalized database payload and evaluates courier breakdowns and badges', () => {
    const payload = buildCalculationRecordPayload(
      sampleUser,
      sampleShipment,
      DEMO_COURIER_RECORDS,
      'calc-uuid-001',
      'demonstration'
    );

    expect(payload).toMatchObject({
      user_id: 'user-uuid-123',
      client_calculation_id: 'calc-uuid-001',
      pickup_pin: '110001',
      delivery_pin: '400001',
      actual_weight_kg: 1.2,
      length_cm: 30,
      width_cm: 20,
      height_cm: 15,
      volumetric_divisor: 5000,
      volumetric_weight_kg: 1.8,
      chargeable_weight_kg: 1.8,
      billing_basis: 'volumetric',
      payment_mode: 'prepaid',
      shipping_preference: 'domestic',
      comparison_source: 'demonstration',
    });

    expect(payload.courier_results).toHaveLength(DEMO_COURIER_RECORDS.length);
    const courierA = payload.courier_results.find((c) => c.id === 'demo-courier-a');
    expect(courierA).toBeDefined();
    expect(courierA.breakdown).toMatchObject({
      baseShippingCharge: expect.any(Number),
      fuelSurcharge: expect.any(Number),
      codCharge: 0,
      otherSurcharges: expect.any(Number),
      gstAmount: expect.any(Number),
      totalCost: expect.any(Number),
    });
    expect(courierA.badges).toContain('CHEAPEST');
    expect(payload.cheapest_price).toBe(courierA.totalCost);
    expect(payload.fastest_days).toBe(1);
  });

  it('preserves pre-evaluated courier results with complete price breakdowns and badges', () => {
    const preEvaluated = compareCouriers({
      shipment: { ...sampleShipment, paymentMode: 'cod' },
      couriers: DEMO_COURIER_RECORDS,
    }).results;

    const payload = buildCalculationRecordPayload(
      sampleUser,
      { ...sampleShipment, paymentMode: 'cod' },
      preEvaluated,
      'calc-uuid-002'
    );

    expect(payload.courier_results).toEqual(preEvaluated);
    const courierD = payload.courier_results.find((c) => c.id === 'demo-courier-d');
    expect(courierD.availableForMode).toBe(false);
    // Cheapest eligible price should exclude COD-ineligible options
    const eligibleCosts = payload.courier_results
      .filter((c) => c.availableForMode)
      .map((c) => c.totalCost);
    expect(payload.cheapest_price).toBe(Math.min(...eligibleCosts));
  });

  it('maps shipment calculation rows back into ShipmentCalculator / ComparePage format', () => {
    const payload = buildCalculationRecordPayload(
      sampleUser,
      sampleShipment,
      DEMO_COURIER_RECORDS,
      'calc-uuid-003'
    );

    const dbRow = {
      id: 'row-uuid-999',
      ...payload,
      created_at: '2026-12-11T18:30:00.000Z',
    };

    const mapped = mapHistoryRowToShipment(dbRow);
    expect(mapped).toEqual({
      historyId: 'row-uuid-999',
      pickupPin: '110001',
      deliveryPin: '400001',
      dimensionsCm: { length: 30, width: 20, height: 15 },
      divisor: 5000,
      actualWeightKg: 1.2,
      volumetricWeightKg: 1.8,
      chargeableWeightKg: 1.8,
      billingBasis: 'volumetric',
      paymentMode: 'prepaid',
      shippingPreference: 'domestic',
      comparisonSource: 'demonstration',
      courierResults: payload.courier_results,
      createdAt: '2026-12-11T18:30:00.000Z',
    });
    expect(mapHistoryRowToShipment(null)).toBeNull();
  });

  it('prevents guests from saving calculation records', async () => {
    const fromMock = vi.fn();
    const mockClient = { from: fromMock };

    const resNoUser = await saveShipmentCalculation(mockClient, null, {
      shipment: sampleShipment,
      couriers: DEMO_COURIER_RECORDS,
      clientCalculationId: 'calc-guest-1',
    });
    expect(resNoUser).toEqual({ record: null, created: false, skipped: true, error: null });
    expect(fromMock).not.toHaveBeenCalled();

    const resNoClient = await saveShipmentCalculation(null, sampleUser, {
      shipment: sampleShipment,
      couriers: DEMO_COURIER_RECORDS,
    });
    expect(resNoClient).toEqual({ record: null, created: false, skipped: true, error: null });
  });

  it('saves once and handles duplicate client_calculation_id (23505) and concurrent calls safely', async () => {
    const existingRow = {
      id: 'row-existing-1',
      user_id: 'user-uuid-123',
      client_calculation_id: 'calc-dup-1',
      pickup_pin: '110001',
      delivery_pin: '400001',
      created_at: '2026-12-11T18:00:00Z',
    };

    const insertSingleMock = vi.fn().mockResolvedValue({
      data: null,
      error: { code: '23505', message: 'duplicate key value violates unique constraint' },
    });
    const maybeSingleMock = vi.fn().mockResolvedValue({
      data: existingRow,
      error: null,
    });

    const mockClientDup = {
      from: vi.fn(() => ({
        insert: vi.fn(() => ({
          select: vi.fn(() => ({ single: insertSingleMock })),
        })),
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            eq: vi.fn(() => ({ maybeSingle: maybeSingleMock })),
          })),
        })),
      })),
    };

    const dupRes = await saveShipmentCalculation(mockClientDup, sampleUser, {
      shipment: sampleShipment,
      couriers: DEMO_COURIER_RECORDS,
      clientCalculationId: 'calc-dup-1',
    });

    expect(dupRes.created).toBe(false);
    expect(dupRes.duplicate).toBe(true);
    expect(dupRes.error).toBeNull();
    expect(dupRes.record).toEqual(existingRow);

    // Concurrent save coalescing check
    let resolveInsert;
    const delayedInsert = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveInsert = resolve;
        })
    );
    const mockClientConcurrent = {
      from: vi.fn(() => ({
        insert: vi.fn(() => ({
          select: vi.fn(() => ({ single: delayedInsert })),
        })),
      })),
    };

    const p1 = saveShipmentCalculation(mockClientConcurrent, sampleUser, {
      shipment: sampleShipment,
      couriers: DEMO_COURIER_RECORDS,
      clientCalculationId: 'calc-concurrent-1',
    });
    const p2 = saveShipmentCalculation(mockClientConcurrent, sampleUser, {
      shipment: sampleShipment,
      couriers: DEMO_COURIER_RECORDS,
      clientCalculationId: 'calc-concurrent-1',
    });

    resolveInsert({
      data: { id: 'row-new-1', created_at: '2026-12-11T18:10:00Z' },
      error: null,
    });
    const [r1, r2] = await Promise.all([p1, p2]);
    expect(delayedInsert).toHaveBeenCalledTimes(1);
    expect(r1.created).toBe(true);
    expect(r2).toEqual(r1);
  });

  it('scopes listShipmentCalculations and deleteShipmentCalculation by user ID', async () => {
    const listLimitMock = vi.fn().mockResolvedValue({
      data: [
        {
          id: 'row-1',
          user_id: 'user-uuid-123',
          pickup_pin: '110001',
          delivery_pin: '400001',
          created_at: '2026-12-11T18:00:00Z',
        },
      ],
      error: null,
    });
    const listOrderMock = vi.fn(() => ({ limit: listLimitMock }));
    const listEqMock = vi.fn(() => ({ order: listOrderMock }));

    const deleteMaybeSingleMock = vi.fn().mockResolvedValue({
      data: { id: 'row-1' },
      error: null,
    });
    const deleteSelectMock = vi.fn(() => ({ maybeSingle: deleteMaybeSingleMock }));
    const deleteUserEqMock = vi.fn(() => ({ select: deleteSelectMock }));
    const deleteIdEqMock = vi.fn(() => ({ eq: deleteUserEqMock }));

    const mockClient = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({ eq: listEqMock })),
        delete: vi.fn(() => ({ eq: deleteIdEqMock })),
      })),
    };

    const listed = await listShipmentCalculations(mockClient, 'user-uuid-123', { limit: 10 });
    expect(listEqMock).toHaveBeenCalledWith('user_id', 'user-uuid-123');
    expect(listOrderMock).toHaveBeenCalledWith('created_at', { ascending: false });
    expect(listLimitMock).toHaveBeenCalledWith(10);
    expect(listed.error).toBeNull();
    expect(listed.records).toHaveLength(1);
    expect(listed.records[0].created_at).toBe('2026-12-11T18:00:00.000Z');

    const deleted = await deleteShipmentCalculation(mockClient, 'user-uuid-123', 'row-1');
    expect(deleteIdEqMock).toHaveBeenCalledWith('id', 'row-1');
    expect(deleteUserEqMock).toHaveBeenCalledWith('user_id', 'user-uuid-123');
    expect(deleted).toEqual({ deleted: true, id: 'row-1', error: null });
  });

  it('handles RLS (42501), missing table (PGRST205/42P01), and network errors gracefully', async () => {
    const rlsClient = {
      from: vi.fn(() => ({
        insert: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn().mockResolvedValue({
              data: null,
              error: { code: '42501', message: 'permission denied for table shipment_calculations' },
            }),
          })),
        })),
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            order: vi.fn(() => ({
              limit: vi.fn().mockResolvedValue({
                data: null,
                error: { code: '42501', message: 'new row violates row-level security policy' },
              }),
            })),
          })),
        })),
        delete: vi.fn(() => ({
          eq: vi.fn(() => ({
            eq: vi.fn(() => ({
              select: vi.fn(() => ({
                maybeSingle: vi.fn().mockResolvedValue({
                  data: null,
                  error: { code: '42501', message: 'permission denied' },
                }),
              })),
            })),
          })),
        })),
      })),
    };

    const saveRls = await saveShipmentCalculation(rlsClient, sampleUser, {
      shipment: sampleShipment,
      couriers: DEMO_COURIER_RECORDS,
    });
    expect(saveRls.created).toBe(false);
    expect(saveRls.error).toContain('Permission denied');

    const listRls = await listShipmentCalculations(rlsClient, sampleUser.id);
    expect(listRls.records).toEqual([]);
    expect(listRls.error).toContain('Permission denied');

    const delRls = await deleteShipmentCalculation(rlsClient, sampleUser.id, 'row-1');
    expect(delRls.deleted).toBe(false);
    expect(delRls.error).toContain('Permission denied');

    const missingTableClient = {
      from: vi.fn(() => ({
        insert: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST205', message: 'Could not find the table public.shipment_calculations' },
            }),
          })),
        })),
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            order: vi.fn(() => ({
              limit: vi.fn().mockResolvedValue({
                data: null,
                error: { code: '42P01', message: 'relation "public.shipment_calculations" does not exist' },
              }),
            })),
          })),
        })),
        delete: vi.fn(() => ({
          eq: vi.fn(() => ({
            eq: vi.fn(() => ({
              select: vi.fn(() => ({
                maybeSingle: vi.fn().mockResolvedValue({
                  data: null,
                  error: { code: 'PGRST205', message: 'Could not find the table' },
                }),
              })),
            })),
          })),
        })),
      })),
    };

    expect(
      (
        await saveShipmentCalculation(missingTableClient, sampleUser, {
          shipment: sampleShipment,
          couriers: DEMO_COURIER_RECORDS,
        })
      ).tableMissing
    ).toBe(true);
    expect((await listShipmentCalculations(missingTableClient, sampleUser.id)).tableMissing).toBe(
      true
    );
    expect(
      (await deleteShipmentCalculation(missingTableClient, sampleUser.id, 'row-1')).tableMissing
    ).toBe(true);

    const networkClient = {
      from: vi.fn(() => ({
        insert: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn().mockRejectedValue(new Error('Failed to fetch')),
          })),
        })),
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            order: vi.fn(() => ({
              limit: vi.fn().mockRejectedValue(new Error('Failed to fetch')),
            })),
          })),
        })),
        delete: vi.fn(() => ({
          eq: vi.fn(() => ({
            eq: vi.fn(() => ({
              select: vi.fn(() => ({
                maybeSingle: vi.fn().mockRejectedValue(new Error('Failed to fetch')),
              })),
            })),
          })),
        })),
      })),
    };

    expect(
      (
        await saveShipmentCalculation(networkClient, sampleUser, {
          shipment: sampleShipment,
          couriers: DEMO_COURIER_RECORDS,
        })
      ).error
    ).toContain('Network error');
    expect((await listShipmentCalculations(networkClient, sampleUser.id)).error).toContain(
      'Network error'
    );
    expect(
      (await deleteShipmentCalculation(networkClient, sampleUser.id, 'row-1')).error
    ).toContain('Network error');
  });
});
