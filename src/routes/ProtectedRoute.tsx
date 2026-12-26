import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Spinner } from '../components/common/Spinner';
import { ConsentModal } from '../components/legal/ConsentModal';

const PRE_ACTIVE_ALLOWED_PATHS = ['/dashboard', '/account', '/profile', '/help'];

export const ProtectedRoute: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Spinner message="Authenticating session..." />
      </div>
    );
  }

  if (!isAuthenticated || !user || (user.status && user.status !== 'ACTIVE')) {
    return <Navigate to="/login" replace />;
  }

  // Enforce payment & cohort-start gate across all protected learning routes
  if (user.isUnpaidStudent() || user.isUpcomingCohortStudent()) {
    const isAllowed = PRE_ACTIVE_ALLOWED_PATHS.some(
      (p) => location.pathname === p || location.pathname.startsWith(`${p}/`)
    );
    if (!isAllowed) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return (
    <>
      <ConsentModal />
      <Outlet />
    </>
  );
};
