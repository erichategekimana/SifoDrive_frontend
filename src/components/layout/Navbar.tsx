import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Home,
  Sun,
  Moon,
  LogIn,
  LogOut,
  Shield,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useTranslation } from '../../context/I18nContext';
import { Badge } from '../common/Badge';
import { usePublicNavigation } from '../../hooks/usePublicNavigation';
import type { PublicNavTabConfig } from '../../features/settings/types';
import { trackPublicPageView, trackPublicInteraction } from '../../core/utils/publicAnalytics';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t, language, setLanguage } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { visibleTabs } = usePublicNavigation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    trackPublicPageView(location.pathname, language);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const toggleLanguage = () => {
    setLanguage(language === 'rw' ? 'en' : 'rw');
  };

  const isNavActive = (path: string) => {
    return location.pathname.startsWith(path);
  };

  const isTabActive = (tab: PublicNavTabConfig) => {
    if (tab.path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(tab.path);
  };

  const getTabLabel = (tab: PublicNavTabConfig) => {
    if (tab.id === 'home') return t('nav.home');
    if (tab.id === 'service_concierge') return t('nav.serviceConcierge');
    if (tab.id === 'school_program') return t('nav.schoolProgram');
    if (tab.id === 'newsroom') return t('nav.newsroom');
    if (tab.id === 'partner') return t('nav.partnerWithUs');
    if (tab.id === 'contact') return t('nav.contact');
    return language === 'rw' ? tab.labelKinyarwanda || tab.label : tab.label;
  };

  const getTabIcon = (tabId: string) => {
    if (tabId === 'home') {
      return <Home size={15} style={{ flexShrink: 0 }} />;
    }
    return null;
  };

  return (
    <>
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 900,
        borderRadius: 0,
        borderTop: 'none',
        borderLeft: 'none',
        borderRight: 'none',
        height: '68px',
        minHeight: '68px',
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        padding: '0 clamp(12px, 3vw, 24px)',
        background: theme === 'light' ? 'rgba(255, 255, 255, 0.94)' : 'rgba(11, 15, 23, 0.60)',
        borderBottom: theme === 'light' ? '1px solid rgba(0, 0, 0, 0.08)' : '1px solid rgba(255, 255, 255, 0.08)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        boxShadow: theme === 'light' ? '0 1px 4px rgba(0, 0, 0, 0.04)' : '0 1px 4px rgba(0, 0, 0, 0.3)',
        transition: 'background var(--transition-normal), border-color var(--transition-normal)',
      }}
    >
      <style>{`
        .sifo-nav-desktop-links { display: flex; }
        .sifo-nav-desktop-console { display: flex; }
        .sifo-nav-mobile-toggle { display: none; }
        .sifo-nav-user-name { max-width: 160px; overflow: hidden; text-overflow: ellipsis; }
        @media (max-width: 960px) {
          .sifo-nav-desktop-links { display: none !important; }
          .sifo-nav-desktop-console { display: none !important; }
          .sifo-nav-mobile-toggle { display: inline-flex !important; }
          .sifo-nav-user-name { max-width: 90px; }
        }
        @media (max-width: 520px) {
          .sifo-nav-logo-box { height: 32px !important; padding: 2px 6px !important; }
          .sifo-nav-logo-img { height: 24px !important; max-width: 84px !important; }
          .sifo-nav-lang-btn { min-width: auto !important; padding: 5px 8px !important; font-size: 0.78rem !important; }
          .sifo-nav-theme-btn { padding: 6px !important; }
          .sifo-nav-profile-link { padding: 4px 6px !important; gap: 0 !important; }
          .sifo-nav-user-meta { display: none !important; }
          .sifo-nav-login-btn { padding: 5px 10px !important; font-size: 0.78rem !important; }
        }
      `}</style>
      <div
        style={{
          width: '100%',
          maxWidth: '1280px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 'clamp(8px, 2vw, 16px)',
          minWidth: 0,
        }}
      >
        {/* Left: Mobile Menu Toggle + Brand Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
          <button
            type="button"
            className="sifo-nav-mobile-toggle"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            style={{
              background: theme === 'light' ? '#ffffff' : 'var(--bg-surface-elevated)',
              border: theme === 'light' ? '1px solid rgba(226, 232, 240, 0.95)' : '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)',
              padding: '8px',
              cursor: 'pointer',
              color: 'var(--text-primary)',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

          <Link
            to="/"
            style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none', flexShrink: 0 }}
            title="Sifo Drive - Sifo Group Ltd"
          >
            <div
              className="sifo-nav-logo-box"
              style={{
                background: '#ffffff',
                padding: '3px 8px',
                borderRadius: '8px',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '38px',
              }}
            >
              <img
                className="sifo-nav-logo-img"
                src="/sifo-group-logo.png"
                alt="Sifo Group Ltd"
                style={{
                  height: '30px',
                  width: 'auto',
                  maxWidth: '130px',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </div>
          </Link>
        </div>

        {/* Dynamic Public Navigation Links (Can be toggled On/Off by Admin) */}
        <nav className="nav-track sifo-nav-desktop-links">
          {visibleTabs.map((tab) => {
            const active = isTabActive(tab);
            return (
              <Link
                key={tab.id}
                to={tab.path}
                onClick={() => trackPublicInteraction(tab.label || tab.id, 'TAB_CLICK', language)}
                className={`nav-btn ${active ? 'active' : ''}`}
                title={tab.description}
              >
                {getTabIcon(tab.id)}
                <span>{getTabLabel(tab)}</span>
              </Link>
            );
          })}
        </nav>

        {/* Actions, Language Selector & Profile */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 'clamp(6px, 1.5vw, 12px)', flexShrink: 0 }}>
          {/* Language Switcher Pill */}
          <button
            className="sifo-nav-lang-btn"
            onClick={toggleLanguage}
            style={{
              background: theme === 'light' ? '#ffffff' : 'var(--bg-surface-elevated)',
              border: theme === 'light' ? '1px solid rgba(226, 232, 240, 0.95)' : '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-full)',
              padding: '6px 10px',
              minWidth: '70px',
              justifyContent: 'center',
              cursor: 'pointer',
              color: 'var(--text-primary)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.85rem',
              fontWeight: 500,
              flexShrink: 0,
              whiteSpace: 'nowrap',
              boxShadow: theme === 'light' ? '0 1px 2px rgba(0, 0, 0, 0.04)' : 'none',
              transition: 'all var(--transition-fast)',
            }}
            title={language === 'rw' ? 'Switch to English' : 'Hindura mu Kinyarwanda'}
          >
            <span style={{ whiteSpace: 'nowrap' }}>{language === 'rw' ? '🇷🇼 RW' : '🇬🇧 ENG'}</span>
          </button>

          {/* Theme Toggle */}
          <button
            className="sifo-nav-theme-btn"
            onClick={toggleTheme}
            style={{
              background: theme === 'light' ? '#ffffff' : 'var(--bg-surface-elevated)',
              border: theme === 'light' ? '1px solid rgba(226, 232, 240, 0.95)' : '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)',
              padding: '8px',
              cursor: 'pointer',
              color: theme === 'light' ? 'var(--text-primary)' : 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: theme === 'light' ? '0 1px 2px rgba(0, 0, 0, 0.04)' : 'none',
              transition: 'all var(--transition-fast)',
            }}
            title="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={18} style={{ flexShrink: 0 }} /> : <Moon size={18} style={{ flexShrink: 0 }} />}
          </button>

          {isAuthenticated && user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 'clamp(6px, 1.5vw, 12px)', flexShrink: 0 }}>
              {user.isSystemAdmin() && (
                <Link
                  to="/admin"
                  className="btn btn-secondary btn-sm sifo-nav-desktop-console"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    borderColor: 'rgba(239, 68, 68, 0.4)',
                    color: theme === 'light' ? '#dc2626' : '#f87171',
                    background: 'rgba(239, 68, 68, 0.08)',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  <Shield size={14} style={{ flexShrink: 0 }} />
                  <span>Admin Console</span>
                </Link>
              )}
              {user.isTrainingAdmin() && (
                <Link
                  to="/admin"
                  className="btn btn-secondary btn-sm sifo-nav-desktop-console"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    borderColor: 'rgba(245, 158, 11, 0.4)',
                    color: theme === 'light' ? '#b45309' : '#f59e0b',
                    background: 'rgba(245, 158, 11, 0.08)',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  <Shield size={14} style={{ flexShrink: 0 }} />
                  <span>Training Console</span>
                </Link>
              )}
              <Link
                to="/dashboard"
                className="sifo-nav-profile-link"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: isNavActive('/dashboard')
                    ? theme === 'light'
                      ? '#0284c7'
                      : 'rgba(255, 255, 255, 0.15)'
                    : theme === 'light'
                    ? '#ffffff'
                    : 'var(--bg-surface-elevated)',
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-lg)',
                  border: isNavActive('/dashboard')
                    ? theme === 'light'
                      ? '1px solid #0284c7'
                      : '1px solid rgba(255, 255, 255, 0.25)'
                    : theme === 'light'
                    ? '1px solid rgba(226, 232, 240, 0.95)'
                    : '1px solid var(--border-subtle)',
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  boxShadow: isNavActive('/dashboard')
                    ? theme === 'light'
                      ? '0 2px 6px rgba(2, 132, 199, 0.25)'
                      : '0 3px 8px rgba(0, 0, 0, 0.28)'
                    : theme === 'light'
                    ? '0 1px 2px rgba(0, 0, 0, 0.04)'
                    : 'none',
                  transition: 'all var(--transition-fast)',
                }}
              >
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    background: 'var(--primary-glow)',
                    color: 'var(--primary-light)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    overflow: 'hidden',
                    flexShrink: 0,
                  }}
                >
                  {user.profilePhoto ? (
                    <img
                      src={user.profilePhoto}
                      alt={user.fullName}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    user.getInitials()
                  )}
                </div>
                <div className="sifo-nav-user-meta" style={{ display: 'flex', flexDirection: 'column', whiteSpace: 'nowrap' }}>
                  <span className="sifo-nav-user-name" style={{ fontSize: '0.85rem', fontWeight: 600, color: isNavActive('/dashboard') ? '#ffffff' : 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                    {user.fullName}
                  </span>
                  <Badge variant={user.isStudent() ? 'success' : 'neutral'} style={{ fontSize: '0.65rem', padding: '1px 6px', whiteSpace: 'nowrap' }}>
                    {user.isStudent() ? t('roles.student') : user.isGuest() ? t('roles.guest') : user.getRoleDisplay()}
                  </Badge>
                </div>
              </Link>
              <button
                onClick={handleLogout}
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-secondary)',
                  display: 'flex',
                  padding: '6px',
                  flexShrink: 0,
                }}
                title={t('nav.logout')}
              >
                <LogOut size={18} style={{ flexShrink: 0 }} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
              <Link
                to="/login"
                className={`nav-btn sifo-nav-login-btn ${location.pathname === '/login' ? 'active' : ''}`}
                style={{ fontSize: '0.82rem', padding: '6px 12px' }}
              >
                <LogIn size={15} />
                <span>{t('nav.login')}</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>

      {/* Mobile Slide-In Backdrop */}
      <div
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden={!mobileMenuOpen}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 998,
          background: 'rgba(15, 23, 42, 0.52)',
          backdropFilter: 'blur(3px)',
          opacity: mobileMenuOpen ? 1 : 0,
          pointerEvents: mobileMenuOpen ? 'auto' : 'none',
          transition: 'opacity 0.25s ease',
        }}
      />

      {/* Mobile Slide-In Drawer (slides in from left) */}
      <aside
        aria-label="Mobile navigation"
        aria-hidden={!mobileMenuOpen}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          width: 'min(300px, 82vw)',
          zIndex: 999,
          background: theme === 'light' ? '#ffffff' : '#0f172a',
          borderRight: theme === 'light' ? '1px solid rgba(226, 232, 240, 0.95)' : '1px solid rgba(255, 255, 255, 0.1)',
          boxShadow: theme === 'light' ? '8px 0 32px rgba(15, 23, 42, 0.14)' : '8px 0 32px rgba(0, 0, 0, 0.6)',
          transform: mobileMenuOpen ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
          display: 'flex',
          flexDirection: 'column',
          padding: '16px',
          gap: '6px',
          overflowY: 'auto',
          visibility: mobileMenuOpen ? 'visible' : 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingBottom: '12px',
            marginBottom: '6px',
            borderBottom: theme === 'light' ? '1px solid rgba(226, 232, 240, 0.9)' : '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              padding: '3px 8px',
              borderRadius: '8px',
              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.1)',
              display: 'flex',
              alignItems: 'center',
              height: '34px',
            }}
          >
            <img
              src="/sifo-group-logo.png"
              alt="Sifo Group Ltd"
              style={{ height: '26px', width: 'auto', maxWidth: '115px', objectFit: 'contain', display: 'block' }}
            />
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            style={{
              background: theme === 'light' ? '#f8fafc' : 'var(--bg-surface-elevated)',
              border: theme === 'light' ? '1px solid #e2e8f0' : '1px solid var(--border-subtle)',
              borderRadius: '8px',
              padding: '7px',
              cursor: 'pointer',
              color: 'var(--text-primary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {visibleTabs.map((tab) => {
          const active = isTabActive(tab);
          return (
            <Link
              key={tab.id}
              to={tab.path}
              onClick={() => setMobileMenuOpen(false)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '11px 12px',
                borderRadius: '10px',
                textDecoration: 'none',
                fontSize: '0.95rem',
                fontWeight: active ? 700 : 500,
                color: active ? (theme === 'light' ? '#0284c7' : '#38bdf8') : 'var(--text-primary)',
                background: active
                  ? theme === 'light'
                    ? 'rgba(2, 132, 199, 0.08)'
                    : 'rgba(56, 189, 248, 0.12)'
                  : 'transparent',
              }}
            >
              {getTabIcon(tab.id)}
              <span>{getTabLabel(tab)}</span>
            </Link>
          );
        })}

        {isAuthenticated && user?.isSystemAdmin() && (
          <Link
            to="/admin"
            onClick={() => setMobileMenuOpen(false)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '11px 12px',
              borderRadius: '10px',
              textDecoration: 'none',
              fontSize: '0.9rem',
              fontWeight: 700,
              color: theme === 'light' ? '#dc2626' : '#f87171',
              background: 'rgba(239, 68, 68, 0.08)',
              marginTop: '6px',
            }}
          >
            <Shield size={16} />
            <span>Admin Console</span>
          </Link>
        )}

        {isAuthenticated && user?.isTrainingAdmin() && (
          <Link
            to="/admin"
            onClick={() => setMobileMenuOpen(false)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '11px 12px',
              borderRadius: '10px',
              textDecoration: 'none',
              fontSize: '0.9rem',
              fontWeight: 700,
              color: theme === 'light' ? '#b45309' : '#f59e0b',
              background: 'rgba(245, 158, 11, 0.08)',
              marginTop: '6px',
            }}
          >
            <Shield size={16} />
            <span>Training Console</span>
          </Link>
        )}
      </aside>
    </>
  );
};
