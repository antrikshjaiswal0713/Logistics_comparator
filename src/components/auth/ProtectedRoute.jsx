import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Navbar from '../layout/Navbar';
import Footer from '../layout/Footer';

/**
 * Restricts private routes (such as /dashboard) to authenticated users.
 * Reuses GuestOnlyRoute's session-loading screen so initial auth hydration never flickers,
 * and preserves the requested destination in location state for post-login redirect.
 */
export default function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-[#101C2C] text-white">
        <Navbar />
        <main className="flex flex-1 items-center justify-center px-4 pt-28 pb-16">
          <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-[#17263B] px-5 py-3.5 text-sm font-semibold text-slate-200">
            <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" aria-hidden="true" />
            Checking your session...
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!isAuthenticated) {
    const requestedDestination = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to="/login" state={{ from: requestedDestination }} replace />;
  }

  return children;
}
