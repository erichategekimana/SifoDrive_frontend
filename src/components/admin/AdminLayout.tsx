import React, { useState, useEffect, Suspense } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { Sun, Moon, LogOut, Clock, Activity, Shield, GraduationCap } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useTranslation } from '../../context/I18nContext';
import { AdminSidebar } from './AdminSidebar';
import { Badge } from '../common/Badge';
import { Spinner } from '../common/Spinner';

const KigaliLiveClock: React.FC = React.memo(() => {
  const [timeStr, setTimeStr] = useState<string>(() =>
    new Date().toLocaleTimeString('en-US', {
      timeZone: 'Africa/Kigali',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeStr(
        new Date().toLocaleTimeString('en-US', {
          timeZone: 'Africa/Kigali',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
      );
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className="admin-topbar-secondary"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        padding: '6px 12px',
        borderRadius: 'var(--radius-full)',
        background: 'var(--bg-surface-elevated)',
        border: '1px solid var(--border-subtle)',
        fontSize: '0.78rem',
        fontWeight: 600,
        color: 'var(--text-secondary)',
      }}
      title="Kigali Time (CAT UTC+2)"
    >
      <Clock size={14} color="var(--primary-light)" />
      <span>{timeStr} CAT</span>
    </div>
  );
});

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { language, setLanguage } = useTranslation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-base)' }}>
      {/* Admin Top Header */}
      <header
        className="glass-panel admin-topbar"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 900,
          borderRadius: 0,
          borderTop: 'none',
          borderLeft: 'none',
          borderRight: 'none',
          padding: '12px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          width: '100%',
          maxWidth: '100vw',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
          <Link to={user?.isBoardReviewer() ? '/dashboard' : '/admin'} style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none', minWidth: 0 }} title="Sifo Drive - Sifo Group Ltd">
            <div
              style={{
                background: '#ffffff',
                padding: '3px 8px',
                borderRadius: '8px',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '36px',
                flexShrink: 0,
              }}
            >
              <img
                src="/sifo-group-logo.png"
                alt="Sifo Group Ltd"
                style={{
                  height: '28px',
                  width: 'auto',
                  maxWidth: '120px',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </div>
            <div className="admin-topbar-role-pill" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-sm)',
                  background: user?.isBoardReviewer()
                    ? 'rgba(13, 148, 136, 0.1)'
                    : user?.isTrainingAdmin()
                    ? 'rgba(2, 132, 199, 0.1)'
                    : 'rgba(239, 68, 68, 0.1)',
                  border: user?.isBoardReviewer()
                    ? '1px solid rgba(13, 148, 136, 0.25)'
                    : user?.isTrainingAdmin()
                    ? '1px solid rgba(2, 132, 199, 0.25)'
                    : '1px solid rgba(239, 68, 68, 0.25)',
                  color: user?.isBoardReviewer() ? '#0d9488' : user?.isTrainingAdmin() ? '#0284c7' : '#ef4444',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                  whiteSpace: 'nowrap',
                }}
              >
                {user?.isBoardReviewer() ? 'BOARD REVIEW' : user?.isTrainingAdmin() ? "INDIRERWE Y'AMASOMO" : 'ADMIN CONSOLE'}
              </span>
            </div>
          </Link>
        </div>

        {/* Status Center & User Actions */}
        <div className="admin-topbar-actions" style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
          {/* Live Clock (Kigali CAT) — isolated component to avoid re-rendering AdminLayout every second */}
          <KigaliLiveClock />

          {/* Backend API Status Indicator (hidden for Board Reviewer & mobile) */}
          {!user?.isBoardReviewer() && (
            <div
              className="admin-topbar-secondary"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: 'var(--radius-full)',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.78rem',
                color: 'var(--text-secondary)',
              }}
            >
              <Activity size={14} color="var(--success)" />
              <span>Backend: <strong style={{ color: 'var(--text-primary)' }}>/api/v1</strong></span>
            </div>
          )}

          {/* Language Toggle: Training Admin and Board Reviewer */}
          {(user?.isTrainingAdmin() || user?.isBoardReviewer()) && (
            <button
              onClick={() => setLanguage(language === 'rw' ? 'en' : 'rw')}
              style={{
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
                padding: '6px 10px',
                minWidth: '64px',
                justifyContent: 'center',
                cursor: 'pointer',
                color: 'var(--text-primary)',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '0.78rem',
                fontWeight: 700,
                flexShrink: 0,
                whiteSpace: 'nowrap',
              }}
              title={language === 'rw' ? 'Hindura mu Cyongereza (Switch to English)' : 'Hindura mu Kinyarwanda (Switch to Kinyarwanda)'}
            >
              <span style={{ whiteSpace: 'nowrap' }}>{language === 'rw' ? '🇷🇼 RW' : '🇬🇧 ENG'}</span>
            </button>
          )}

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            style={{
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)',
              padding: '8px',
              cursor: 'pointer',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
            title="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {/* Admin User Profile */}
          {user && (
            <div
              className="admin-topbar-profile"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '6px 12px',
                borderRadius: 'var(--radius-lg)',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '50%',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  flexShrink: 0,
                }}
              >
                {user?.isTrainingAdmin() ? <GraduationCap size={16} /> : <Shield size={16} />}
              </div>
              <div className="admin-topbar-profile-text" style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {user.fullName}
                </span>
                <Badge
                  variant={user?.isBoardReviewer() ? 'neutral' : user?.isTrainingAdmin() ? 'warning' : 'danger'}
                  style={{ fontSize: '0.65rem', padding: '1px 6px' }}
                >
                  {user?.isBoardReviewer() ? 'BOARD REVIEWER' : user?.isTrainingAdmin() ? "UMUYOBOZI W'AMASOMO" : 'SYSTEM ADMIN'}
                </Badge>
              </div>
              <button
                onClick={handleLogout}
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  padding: '4px',
                  marginLeft: '2px',
                }}
                title="Log Out"
              >
                <LogOut size={16} />
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Body */}
      <div className="app-shell-body" style={{ display: 'flex', flex: 1, minHeight: 'calc(100vh - 64px)' }}>
        <AdminSidebar />
        <main className="app-shell-main" style={{ flex: 1, padding: '32px 36px', overflowY: 'auto', background: 'var(--bg-base)', minWidth: 0 }}>
          <Suspense fallback={<div style={{ minHeight: '50vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spinner /></div>}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
};
