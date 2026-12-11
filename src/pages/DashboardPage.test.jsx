import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockUseAuth = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    Navigate: ({ to, state, replace }) => (
      <div
        data-testid="mock-navigate"
        data-to={to}
        data-from={state?.from || ''}
        data-replace={String(Boolean(replace))}
      />
    ),
  };
});

import ProtectedRoute from '../components/auth/ProtectedRoute';
import DashboardPage from './DashboardPage';
import ComparePage from './ComparePage';
import OverviewSummaryCards from '../components/dashboard/OverviewSummaryCards';
import DashboardPanels from '../components/dashboard/DashboardPanels';
import ShipmentHistorySection from '../components/dashboard/ShipmentHistorySection';
import { filterAndSortSavedCourierResults } from '../components/dashboard/shipmentHistoryUiHelpers';
import * as shipmentHistoryService from '../services/shipmentHistoryService';
import ProfileInfoSection, {
  getInitialProfileFormValues,
} from '../components/dashboard/ProfileInfoSection';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';

describe('ProtectedRoute and DashboardPage', () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
  });

  it('redirects unauthenticated users away from /dashboard to /login while preserving destination', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      profile: null,
      isAuthenticated: false,
      loading: false,
      authNotice: '',
      clearAuthNotice: vi.fn(),
      refreshProfile: vi.fn(),
      signOut: vi.fn(),
    });

    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/dashboard?view=overview']}>
        <Routes>
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(html).toContain('data-to="/login"');
    expect(html).toContain('data-from="/dashboard?view=overview"');
    expect(html).toContain('data-replace="true"');
    expect(html).not.toContain('Dashboard Overview');
  });

  it('renders loading state cleanly while auth session is hydrating', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      profile: null,
      isAuthenticated: false,
      loading: true,
      authNotice: '',
      clearAuthNotice: vi.fn(),
      refreshProfile: vi.fn(),
      signOut: vi.fn(),
    });

    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/dashboard']}>
        <ProtectedRoute>
          <DashboardPage />
        </ProtectedRoute>
      </MemoryRouter>
    );

    expect(html).toContain('Checking your session...');
  });

  it('renders DashboardPage with real Supabase profile fields and empty states for authenticated users', () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 'user-123',
        email: 'aarav@shipora.in',
        created_at: '2026-12-10T10:00:00Z',
        user_metadata: { full_name: 'Aarav Sharma', mobile: '9876543210' },
      },
      profile: {
        id: 'user-123',
        full_name: 'Aarav Sharma',
        email: 'aarav@shipora.in',
        phone: '9876543210',
        created_at: '2026-12-10T10:00:00Z',
      },
      isAuthenticated: true,
      loading: false,
      authNotice: '',
      clearAuthNotice: vi.fn(),
      refreshProfile: vi.fn(),
      signOut: vi.fn(),
    });

    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/dashboard']}>
        <ProtectedRoute>
          <DashboardPage />
        </ProtectedRoute>
      </MemoryRouter>
    );

    expect(html).toContain('Dashboard Overview');
    expect(html).toContain('Manage your shipping activity and compare courier rates.');
    expect(html).toContain('Total Shipments');
    expect(html).toContain('Rate Calculations');
    expect(html).toContain('Potential Savings');
    expect(html).toContain('Recent Shipments');
    expect(html).toContain('Courier Comparison');
    expect(html).toContain('Shipping Activity');
    expect(html).toContain('Aarav Sharma');
    expect(html).toContain('aarav@shipora.in');
    expect(html).toContain('9876543210');
    expect(html).toContain('Profiles Table Synced');
  });

  it('includes /dashboard links in Navbar and Footer when authenticated', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 'user-123', email: 'aarav@shipora.in' },
      profile: { id: 'user-123', full_name: 'Aarav Sharma', email: 'aarav@shipora.in' },
      isAuthenticated: true,
      loading: false,
      authNotice: '',
      clearAuthNotice: vi.fn(),
      refreshProfile: vi.fn(),
      signOut: vi.fn(),
    });

    const navHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/']}>
        <Navbar />
      </MemoryRouter>
    );
    const footerHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/']}>
        <Footer />
      </MemoryRouter>
    );

    expect(navHtml).toContain('href="/dashboard"');
    expect(footerHtml).toContain('href="/dashboard"');
  });

  it('renders Edit Profile mode with editable name/phone and strictly read-only email/created date', () => {
    const sampleProfile = {
      id: 'user-123',
      full_name: 'Aarav Sharma',
      email: 'aarav@shipora.in',
      phone: '9876543210',
      created_at: '2026-12-10T10:00:00Z',
    };

    const viewHtml = renderToStaticMarkup(
      <ProfileInfoSection
        user={{ id: 'user-123', email: 'aarav@shipora.in' }}
        profile={sampleProfile}
        onRefreshProfile={vi.fn()}
        onUpdateProfile={vi.fn()}
      />
    );
    expect(viewHtml).toContain('Edit Profile');
    expect(viewHtml).toContain('Aarav Sharma');

    const editHtml = renderToStaticMarkup(
      <ProfileInfoSection
        user={{ id: 'user-123', email: 'aarav@shipora.in' }}
        profile={sampleProfile}
        onRefreshProfile={vi.fn()}
        onUpdateProfile={vi.fn()}
        initialEditing
      />
    );
    expect(editHtml).toContain('name="fullName"');
    expect(editHtml).toContain('name="phone"');
    expect(editHtml).toContain('Save Changes');
    expect(editHtml).toContain('Cancel');
    expect(editHtml).toContain('Read-only');
    expect(editHtml).not.toContain('name="email"');
    expect(editHtml).not.toContain('name="createdAt"');

    // Cancellation restores original saved values without changing profile state
    expect(getInitialProfileFormValues(sampleProfile, null)).toEqual({
      fullName: 'Aarav Sharma',
      phone: '9876543210',
    });
  });

  const sampleHistoryRows = [
    {
      id: 'calc-row-1',
      user_id: 'user-123',
      pickup_pin: '110001',
      delivery_pin: '400001',
      actual_weight_kg: 1.2,
      length_cm: 28,
      width_cm: 22,
      height_cm: 15,
      volumetric_divisor: 5000,
      volumetric_weight_kg: 1.85,
      chargeable_weight_kg: 1.85,
      billing_basis: 'volumetric',
      payment_mode: 'prepaid',
      shipping_preference: 'express',
      comparison_source: 'demonstration',
      cheapest_price: 215.94,
      fastest_days: 1,
      created_at: '2026-12-11T10:30:00.000Z',
      courier_results: [
        {
          id: 'demo-courier-d',
          name: 'Demo Courier D',
          shippingMode: 'Express',
          serviceLabel: 'Illustrative Priority Next-Day',
          notes: 'Prepaid only • Illustrative priority tier (demonstration only)',
          isDemonstration: true,
          chargeableWeightKg: 1.85,
          effectivePaymentMode: 'prepaid',
          codSupported: false,
          availableForMode: true,
          minDays: 1,
          maxDays: 1,
          avgDays: 1,
          recommendedRank: 1,
          valueScore: 243.94,
          totalCost: 215.94,
          totalPrice: 215.94,
          breakdown: {
            baseShippingCharge: 165,
            fuelSurcharge: 18,
            fuelSurchargePct: 0.12,
            codCharge: 0,
            otherSurcharges: 0,
            gstAmount: 32.94,
            gstPct: 0.18,
            totalCost: 215.94,
          },
          badges: ['CHEAPEST', 'FASTEST', 'BEST VALUE'],
        },
      ],
    },
  ];

  it('displays actual calculation count in OverviewSummaryCards and recent items in DashboardPanels', () => {
    const cardsHtml = renderToStaticMarkup(
      <MemoryRouter>
        <OverviewSummaryCards totalShipments={0} rateCalculations={4} onSelectShipmentsTab={vi.fn()} />
      </MemoryRouter>
    );
    expect(cardsHtml).toContain('Rate Calculations');
    expect(cardsHtml).toContain('>4<');
    expect(cardsHtml).toContain('Saved in account');
    // Total Shipments remains honest 0 and Potential Savings stays Unavailable
    expect(cardsHtml).toContain('>0<');
    expect(cardsHtml).toContain('Unavailable');

    const panelsHtml = renderToStaticMarkup(
      <MemoryRouter>
        <DashboardPanels
          calculations={sampleHistoryRows}
          onViewAll={vi.fn()}
          onReopenCalculation={vi.fn()}
        />
      </MemoryRouter>
    );
    expect(panelsHtml).toContain('110001');
    expect(panelsHtml).toContain('400001');
    expect(panelsHtml).toContain('1.85 kg');
    expect(panelsHtml).toContain('Prepaid');
    expect(panelsHtml).toContain('View All');
    expect(panelsHtml).toContain('Reopen');
  });

  it('renders ShipmentHistorySection loading, empty, error, populated, and delete error states', () => {
    const loadingHtml = renderToStaticMarkup(
      <MemoryRouter>
        <ShipmentHistorySection isLoading onBackToOverview={vi.fn()} />
      </MemoryRouter>
    );
    expect(loadingHtml).toContain('Loading your saved shipment calculations...');

    const emptyHtml = renderToStaticMarkup(
      <MemoryRouter>
        <ShipmentHistorySection calculations={[]} onBackToOverview={vi.fn()} />
      </MemoryRouter>
    );
    expect(emptyHtml).toContain('No Saved Calculations Yet');
    expect(emptyHtml).toContain('Open Rate Calculator');

    const errorHtml = renderToStaticMarkup(
      <MemoryRouter>
        <ShipmentHistorySection
          calculations={[]}
          error="Permission denied while accessing shipment calculation history."
          onRefresh={vi.fn()}
          onBackToOverview={vi.fn()}
        />
      </MemoryRouter>
    );
    expect(errorHtml).toContain('Unable to load saved calculations');
    expect(errorHtml).toContain('Permission denied');
    expect(errorHtml).toContain('Try Again');

    const populatedHtml = renderToStaticMarkup(
      <MemoryRouter>
        <ShipmentHistorySection
          calculations={sampleHistoryRows}
          deleteError="Network error while deleting."
          onViewComparison={vi.fn()}
          onEditInputs={vi.fn()}
          onDeleteCalculation={vi.fn()}
          onBackToOverview={vi.fn()}
        />
      </MemoryRouter>
    );
    expect(populatedHtml).toContain('110001');
    expect(populatedHtml).toContain('400001');
    expect(populatedHtml).toContain('1.2 kg');
    expect(populatedHtml).toContain('1.85 kg');
    expect(populatedHtml).toContain('Volumetric');
    expect(populatedHtml).toContain('28×22×15 cm');
    expect(populatedHtml).toContain('Prepaid');
    expect(populatedHtml).toContain('Express Delivery');
    expect(populatedHtml).toContain('Demonstration');
    expect(populatedHtml).toContain('View Comparison');
    expect(populatedHtml).toContain('Edit Inputs');
    expect(populatedHtml).toContain('Delete');
    expect(populatedHtml).toContain('Network error while deleting.');
  });

  it('reopens saved shipment results and edit-inputs on ComparePage without triggering a new save', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 'user-123', email: 'aarav@shipora.in' },
      profile: { id: 'user-123', full_name: 'Aarav Sharma', email: 'aarav@shipora.in' },
      isAuthenticated: true,
      loading: false,
      authNotice: '',
      clearAuthNotice: vi.fn(),
      refreshProfile: vi.fn(),
      signOut: vi.fn(),
    });

    const saveSpy = vi.spyOn(shipmentHistoryService, 'saveShipmentCalculation');
    const mapped = shipmentHistoryService.mapHistoryRowToShipment(sampleHistoryRows[0]);

    // 1. Reopen View Comparison restores saved courier results cleanly
    const reopenHtml = renderToStaticMarkup(
      <MemoryRouter
        initialEntries={[
          {
            pathname: '/compare',
            search: '?service=express',
            state: {
              shipment: mapped,
              savedCourierResults: mapped.courierResults,
              fromHistory: true,
            },
          },
        ]}
      >
        <ComparePage />
      </MemoryRouter>
    );
    expect(reopenHtml).toContain('Demo Courier D');
    expect(reopenHtml).toContain('110001');
    expect(reopenHtml).toContain('400001');
    expect(saveSpy).not.toHaveBeenCalled();

    // 2. Edit Inputs opens pre-populated calculator without duplicating history
    const editInputsHtml = renderToStaticMarkup(
      <MemoryRouter
        initialEntries={[
          {
            pathname: '/compare',
            search: '?service=express',
            state: {
              openCalculator: true,
              shipment: mapped,
              fromHistory: true,
            },
          },
        ]}
      >
        <ComparePage />
      </MemoryRouter>
    );
    expect(editInputsHtml).toContain('value="110001"');
    expect(editInputsHtml).toContain('value="400001"');
    expect(editInputsHtml).toContain('value="1.2"');
    expect(editInputsHtml).toContain('COMPARE SHIPPING RATES');
    expect(saveSpy).not.toHaveBeenCalled();

    // 3. Filtering/sorting restored courier results preserves saved prices cleanly
    const sorted = filterAndSortSavedCourierResults(mapped.courierResults, 'cheapest', {
      maxPrice: 300,
    });
    expect(sorted.results).toHaveLength(1);
    expect(sorted.results[0].totalCost).toBe(215.94);

    saveSpy.mockRestore();
  });
});
