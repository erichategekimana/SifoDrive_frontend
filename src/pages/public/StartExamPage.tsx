import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Play,
  History,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import {
  PublicExamService,
  type ExamCreditBalance,
} from '../../core/services/PublicExamService';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../context/I18nContext';
import { useTheme } from '../../context/ThemeContext';

interface PastAttempt {
  id: string;
  track?: string;
  status?: string;
  score?: number;
  total_questions?: number;
  passing_score?: number;
  passed?: boolean;
  started_at?: string;
  submitted_at?: string;
  duration_minutes?: number;
}

export const StartExamPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language, setLanguage, t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const { success, error: toastError } = useToast();
  const adminService = PublicExamService.getInstance();

  // Inherit language and theme from URL query params on initial mount
  useEffect(() => {
    const urlLang = searchParams.get('lang');
    if (urlLang && ['rw', 'en', 'fr'].includes(urlLang)) {
      setLanguage(urlLang as any);
    }
    const urlTheme = searchParams.get('theme');
    if (urlTheme && ['light', 'dark'].includes(urlTheme)) {
      setTheme(urlTheme as any);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLanguageChange = (newLang: 'rw' | 'en') => {
    setLanguage(newLang);
    try {
      const newParams = new URLSearchParams(window.location.search);
      newParams.set('lang', newLang);
      const cleanUrl = `${window.location.pathname}?${newParams.toString()}${window.location.hash}`;
      window.history.replaceState({}, '', cleanUrl);
    } catch {}
  };

  // Capture candidate token from URL search params or sessionStorage synchronously on initialization
  const urlToken = searchParams.get('token');
  if (urlToken) {
    try {
      sessionStorage.setItem('sifo_candidate_access_token', urlToken);
      localStorage.setItem('sifo_candidate_access_token', urlToken);
    } catch {}
  } else {
    try {
      const sessTok = sessionStorage.getItem('sifo_candidate_access_token');
      if (sessTok && !localStorage.getItem('sifo_candidate_access_token')) {
        localStorage.setItem('sifo_candidate_access_token', sessTok);
      }
    } catch {}
  }

  // Clean token and any legacy phone param from URL query string if present
  useEffect(() => {
    try {
      const token = searchParams.get('token');
      const phoneInUrl = searchParams.get('phone');
      if (token) {
        sessionStorage.setItem('sifo_candidate_access_token', token);
        localStorage.setItem('sifo_candidate_access_token', token);
      }
      if (phoneInUrl) {
        localStorage.setItem('sifo_last_candidate_phone', phoneInUrl.trim());
      }
      if (token || phoneInUrl) {
        const newParams = new URLSearchParams(window.location.search);
        newParams.delete('token');
        newParams.delete('phone');
        const cleanSearch = newParams.toString();
        const cleanUrl = window.location.pathname + (cleanSearch ? `?${cleanSearch}` : '') + window.location.hash;
        window.history.replaceState({}, '', cleanUrl);
      }
    } catch {}
  }, [searchParams]);

  // Read phone from search params (legacy), localStorage session, or authenticated user context
  const initialPhone =
    searchParams.get('phone') ||
    localStorage.getItem('sifo_last_candidate_phone') ||
    user?.phoneNumber ||
    '';

  const [activePhone] = useState<string>(initialPhone);
  const [balance, setBalance] = useState<ExamCreditBalance | null>(null);
  const [historyList, setHistoryList] = useState<PastAttempt[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isStarting, setIsStarting] = useState<boolean>(false);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [historyFilter, setHistoryFilter] = useState<'ALL' | 'PASSED' | 'FAILED'>('ALL');
  const [historyDateFilter, setHistoryDateFilter] = useState<'ALL' | 'TODAY' | '7D' | '30D'>('ALL');
  const [historySort, setHistorySort] = useState<'NEWEST' | 'OLDEST' | 'HIGHEST' | 'LOWEST'>('NEWEST');
  const historySectionRef = useRef<HTMLDivElement>(null);
  const hasRedirectedRef = useRef<boolean>(false);

  const isCandidateAuthorized = Boolean(
    (user && (user.phoneNumber === activePhone || ['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(user.role || ''))) ||
    balance?.is_authorized
  );

  const handleGoToPricing = () => {
    const targetPhone = activePhone.trim() || user?.phoneNumber || '';
    if (targetPhone) {
      try {
        localStorage.setItem('sifo_last_candidate_phone', targetPhone);
      } catch {}
    }
    const query = `?lang=${encodeURIComponent(language)}&theme=${encodeURIComponent(theme)}`;
    navigate(`/pricing${query}`);
  };

  const handleToggleHistory = () => {
    setShowHistory((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => {
          historySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      }
      return next;
    });
  };

  const uiLangRef = useRef(language);
  const uiThemeRef = useRef(theme);
  const toastErrorRef = useRef(toastError);
  const lastLoadedAtRef = useRef(0);
  uiLangRef.current = language;
  uiThemeRef.current = theme;
  toastErrorRef.current = toastError;

  // Load balance and past attempts for active phone (UI lang/theme changes never trigger refetches)
  const loadCandidateData = useCallback(async (phoneToQuery: string) => {
    const clean = phoneToQuery.trim();
    if (!clean) {
      setBalance(null);
      setHistoryList([]);
      setLoading(false);
      navigate(`/pricing?lang=${encodeURIComponent(uiLangRef.current)}&theme=${encodeURIComponent(uiThemeRef.current)}`, { replace: true });
      return;
    }

    try {
      setLoading(true);
      lastLoadedAtRef.current = Date.now();

      const [creditsRes, historyRes] = await Promise.allSettled([
        adminService.getPublicExamCredits(clean, urlToken || undefined),
        adminService.getPublicExamHistory(clean),
      ]);

      let isAuth = false;
      if (creditsRes.status === 'fulfilled') {
        const credData = creditsRes.value;
        setBalance(credData);
        isAuth = Boolean(
          (user && (user.phoneNumber === clean || ['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(user.role || ''))) ||
          credData?.is_authorized
        );
      }

      if (!isAuth) {
        if (!hasRedirectedRef.current) {
          hasRedirectedRef.current = true;
          toastErrorRef.current(
            uiLangRef.current === 'rw'
              ? 'Uyu murongo ntiwemerewe. Nyamuneka banza winjirire ku rupapuro rw\'ibiciro.'
              : 'Unauthorized access link. Redirecting to pricing...'
          );
          navigate(`/pricing?lang=${encodeURIComponent(uiLangRef.current)}&theme=${encodeURIComponent(uiThemeRef.current)}`, { replace: true });
        }
        return;
      }

      localStorage.setItem('sifo_last_candidate_phone', clean);
      if (historyRes.status === 'fulfilled') {
        setHistoryList(Array.isArray(historyRes.value) ? historyRes.value : []);
      }
    } catch (err: any) {
      console.warn('Could not load candidate exam data:', err);
      navigate(`/pricing?lang=${encodeURIComponent(uiLangRef.current)}&theme=${encodeURIComponent(uiThemeRef.current)}`, { replace: true });
    } finally {
      setLoading(false);
    }
  }, [adminService, navigate, user, urlToken]);

  useEffect(() => {
    if (activePhone) {
      loadCandidateData(activePhone);
    } else {
      setLoading(false);
      navigate(`/pricing?lang=${encodeURIComponent(uiLangRef.current)}&theme=${encodeURIComponent(uiThemeRef.current)}`, { replace: true });
    }
  }, [activePhone, loadCandidateData, navigate]);

  // Auto-refresh candidate data on tab focus (20s cooldown) or exam tab presence ping
  useEffect(() => {
    const handleFocus = () => {
      if (activePhone && Date.now() - lastLoadedAtRef.current > 20_000) {
        loadCandidateData(activePhone);
      }
    };
    window.addEventListener('focus', handleFocus);

    let channel: BroadcastChannel | null = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      channel = new BroadcastChannel('sifo_ready_room_presence');
      channel.onmessage = (event) => {
        if (event?.data?.type === 'PING') {
          channel?.postMessage({ type: 'PONG' });
        } else if (event?.data?.type === 'REFRESH' && activePhone) {
          loadCandidateData(activePhone);
        }
      };
    }

    return () => {
      window.removeEventListener('focus', handleFocus);
      channel?.close();
    };
  }, [activePhone, loadCandidateData]);

  // Ready Room session timeout: 3 minutes (180s) when issued by an agent, otherwise 5 hours
  const [agentCountdownSecs, setAgentCountdownSecs] = useState<number | null>(null);

  useEffect(() => {
    const ttlMs = (balance?.session_ttl_seconds || 5 * 60 * 60) * 1000;
    const isAgentSession = Boolean(balance?.issued_by_agent || balance?.session_ttl_seconds === 180);
    let idleTimer: number;
    let countdownInterval: number | undefined;

    const clearCandidateSession = () => {
      try {
        sessionStorage.removeItem('sifo_candidate_access_token');
        localStorage.removeItem('sifo_candidate_access_token');
        if (activePhone) {
          sessionStorage.removeItem(`sifo_candidate_token_${activePhone}`);
          localStorage.removeItem(`sifo_candidate_token_${activePhone}`);
        }
      } catch {}
    };

    const handleExpire = () => {
      clearCandidateSession();
      toastError(
        isAgentSession
          ? (language === 'rw'
              ? 'Igihe cy\'iminota 3 cyarangiye. Nyamuneka ongera wemeze nimero yawe.'
              : '3-minute agent-assisted Ready Room session expired. Please verify again.')
          : (language === 'rw'
              ? 'Igihe cyo kuba mu cyumba cy\'ikizamini cyarangiye kubera kutagikoresha. Nyamuneka ongera wemeze nimero yawe.'
              : 'Ready Room session expired after 5 hours of inactivity. Please verify again.')
      );
      navigate(`/pricing?lang=${encodeURIComponent(language)}&theme=${encodeURIComponent(theme)}`, { replace: true });
    };

    if (isAgentSession) {
      let remaining = balance?.session_ttl_seconds || 180;
      setAgentCountdownSecs(remaining);
      countdownInterval = window.setInterval(() => {
        remaining -= 1;
        setAgentCountdownSecs(Math.max(0, remaining));
        if (remaining <= 0) {
          if (countdownInterval) window.clearInterval(countdownInterval);
          handleExpire();
        }
      }, 1000);
      return () => {
        if (countdownInterval) window.clearInterval(countdownInterval);
      };
    }

    setAgentCountdownSecs(null);
    const resetIdleTimer = () => {
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(handleExpire, ttlMs);
    };

    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'];
    events.forEach((evt) => window.addEventListener(evt, resetIdleTimer, { passive: true }));
    resetIdleTimer();

    return () => {
      window.clearTimeout(idleTimer);
      events.forEach((evt) => window.removeEventListener(evt, resetIdleTimer));
    };
  }, [activePhone, balance?.issued_by_agent, balance?.session_ttl_seconds, language, theme, navigate, toastError]);

  // Launch exam in new tab and auto deduct remaining attempts without overwriting current page
  const handleStartExam = async () => {
    const targetPhone = activePhone.trim() || user?.phoneNumber || '';
    if (!targetPhone) {
      toastError(language === 'rw' ? 'Nyamuneka andika numero yawe ya terefone mbere yo gutangira.' : 'Please enter your phone number to start the exam.');
      return;
    }

    const isUnlimited = Boolean(balance?.is_unlimited || balance?.is_enterprise);
    const available = balance?.credits ?? 0;
    if (!isUnlimited && available <= 0) {
      toastError(language === 'rw' ? 'Nta bizamini byo kwitoza usigaranye. Gura ibindi kugira ngo utangire.' : 'You have 0 exam attempts remaining. Please purchase an exam package to continue.');
      handleGoToPricing();
      return;
    }

    try {
      setIsStarting(true);
      const session = await adminService.startPublicPracticeExam(targetPhone);
      
      // Auto deduct remaining attempts immediately locally & resync with backend
      setBalance((prev) => (prev ? { ...prev, credits: Math.max(0, prev.credits - 1) } : prev));
      loadCandidateData(targetPhone);

      success(
        language === 'rw'
          ? 'Ikizamini kiratangiye! Gikinguwe mu idirishya rishya...'
          : 'Exam session initialized! Launched in a new tab...'
      );

      if (session?.session_token) {
        try {
          sessionStorage.setItem('sifo_active_exam_token', session.session_token);
          sessionStorage.setItem('sifo_exam_session_token', session.session_token);
          sessionStorage.setItem(`sifo_exam_token_${session.id}`, session.session_token);
        } catch {}
      }

      // Launch exam on new tab with candidate language and one-time launch token (phone stored in localStorage)
      try {
        localStorage.setItem('sifo_last_candidate_phone', targetPhone);
      } catch {}
      const launchTok = session.launch_token || session.session_token;
      const sessionTokenParam = launchTok ? `&token=${encodeURIComponent(launchTok)}` : '';
      const examUrl = `/examinations/session/${session.id}?lang=${encodeURIComponent(language)}&theme=${encodeURIComponent(theme)}${sessionTokenParam}`;
      window.open(examUrl, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || (language === 'rw' ? 'Gufungura ikizamini byanze.' : 'Could not start exam session.');
      toastError(msg);
      if (err?.response?.status === 402) {
        handleGoToPricing();
      }
    } finally {
      setIsStarting(false);
    }
  };

  const remainingCredits = balance?.credits ?? 0;
  const passedAttempts = historyList.filter((a) => a.passed || (a.score !== undefined && a.score >= 12)).length;
  const totalCompleted = historyList.length;
  const failedAttempts = totalCompleted - passedAttempts;

  // Calculate pass rate percentage
  const passRatePercent = totalCompleted > 0
    ? Math.round((passedAttempts / totalCompleted) * 100)
    : 100; // default 100% baseline when starting

  // Donut SVG parameters
  const radius = 65;
  const circumference = 2 * Math.PI * radius; // ~408.4
  const passedRatio = totalCompleted > 0 ? passedAttempts / totalCompleted : 1;
  const passedArcLength = passedRatio * circumference;
  const failedArcLength = circumference - passedArcLength;

  // Split divider line angle if both pass and fail exist
  const splitAngleDeg = totalCompleted > 0 && failedAttempts > 0
    ? -90 + (passedRatio * 360)
    : null;

  const splitRad = splitAngleDeg !== null ? (splitAngleDeg * Math.PI) / 180 : 0;
  const splitX1 = 100 + 46 * Math.cos(splitRad);
  const splitY1 = 100 + 46 * Math.sin(splitRad);
  const splitX2 = 100 + 84 * Math.cos(splitRad);
  const splitY2 = 100 + 84 * Math.sin(splitRad);
  const isLight = theme === 'light';
  const c = {
    bgPage: isLight ? '#f9fafb' : '#090d16',
    bgHeader: isLight ? '#ffffff' : '#0c1222',
    borderHeader: isLight ? '#e5e7eb' : '#1e293b',
    bgCard: isLight ? '#ffffff' : '#111827',
    borderCard: isLight ? '#e5e7eb' : '#1f2937',
    bgSubCard: isLight ? '#f9fafb' : '#1f2937',
    borderSubCard: isLight ? '#e5e7eb' : '#374151',
    textPrimary: isLight ? '#111827' : '#ffffff',
    textSecondary: isLight ? '#4b5563' : '#9ca3af',
    textMuted: isLight ? '#6b7280' : '#94a3b8',
    bgBadge: isLight ? '#f3f4f6' : '#1f2937',
    borderBadge: isLight ? '#e5e7eb' : '#374151',
    bgBtnSecondary: isLight ? '#f3f4f6' : '#1f2937',
    borderBtnSecondary: isLight ? '#e5e7eb' : '#374151',
    textBtnSecondary: isLight ? '#1f2937' : '#e5e7eb',
    divider: isLight ? '#e5e7eb' : '#1f2937',
    shadowCard: isLight ? '0 1px 3px rgba(0, 0, 0, 0.05), 0 1px 2px rgba(0, 0, 0, 0.03)' : 'none',
    brandColor: isLight ? '#0284c7' : '#38bdf8',
    // Snapshot sidebar
    snapshotBg: isLight ? '#0f4d63' : '#093645',
    snapshotBorder: isLight ? 'rgba(255, 255, 255, 0.18)' : 'rgba(255, 255, 255, 0.1)',
  };

  // Guard unauthorized visitors or loading state: Never render candidate info or ready room if not authorized
  if (loading || !isCandidateAuthorized) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: isLight ? '#f8fafc' : '#030712',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
          <RefreshCw size={36} className="animate-spin" color={c.brandColor} />
          <p style={{ color: c.textSecondary, fontSize: '0.95rem' }}>
            {language === 'rw' ? 'Kugenzura uburenganzira bwo kwinjira...' : 'Verifying authorized access...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        backgroundColor: c.bgPage,
        color: c.textPrimary,
        transition: 'background-color 0.2s ease, color 0.2s ease',
      }}
    >
      <style>{`
        @media (max-width: 960px) {
          .start-exam-layout-grid {
            grid-template-columns: 1fr !important;
          }
          .start-exam-sidebar {
            order: -1;
            position: static !important;
          }
        }
        @media (max-width: 600px) {
          .start-exam-actions {
            width: 100%;
          }
          .start-exam-actions > button {
            flex: 1 1 100%;
            justify-content: center;
          }
          .start-exam-history-controls {
            width: 100%;
          }
          .start-exam-history-controls > select {
            flex: 1 1 130px;
            min-width: 0;
          }
          .start-exam-history-row-btn {
            width: 100%;
            justify-content: center;
          }
        }
      `}</style>

      {/* Minimal Top Header with Language Dropdown & Exit Button */}
      <header
        style={{
          position: 'relative',
          zIndex: 10,
          borderBottom: `1px solid ${c.borderHeader}`,
          backgroundColor: c.bgHeader,
          padding: 'clamp(12px, 3vw, 16px) clamp(14px, 4vw, 24px)',
          transition: 'background-color 0.2s ease, border-color 0.2s ease',
        }}
      >
        <div
          style={{
            maxWidth: '1280px',
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <button
              type="button"
              onClick={() => {
                try {
                  sessionStorage.removeItem('sifo_candidate_access_token');
                  localStorage.removeItem('sifo_candidate_access_token');
                  if (activePhone) {
                    sessionStorage.removeItem(`sifo_candidate_token_${activePhone}`);
                    localStorage.removeItem(`sifo_candidate_token_${activePhone}`);
                  }
                } catch {}
                navigate('/pricing');
              }}
              style={{
                background: 'transparent',
                border: 'none',
                color: c.textSecondary,
                fontSize: '0.88rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 6px 4px 0',
              }}
            >
              <ArrowLeft size={16} />
              <span>{t('examLifecycle.readyRoom.exitToPricing')}</span>
            </button>
            <span style={{ color: c.divider }}>|</span>
            <div
              style={{
                background: '#ffffff',
                padding: '2px 7px',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '28px',
                boxShadow: '0 1px 4px rgba(0,0,0,0.1)',
              }}
            >
              <img
                src="/sifo-group-logo.png"
                alt="Sifo Group"
                style={{ height: '22px', width: 'auto', maxWidth: '90px', objectFit: 'contain', display: 'block' }}
              />
            </div>
            <span style={{ color: c.textMuted }}>/</span>
            <span style={{ fontSize: '0.9rem', color: c.textSecondary, fontWeight: 600 }}>
              {t('examLifecycle.readyRoom.breadcrumbCategory')}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 'clamp(8px, 2vw, 14px)' }}>
            {/* Language Selector Dropdown */}
            <select
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value as any)}
              style={{
                backgroundColor: c.bgBadge,
                color: c.textPrimary,
                border: `1px solid ${c.borderBadge}`,
                borderRadius: '8px',
                padding: '6px 12px',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
                outline: 'none',
              }}
            >
              <option value="rw">Kinyarwanda</option>
              <option value="en">English</option>
              <option value="fr">Français</option>
            </select>
          </div>
        </div>
      </header>

      {/* Main Examination Center: Split into 2 distinct parts */}
      <main style={{ position: 'relative', zIndex: 1, flex: 1, padding: 'clamp(20px, 4vw, 36px) 0 clamp(40px, 6vw, 60px) 0' }}>
        <div
          className="start-exam-layout-grid"
          style={{
            maxWidth: '1280px',
            margin: '0 auto',
            padding: '0 clamp(14px, 4vw, 24px)',
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) 350px',
            gap: 'clamp(20px, 4vw, 32px)',
            alignItems: 'start',
          }}
        >
          {/* ── LEFT COLUMN: Main Controls & Content ── */}
          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            {/* Header Title */}
            <div style={{ marginBottom: '20px' }}>
              <h1
                style={{
                  fontSize: 'clamp(1.75rem, 3.5vw, 2.3rem)',
                  fontWeight: 800,
                  letterSpacing: '-0.02em',
                  margin: 0,
                  color: c.textPrimary,
                }}
              >
                {t('examLifecycle.readyRoom.pageTitle')}
              </h1>
            </div>

            {/* User Info (Candidate Name & Phone Number) */}
            <div style={{ marginBottom: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {(balance?.enterprise_name || balance?.full_name) && (
                <div>
                  <div style={{ fontSize: '0.8rem', color: c.textSecondary, textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700 }}>
                    {balance?.is_enterprise ? (language === 'rw' ? 'Izina ry\'Ikigo' : 'Enterprise Name') : t('examLifecycle.readyRoom.candidateName')}
                  </div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800, color: c.textPrimary, marginTop: '2px' }}>
                    {balance?.enterprise_name || balance?.full_name}
                  </div>
                </div>
              )}
              {agentCountdownSecs !== null && (
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#D97706' }}>
                  {language === 'rw'
                    ? `Icyumba kirafunga mu masegonda: ${Math.floor(agentCountdownSecs / 60)}:${String(agentCountdownSecs % 60).padStart(2, '0')}`
                    : `Session expires in ${Math.floor(agentCountdownSecs / 60)}:${String(agentCountdownSecs % 60).padStart(2, '0')}`}
                </div>
              )}
              <div>
                <div style={{ fontSize: '0.8rem', color: c.textSecondary, textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700 }}>
                  {t('examLifecycle.readyRoom.userPhoneNumber')}
                </div>
                <div style={{ fontSize: '1.15rem', fontWeight: 700, color: c.textPrimary, marginTop: '2px' }}>
                  {activePhone || t('examLifecycle.readyRoom.noPhoneSelected')}
                </div>
              </div>
            </div>

            {/* Primary Action Card: Remaining Attempts & Start Exam */}
            <div
                style={{
                  backgroundColor: c.bgCard,
                  border: `1px solid ${c.borderCard}`,
                  borderRadius: '16px',
                  padding: 'clamp(20px, 4vw, 32px) clamp(18px, 4vw, 28px)',
                  marginBottom: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  textAlign: 'left',
                  gap: '18px',
                  boxShadow: c.shadowCard,
                }}
              >
                {/* Number of Remaining Attempts Badge */}
                <div
                  style={{
                    display: 'inline-block',
                    padding: '8px 18px',
                    borderRadius: '8px',
                    backgroundColor: c.bgBadge,
                    border: `1px solid ${c.borderBadge}`,
                    color: c.textPrimary,
                    fontSize: '1.15rem',
                    fontWeight: 800,
                    letterSpacing: '0.01em',
                  }}
                >
                  {loading
                    ? t('examLifecycle.readyRoom.checkingAttempts')
                    : (balance?.is_unlimited || balance?.is_enterprise)
                      ? (language === 'rw' ? 'Ibizamini: Bitagira umupaka (Unlimited)' : 'Unlimited')
                      : (remainingCredits === 1
                        ? (language === 'rw' ? 'Ikizamini 1 Gisigaye' : '1 Attempt Remaining')
                        : (language === 'rw' ? `Ibizamini ${remainingCredits} Bisigaye` : `${remainingCredits} Attempts Remaining`))}
                </div>

                <div>
                  <p style={{ fontSize: '0.96rem', color: c.textSecondary, margin: 0, lineHeight: 1.6 }}>
                    {(balance?.is_unlimited || balance?.is_enterprise || remainingCredits > 0)
                      ? t('examLifecycle.readyRoom.activeInstructions')
                      : t('examLifecycle.readyRoom.zeroCreditsInstructions')}
                  </p>
                </div>

                {/* ACTION BUTTONS */}
                <div className="start-exam-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                  {(balance?.is_unlimited || balance?.is_enterprise || remainingCredits > 0) ? (
                    <button
                      type="button"
                      onClick={handleStartExam}
                      disabled={isStarting}
                      style={{
                        backgroundColor: '#059669',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '10px',
                        padding: 'clamp(12px, 2.5vw, 15px) clamp(20px, 4vw, 36px)',
                        fontSize: 'clamp(1rem, 2.5vw, 1.15rem)',
                        fontWeight: 800,
                        cursor: isStarting ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        boxShadow: '0 4px 14px rgba(5, 150, 105, 0.35)',
                      }}
                    >
                      <Play size={20} fill="#ffffff" />
                      <span>{isStarting ? t('examLifecycle.readyRoom.launchingBtn') : t('examLifecycle.readyRoom.startExamBtn')}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleGoToPricing}
                      style={{
                        backgroundColor: c.bgBtnSecondary,
                        color: c.textBtnSecondary,
                        border: `1px solid ${c.borderBtnSecondary}`,
                        borderRadius: '10px',
                        padding: 'clamp(12px, 2.5vw, 15px) clamp(18px, 4vw, 30px)',
                        fontSize: 'clamp(0.95rem, 2.2vw, 1.05rem)',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {t('examLifecycle.readyRoom.buyExamCreditsBtn')}
                    </button>
                  )}

                  {/* History Button */}
                  <button
                    type="button"
                    onClick={handleToggleHistory}
                    style={{
                      backgroundColor: showHistory ? (isLight ? '#e5e7eb' : '#374151') : c.bgBtnSecondary,
                      color: c.textBtnSecondary,
                      border: `1px solid ${c.borderBtnSecondary}`,
                      borderRadius: '10px',
                      padding: 'clamp(12px, 2.5vw, 15px) clamp(16px, 3vw, 22px)',
                      fontSize: '0.95rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <History size={18} />
                    <span>{`${t('examLifecycle.readyRoom.historyBtn')} (${totalCompleted})`}</span>
                    {showHistory ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>

                  {/* Buy More Attempts Button */}
                  <button
                    type="button"
                    onClick={handleGoToPricing}
                    style={{
                      backgroundColor: c.bgBtnSecondary,
                      color: c.textBtnSecondary,
                      border: `1px solid ${c.borderBtnSecondary}`,
                      borderRadius: '10px',
                      padding: 'clamp(12px, 2.5vw, 15px) clamp(16px, 3vw, 22px)',
                      fontSize: '0.95rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {t('examLifecycle.readyRoom.buyMoreAttemptsBtn')}
                  </button>
                </div>
              </div>

            {/* Other Details / Exam Specifications */}
            <div
              style={{
                backgroundColor: c.bgCard,
                border: `1px solid ${c.borderCard}`,
                borderRadius: '12px',
                padding: 'clamp(16px, 4vw, 24px)',
                boxShadow: c.shadowCard,
              }}
            >
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: c.textPrimary, margin: '0 0 16px 0' }}>
                {t('examLifecycle.readyRoom.detailsAndRulesTitle')}
              </h3>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(140px, 100%), 1fr))',
                  gap: '12px',
                }}
              >
                <div style={{ backgroundColor: c.bgSubCard, border: `1px solid ${c.borderSubCard}`, padding: '12px 14px', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.75rem', color: c.textSecondary, textTransform: 'uppercase', fontWeight: 700 }}>
                    {t('examLifecycle.readyRoom.questionsLabel')}
                  </div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: c.textPrimary, marginTop: '2px' }}>
                    {t('examLifecycle.readyRoom.questionsValue')}
                  </div>
                </div>

                <div style={{ backgroundColor: c.bgSubCard, border: `1px solid ${c.borderSubCard}`, padding: '12px 14px', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.75rem', color: c.textSecondary, textTransform: 'uppercase', fontWeight: 700 }}>
                    {t('examLifecycle.readyRoom.timeLimitLabel')}
                  </div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: c.textPrimary, marginTop: '2px' }}>
                    {t('examLifecycle.readyRoom.timeLimitValue')}
                  </div>
                </div>

                <div style={{ backgroundColor: c.bgSubCard, border: `1px solid ${c.borderSubCard}`, padding: '12px 14px', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.75rem', color: c.textSecondary, textTransform: 'uppercase', fontWeight: 700 }}>
                    {t('examLifecycle.readyRoom.passMarkLabel')}
                  </div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: c.textPrimary, marginTop: '2px' }}>
                    {t('examLifecycle.readyRoom.passMarkValue')}
                  </div>
                </div>

                <div style={{ backgroundColor: c.bgSubCard, border: `1px solid ${c.borderSubCard}`, padding: '12px 14px', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.75rem', color: c.textSecondary, textTransform: 'uppercase', fontWeight: 700 }}>
                    {t('examLifecycle.readyRoom.languagesLabel')}
                  </div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: c.textPrimary, marginTop: '2px' }}>
                    RW / EN / FR
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* ── RIGHT COLUMN: Pass vs Fail Performance Snapshot Card ── */}
          <div className="start-exam-sidebar" style={{ position: 'sticky', top: '24px' }}>
            <div
              style={{
                backgroundColor: c.snapshotBg,
                border: `1px solid ${c.snapshotBorder}`,
                borderRadius: '20px',
                padding: '24px 22px',
                boxShadow: '0 8px 30px rgba(0, 0, 0, 0.25)',
                display: 'flex',
                flexDirection: 'column',
                gap: '18px',
              }}
            >
              {/* Card Header */}
              <div>
                <div style={{ fontSize: '0.82rem', color: '#67e8f9', fontWeight: 600, marginBottom: '4px' }}>
                  {t('examLifecycle.readyRoom.performanceSnapshotTitle')}
                </div>
                <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#ffffff', margin: 0 }}>
                  {t('examLifecycle.readyRoom.passVsFail')}
                </h2>
              </div>

                  {/* Legend Row */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexWrap: 'wrap',
                      gap: '12px 24px',
                      padding: '4px 0',
                    }}
                  >
                    {/* Passed Legend */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div
                        style={{
                          width: '42px',
                          height: '14px',
                          borderRadius: '3px',
                          backgroundColor: '#5eead4',
                        }}
                      />
                      <span style={{ fontSize: '0.85rem', color: '#e2e8f0', fontWeight: 500 }}>
                        {t('examLifecycle.readyRoom.passed')}
                      </span>
                    </div>

                    {/* Failed Legend */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div
                        style={{
                          width: '42px',
                          height: '14px',
                          borderRadius: '3px',
                          backgroundColor: '#f87171',
                        }}
                      />
                      <span style={{ fontSize: '0.85rem', color: '#e2e8f0', fontWeight: 500 }}>
                        {t('examLifecycle.readyRoom.failed')}
                      </span>
                    </div>
                  </div>

                  {/* Donut Chart Visual */}
                  <div style={{ position: 'relative', width: '100%', maxWidth: '220px', aspectRatio: '1 / 1', margin: '8px auto' }}>
                    <svg
                      viewBox="0 0 200 200"
                      style={{
                        width: '100%',
                        height: '100%',
                        transform: 'rotate(-90deg)',
                      }}
                    >
                      {/* Passed Arc */}
                      <circle
                        cx="100"
                        cy="100"
                        r={radius}
                        fill="none"
                        stroke="#5eead4"
                        strokeWidth="38"
                        strokeDasharray={`${passedArcLength} ${circumference}`}
                        strokeDashoffset="0"
                      />

                      {/* Failed Arc */}
                      {totalCompleted > 0 && failedAttempts > 0 && (
                        <circle
                          cx="100"
                          cy="100"
                          r={radius}
                          fill="none"
                          stroke="#f87171"
                          strokeWidth="38"
                          strokeDasharray={`${failedArcLength} ${circumference}`}
                          strokeDashoffset={`${-passedArcLength}`}
                        />
                      )}

                      {/* Outer White Contour */}
                      <circle
                        cx="100"
                        cy="100"
                        r="84"
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="2"
                        opacity="0.9"
                      />

                      {/* Inner White Contour */}
                      <circle
                        cx="100"
                        cy="100"
                        r="46"
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="2"
                        opacity="0.9"
                      />

                      {/* 12 o'clock radial white divider line */}
                      <line
                        x1="100"
                        y1="16"
                        x2="100"
                        y2="54"
                        stroke="#ffffff"
                        strokeWidth="2"
                      />

                      {/* Split angle radial divider line if both passed and failed exist */}
                      {splitAngleDeg !== null && (
                        <line
                          x1={splitX1}
                          y1={splitY1}
                          x2={splitX2}
                          y2={splitY2}
                          stroke="#ffffff"
                          strokeWidth="2"
                        />
                      )}
                    </svg>
                  </div>

                  {/* Bottom Metrics Row */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-end',
                      justifyContent: 'space-between',
                      paddingTop: '6px',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.82rem', color: '#cbd5e1', marginBottom: '3px' }}>
                        {t('examLifecycle.readyRoom.passRate')}
                      </div>
                      <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#ffffff' }}>
                        {passRatePercent}%
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.82rem', color: '#cbd5e1', marginBottom: '3px' }}>
                        {t('examLifecycle.readyRoom.passMark')}
                      </div>
                      <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#ffffff' }}>
                        12/20
                      </div>
                    </div>
                  </div>
            </div>

            {/* Quick summary below card */}
              <div
                style={{
                  marginTop: '14px',
                  backgroundColor: c.bgCard,
                  border: `1px solid ${c.borderCard}`,
                  borderRadius: '12px',
                  padding: '14px 18px',
                  fontSize: '0.85rem',
                  color: c.textSecondary,
                  display: 'flex',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px 16px',
                  boxShadow: c.shadowCard,
                }}
              >
                <div>
                  <span>{`${t('examLifecycle.readyRoom.totalAttempts')}: `}</span>
                  <strong style={{ color: c.textPrimary }}>{totalCompleted}</strong>
                </div>
                <div>
                  <span style={{ color: '#10b981', fontWeight: 700 }}>
                    {passedAttempts} {t('examLifecycle.readyRoom.passShort')}
                  </span>
                  <span> • </span>
                  <span style={{ color: '#ef4444', fontWeight: 700 }}>
                    {failedAttempts} {t('examLifecycle.readyRoom.failShort')}
                  </span>
                </div>
              </div>
            </div>
          </div>

        {/* ── PART 2: Past Exam Attempts (Separated by a full-width line) ── */}
        {showHistory && (
          <div ref={historySectionRef}>
            {/* Small division line stretching all way to left and right side with space above and below */}
            <div
              style={{
                width: '100%',
                margin: '48px 0',
                borderTop: `1px solid ${c.divider}`,
              }}
            />

            {/* Part 2 Content Container */}
            <div
              style={{
                maxWidth: '1280px',
                margin: '0 auto',
                padding: '0 clamp(14px, 4vw, 24px)',
              }}
            >
              <div
                style={{
                  backgroundColor: c.bgCard,
                  border: `1px solid ${c.borderCard}`,
                  borderRadius: '12px',
                  padding: 'clamp(16px, 4vw, 24px)',
                  boxShadow: c.shadowCard,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '8px 16px',
                    paddingBottom: '14px',
                    borderBottom: `1px solid ${c.borderCard}`,
                    marginBottom: '16px',
                  }}
                >
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, color: c.textPrimary }}>
                    {t('examLifecycle.readyRoom.pastAttemptsTitle')}
                  </h3>
                  <span style={{ fontSize: '0.85rem', color: c.textMuted }}>
                    {totalCompleted}{' '}
                    {totalCompleted === 1
                      ? t('examLifecycle.readyRoom.attemptRecorded')
                      : t('examLifecycle.readyRoom.attemptsRecorded')}
                  </span>
                </div>

                {historyList.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '24px 12px', color: c.textSecondary, fontSize: '0.92rem' }}>
                    {t('examLifecycle.readyRoom.noPastAttempts')}
                  </div>
                ) : (() => {
                  const now = new Date();
                  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
                  const filteredHistory = [...historyList]
                    .filter((attempt) => {
                      const score = attempt.score ?? 0;
                      const isPassed = attempt.passed ?? score >= 12;
                      if (historyFilter === 'PASSED' && !isPassed) return false;
                      if (historyFilter === 'FAILED' && isPassed) return false;

                      if (historyDateFilter !== 'ALL') {
                        const dateStr = attempt.submitted_at || attempt.started_at;
                        if (!dateStr) return false;
                        const ts = new Date(dateStr).getTime();
                        if (Number.isNaN(ts)) return false;
                        if (historyDateFilter === 'TODAY' && ts < startOfToday) return false;
                        if (historyDateFilter === '7D' && ts < now.getTime() - 7 * 24 * 60 * 60 * 1000) return false;
                        if (historyDateFilter === '30D' && ts < now.getTime() - 30 * 24 * 60 * 60 * 1000) return false;
                      }
                      return true;
                    })
                    .sort((a, b) => {
                      if (historySort === 'HIGHEST') return (b.score ?? 0) - (a.score ?? 0);
                      if (historySort === 'LOWEST') return (a.score ?? 0) - (b.score ?? 0);
                      const timeA = new Date(a.submitted_at || a.started_at || 0).getTime();
                      const timeB = new Date(b.submitted_at || b.started_at || 0).getTime();
                      return historySort === 'OLDEST' ? timeA - timeB : timeB - timeA;
                    });

                  return (
                    <>
                      {/* History Filters & Sort Bar */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: '10px 14px',
                          marginBottom: '16px',
                        }}
                      >
                        <div className="start-exam-history-controls" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                          {(
                            [
                              {
                                key: 'ALL' as const,
                                label: language === 'rw' ? 'Byose' : 'All',
                              },
                              {
                                key: 'PASSED' as const,
                                label: t('examLifecycle.readyRoom.passed'),
                              },
                              {
                                key: 'FAILED' as const,
                                label: t('examLifecycle.readyRoom.failed'),
                              },
                            ]
                          ).map((pill) => {
                            const active = historyFilter === pill.key;
                            return (
                              <button
                                key={pill.key}
                                type="button"
                                onClick={() => setHistoryFilter(pill.key)}
                                style={{
                                  padding: '6px 14px',
                                  borderRadius: '999px',
                                  fontSize: '0.82rem',
                                  fontWeight: active ? 700 : 600,
                                  cursor: 'pointer',
                                  border: active
                                    ? `1px solid ${c.brandColor}`
                                    : `1px solid ${c.borderCard}`,
                                  backgroundColor: active
                                    ? isLight
                                      ? '#e0f2fe'
                                      : 'rgba(56, 189, 248, 0.16)'
                                    : c.bgSubCard,
                                  color: active ? c.brandColor : c.textSecondary,
                                  transition: 'all 0.15s ease',
                                }}
                              >
                                {pill.label}
                              </button>
                            );
                          })}
                        </div>

                        <div className="start-exam-history-controls" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                          <select
                            aria-label="Filter past exam attempts by date"
                            value={historyDateFilter}
                            onChange={(e) => setHistoryDateFilter(e.target.value as any)}
                            style={{
                              backgroundColor: c.bgSubCard,
                              color: c.textPrimary,
                              border: `1px solid ${c.borderCard}`,
                              borderRadius: '8px',
                              padding: '6px 12px',
                              fontSize: '0.82rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              outline: 'none',
                            }}
                          >
                            <option value="ALL">
                              {language === 'rw' ? 'Igihe Cyose' : 'All Dates'}
                            </option>
                            <option value="TODAY">
                              {language === 'rw' ? 'Uyu Munsi' : 'Today'}
                            </option>
                            <option value="7D">
                              {language === 'rw' ? 'Iminsi 7 Ishize' : 'Last 7 Days'}
                            </option>
                            <option value="30D">
                              {language === 'rw' ? 'Iminsi 30 Ishize' : 'Last 30 Days'}
                            </option>
                          </select>

                          <select
                            aria-label="Sort past exam attempts"
                            value={historySort}
                            onChange={(e) => setHistorySort(e.target.value as any)}
                            style={{
                              backgroundColor: c.bgSubCard,
                              color: c.textPrimary,
                              border: `1px solid ${c.borderCard}`,
                              borderRadius: '8px',
                              padding: '6px 12px',
                              fontSize: '0.82rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              outline: 'none',
                            }}
                          >
                            <option value="NEWEST">
                              {language === 'rw' ? 'Ibishya Banza' : 'Newest First'}
                            </option>
                            <option value="OLDEST">
                              {language === 'rw' ? 'Ibya Kera Banza' : 'Oldest First'}
                            </option>
                            <option value="HIGHEST">
                              {language === 'rw' ? 'Amanota Menshi' : 'Highest Score'}
                            </option>
                            <option value="LOWEST">
                              {language === 'rw' ? 'Amanota Make' : 'Lowest Score'}
                            </option>
                          </select>
                        </div>
                      </div>

                      {filteredHistory.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '24px 12px', color: c.textSecondary, fontSize: '0.9rem' }}>
                          <div style={{ marginBottom: '10px' }}>
                            {language === 'rw'
                              ? 'Nta bizamini bihuye n\'iryo shusho.'
                              : 'No attempts match the selected filter.'}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setHistoryFilter('ALL');
                              setHistoryDateFilter('ALL');
                            }}
                            style={{
                              backgroundColor: c.bgBtnSecondary,
                              color: c.textBtnSecondary,
                              border: `1px solid ${c.borderBtnSecondary}`,
                              borderRadius: '8px',
                              padding: '6px 14px',
                              fontSize: '0.82rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            {language === 'rw' ? 'Erekana Byose' : 'Show All'}
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          {filteredHistory.map((attempt, idx) => {
                            const score = attempt.score ?? 0;
                            const total = attempt.total_questions || 20;
                            const isPassed = attempt.passed ?? score >= 12;
                            const dateStr = attempt.submitted_at || attempt.started_at;
                            const formattedDate = dateStr
                              ? new Date(dateStr).toLocaleDateString(language === 'rw' ? 'rw-RW' : undefined, {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : t('examLifecycle.readyRoom.recentDate');

                            return (
                              <div
                                key={attempt.id || idx}
                                style={{
                                  backgroundColor: c.bgSubCard,
                                  border: isPassed ? '1px solid #10b981' : '1px solid #ef4444',
                                  borderRadius: '8px',
                                  padding: '12px 16px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  flexWrap: 'wrap',
                                  gap: '12px',
                                }}
                              >
                                <div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{ fontWeight: 700, fontSize: '0.95rem', color: c.textPrimary }}>
                                      {`${t('examLifecycle.readyRoom.scoreLabel')}: ${score} / ${total}`}
                                    </span>
                                    <span
                                      style={{
                                        fontSize: '0.72rem',
                                        fontWeight: 800,
                                        padding: '2px 8px',
                                        borderRadius: '4px',
                                        backgroundColor: isPassed ? (isLight ? '#dcfce7' : '#064e3b') : (isLight ? '#fee2e2' : '#7f1d1d'),
                                        color: isPassed ? (isLight ? '#15803d' : '#34d399') : (isLight ? '#b91c1c' : '#fca5a5'),
                                      }}
                                    >
                                      {isPassed
                                        ? t('examLifecycle.readyRoom.passedBadge')
                                        : t('examLifecycle.readyRoom.failedBadge')}
                                    </span>
                                  </div>
                                  <div style={{ fontSize: '0.78rem', color: c.textSecondary, marginTop: '2px' }}>
                                    {`${t('examLifecycle.readyRoom.dateLabel')}: ${formattedDate}`}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  className="start-exam-history-row-btn"
                                  onClick={() => {
                                    try {
                                      if (activePhone) localStorage.setItem('sifo_last_candidate_phone', activePhone);
                                    } catch {}
                                    const token =
                                      sessionStorage.getItem('sifo_candidate_access_token') ||
                                      localStorage.getItem('sifo_candidate_access_token');
                                    const tokenParam = token ? `?token=${encodeURIComponent(token)}` : '';
                                    const targetUrl = `/examinations/review/${attempt.id}${tokenParam}`;
                                    window.open(targetUrl, '_blank', 'noopener,noreferrer');
                                  }}
                                  style={{
                                    backgroundColor: isLight ? '#f3f4f6' : '#374151',
                                    color: c.textPrimary,
                                    border: isLight ? '1px solid #d1d5db' : 'none',
                                    borderRadius: '6px',
                                    padding: '7px 14px',
                                    fontSize: '0.82rem',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                  }}
                                >
                                  <span>{t('examLifecycle.readyRoom.reviewAnswersBtn')}</span>
                                  <ExternalLink size={14} />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default StartExamPage;
