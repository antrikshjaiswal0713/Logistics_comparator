import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';
import {
  deleteShipmentCalculation,
  listShipmentCalculations,
  mapHistoryRowToShipment,
} from '../services/shipmentHistoryService';
import DashboardNavbar from '../components/dashboard/DashboardNavbar';
import OverviewSummaryCards from '../components/dashboard/OverviewSummaryCards';
import DashboardPanels from '../components/dashboard/DashboardPanels';
import ProfileInfoSection from '../components/dashboard/ProfileInfoSection';
import ShipmentHistorySection from '../components/dashboard/ShipmentHistorySection';
import Footer from '../components/layout/Footer';

export default function DashboardPage() {
  const navigate = useNavigate();
  const {
    user,
    profile,
    signOut,
    refreshProfile,
    updateProfile,
    authNotice,
    clearAuthNotice,
  } = useAuth();

  const [activeTab, setActiveTab] = useState('overview');
  const [isRefreshingProfile, setIsRefreshingProfile] = useState(false);

  const [calculations, setCalculations] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(Boolean(user?.id && supabase));
  const [historyError, setHistoryError] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [deleteError, setDeleteError] = useState('');

  const loadCalculations = useCallback(async () => {
    if (!supabase || !user?.id) {
      setCalculations([]);
      setIsLoadingHistory(false);
      return;
    }

    setIsLoadingHistory(true);
    setHistoryError('');
    const res = await listShipmentCalculations(supabase, user.id, { limit: 50 });
    setIsLoadingHistory(false);

    if (res.error) {
      setHistoryError(res.error);
    } else {
      setCalculations(res.records || []);
    }
  }, [user?.id]);

  useEffect(() => {
    loadCalculations();
  }, [loadCalculations]);

  const handleRefreshProfile = async () => {
    setIsRefreshingProfile(true);
    await refreshProfile();
    setIsRefreshingProfile(false);
  };

  const handleViewComparison = (row) => {
    const mapped = mapHistoryRowToShipment(row);
    if (!mapped) return;

    try {
      sessionStorage.setItem('shipora_last_shipment', JSON.stringify(mapped));
    } catch {
      // ignore storage errors
    }

    navigate(`/compare?service=${mapped.shippingPreference || 'domestic'}`, {
      state: {
        shipment: mapped,
        savedCourierResults: mapped.courierResults,
        fromHistory: true,
      },
    });
  };

  const handleEditInputs = (row) => {
    const mapped = mapHistoryRowToShipment(row);
    if (!mapped) return;

    navigate(`/compare?service=${mapped.shippingPreference || 'domestic'}`, {
      state: {
        openCalculator: true,
        shipment: mapped,
        fromHistory: true,
      },
    });
  };

  const handleDeleteCalculation = async (calculationId) => {
    if (!supabase || !user?.id || !calculationId) return;
    setDeletingId(calculationId);
    setDeleteError('');

    const res = await deleteShipmentCalculation(supabase, user.id, calculationId);
    setDeletingId('');

    if (res.error) {
      setDeleteError(res.error);
      return;
    }

    if (res.deleted) {
      setCalculations((prev) => prev.filter((item) => item.id !== calculationId));
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F1F5F9] text-[#101C2C]">
      <DashboardNavbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={user}
        profile={profile}
        onLogout={signOut}
        onRefreshProfile={handleRefreshProfile}
        isRefreshingProfile={isRefreshingProfile}
        authNotice={authNotice}
        onClearAuthNotice={clearAuthNotice}
      />

      <main className="mx-auto w-full max-w-7xl xl:max-w-[1400px] flex-1 px-4 py-5 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        {/* Top Heading + Primary Action Row */}
        <div className="mb-5 flex flex-col justify-between gap-3 sm:mb-8 sm:flex-row sm:items-center sm:gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-[26px] font-extrabold leading-tight tracking-tight text-[#101C2C] sm:text-3xl lg:text-4xl">
              Dashboard Overview
            </h1>
            <p className="mt-1 text-sm font-medium leading-snug text-slate-600 sm:mt-1.5 sm:text-base">
              Manage your shipping activity and compare courier rates.
            </p>
          </div>

          <Link
            to="/compare"
            className="shipora-btn-primary inline-flex w-full max-w-xs shrink-0 items-center justify-center gap-2 self-start rounded-full bg-[#101C2C] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#17263B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 sm:w-auto sm:max-w-none sm:self-auto sm:px-6 sm:py-3"
          >
            <Plus className="h-4 w-4 text-[#20C997]" aria-hidden="true" />
            New Rate Comparison
          </Link>
        </div>

        {activeTab === 'overview' && (
          <>
            <OverviewSummaryCards
              totalShipments={0}
              rateCalculations={calculations.length}
              onSelectShipmentsTab={() => setActiveTab('shipments')}
            />
            <DashboardPanels
              calculations={calculations}
              isLoadingHistory={isLoadingHistory}
              historyError={historyError}
              onViewAll={() => setActiveTab('shipments')}
              onReopenCalculation={handleViewComparison}
            />
            <ProfileInfoSection
              user={user}
              profile={profile}
              onRefreshProfile={handleRefreshProfile}
              onUpdateProfile={updateProfile}
              isRefreshing={isRefreshingProfile}
            />
          </>
        )}

        {activeTab === 'shipments' && (
          <ShipmentHistorySection
            calculations={calculations}
            isLoading={isLoadingHistory}
            error={historyError}
            deletingId={deletingId}
            deleteError={deleteError}
            onRefresh={loadCalculations}
            onViewComparison={handleViewComparison}
            onEditInputs={handleEditInputs}
            onDeleteCalculation={handleDeleteCalculation}
            onBackToOverview={() => setActiveTab('overview')}
          />
        )}

        {activeTab === 'profile' && (
          <div className="space-y-4 sm:space-y-6">
            <ProfileInfoSection
              user={user}
              profile={profile}
              onRefreshProfile={handleRefreshProfile}
              onUpdateProfile={updateProfile}
              isRefreshing={isRefreshingProfile}
            />

            <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-7">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3.5">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#101C2C] text-[#20C997]">
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#101C2C]">
                      Account Settings &amp; Saved Addresses
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-slate-500">
                      Profile editing and saved pickup PIN codes will be added in an upcoming
                      update.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('overview')}
                  className="shipora-btn-secondary inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#101C2C] hover:border-[#2563EB] hover:text-[#2563EB] sm:self-auto cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Back to Overview
                </button>
              </div>
            </section>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
