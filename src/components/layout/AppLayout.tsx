import React, { Suspense, lazy } from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { Spinner } from '../common/Spinner';

const CanvasLayout = lazy(() =>
  import('../canvas/CanvasLayout').then((m) => ({ default: m.CanvasLayout }))
);
const AdminLayout = lazy(() =>
  import('../admin/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);

const ShellFallback = (
  <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <Spinner />
  </div>
);

export const AppLayout: React.FC = () => {
  const { user } = useAuth();

  // If user is Student, Guest, or Tutor, render the pure Canvas LMS architecture
  if (user?.isStudent() || user?.isGuest() || user?.isTutor()) {
    return (
      <Suspense fallback={ShellFallback}>
        <CanvasLayout />
      </Suspense>
    );
  }

  // Board Reviewers use the clean internal AdminLayout shell (no public navbar)
  if (user?.isBoardReviewer()) {
    return (
      <Suspense fallback={ShellFallback}>
        <AdminLayout />
      </Suspense>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: 'var(--bg-base)' }}>
      <Navbar />
      <div className="app-shell-body" style={{ display: 'flex', flex: 1 }}>
        <Sidebar />
        <main className="app-shell-main" style={{ flex: 1, padding: '32px', overflowY: 'auto', minWidth: 0 }}>
          <Suspense fallback={ShellFallback}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
};

