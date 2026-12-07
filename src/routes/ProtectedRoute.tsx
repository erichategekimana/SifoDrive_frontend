import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Spinner } from '../components/common/Spinner';
import { ConsentModal } from '../components/legal/ConsentModal';

export const ProtectedRoute: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();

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

  return (
    <>
      <ConsentModal />
      <Outlet />
    </>
  );
};
