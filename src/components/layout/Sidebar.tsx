import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, BookOpen, Compass, Video, Calendar, UserCheck, Award, Shield, LifeBuoy } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../context/I18nContext';

export const Sidebar: React.FC = () => {
  const { user } = useAuth();
  const { t } = useTranslation();

  const isBoardReviewer = user?.isBoardReviewer();
  const isAgent = user?.isAgent();

  const navItems = isBoardReviewer
    ? [
        { to: '/dashboard', label: t('dashboard.reviewer.navReview') || 'Review', icon: <Award size={18} /> },
        { to: '/help', label: t('canvas.help') || 'Support', icon: <LifeBuoy size={18} /> },
        { to: '/profile', label: t('nav.myProfile'), icon: <UserCheck size={18} /> },
      ]
    : isAgent
    ? [
        { to: '/dashboard', label: t('nav.overview'), icon: <LayoutDashboard size={18} /> },
        { to: '/help', label: t('canvas.help') || 'Support', icon: <LifeBuoy size={18} /> },
        { to: '/profile', label: t('nav.myProfile'), icon: <UserCheck size={18} /> },
      ]
    : [
        { to: '/dashboard', label: t('nav.overview'), icon: <LayoutDashboard size={18} /> },
        ...(user?.isTutor()
          ? [{ to: '/tutor', label: 'Cohort LMS Studio', icon: <BookOpen size={18} /> }]
          : []),
        ...(user?.isEnterpriseAdmin()
          ? [{ to: '/enterprise', label: 'School Lab Hub', icon: <Shield size={18} /> }]
          : []),
        { to: '/courses', label: t('nav.courses'), icon: <BookOpen size={18} /> },
        { to: '/road-signs', label: t('nav.roadSigns'), icon: <Compass size={18} /> },
        { to: '/live-classes', label: t('nav.liveClasses'), icon: <Video size={18} /> },
        { to: '/booking', label: t('nav.booking'), icon: <Calendar size={18} /> },
        { to: '/help', label: t('canvas.help') || 'Support', icon: <LifeBuoy size={18} /> },
        { to: '/profile', label: t('nav.myProfile'), icon: <UserCheck size={18} /> },
        ...(user?.isSystemAdmin()
          ? [{ to: '/admin', label: 'Admin Console', icon: <Shield size={18} color="#ef4444" /> }]
          : []),
        ...(user?.isTrainingAdmin()
          ? [{ to: '/admin', label: 'Training Console', icon: <Shield size={18} color="#f59e0b" /> }]
          : []),
      ];

  return (
    <aside
      className="glass-panel app-shell-sidebar"
      style={{
        width: '260px',
        minHeight: 'calc(100vh - 65px)',
        borderTop: 'none',
        borderBottom: 'none',
        borderLeft: 'none',
        borderRadius: 0,
        padding: '24px 16px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div style={{ padding: '0 12px 12px 12px', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {t('nav.portalMenu') || 'Sifo Drive'}
        </div>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '10px 14px',
              borderRadius: 'var(--radius-lg)',
              fontSize: '0.9rem',
              fontWeight: 500,
              textDecoration: 'none',
              color: isActive ? '#ffffff' : 'var(--text-secondary)',
              background: isActive ? 'linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%)' : 'transparent',
              boxShadow: isActive ? '0 4px 12px var(--primary-glow)' : 'none',
              transition: 'all var(--transition-fast)',
            })}
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};
