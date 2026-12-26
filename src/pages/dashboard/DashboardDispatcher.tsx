import React, { Suspense } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { lazyLoad } from '../../routes/lazyLoad';
import { RouteLoadingFallback } from '../../components/common/RouteLoadingFallback';

const StudentCanvasDashboard = lazyLoad(() => import('./StudentCanvasDashboard'), 'StudentCanvasDashboard');
const GuestDashboard = lazyLoad(() => import('./GuestDashboard'), 'GuestDashboard');
const TutorDashboard = lazyLoad(() => import('./TutorDashboard'), 'TutorDashboard');
const EnterpriseDashboard = lazyLoad(() => import('./EnterpriseDashboard'), 'EnterpriseDashboard');
const BoardReviewerDashboard = lazyLoad(() => import('./BoardReviewerDashboard'), 'BoardReviewerDashboard');
const AgentDashboard = lazyLoad(() => import('./AgentDashboard'), 'AgentDashboard');

export const DashboardDispatcher: React.FC = () => {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Administrators & finance officers have their dedicated console
  if (user.isSystemAdmin() || user.isTrainingAdmin() || user.role === 'FINANCE_OFFICER') {
    return <Navigate to="/admin" replace />;
  }

  // Dynamic dispatch based on verified platform role (only the active role's chunk is downloaded)
  let dashboard: React.ReactNode;
  switch (user.role) {
    case 'STUDENT':
      dashboard = <StudentCanvasDashboard />;
      break;
    case 'GUEST':
      dashboard = <GuestDashboard />;
      break;
    case 'TUTOR':
      dashboard = <TutorDashboard />;
      break;
    case 'ENTERPRISE_ADMIN':
      dashboard = <EnterpriseDashboard />;
      break;
    case 'BOARD_REVIEWER':
      dashboard = <BoardReviewerDashboard />;
      break;
    case 'AGENT':
      dashboard = <AgentDashboard />;
      break;
    default:
      dashboard = <StudentCanvasDashboard />;
      break;
  }

  return <Suspense fallback={<RouteLoadingFallback />}>{dashboard}</Suspense>;
};
