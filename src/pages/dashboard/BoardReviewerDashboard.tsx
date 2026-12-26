import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Search,
  RefreshCw,
  ShieldAlert,
  Camera,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Download,
  X,
  Bell,
} from 'lucide-react';
import { useTranslation } from '../../context/I18nContext';
import {
  SupportTicketService,
  type SupportAnnouncementDTO,
} from '../../core/services/SupportTicketService';
import {
  ReviewerService,
  type ReviewerStatsDTO,
} from '../../core/services/ReviewerService';
import {
  AdminService,
  type ExamSessionItem,
  type ExamSessionDetailItem,
} from '../../core/services/AdminService';
import { Spinner } from '../../components/common/Spinner';

const formatProctorMeta = (meta: any): string => {
  if (!meta || typeof meta !== 'object') return '—';
  const parts: string[] = [];
  if (meta.interval) parts.push(`Interval ${meta.interval}`);
  if (meta.rms !== undefined) parts.push(`Audio RMS ${meta.rms}`);
  if (meta.detail) parts.push(String(meta.detail).replace(/_/g, ' '));
  if (meta.reason) parts.push(String(meta.reason).replace(/_/g, ' '));
  if (meta.ip) parts.push(`IP ${meta.ip}`);
  if (meta.hidden) parts.push('Tab hidden');
  if (meta.blur) parts.push('Window unfocused');
  if (meta.fullscreen === false) parts.push('Fullscreen exited');
  return parts.length > 0 ? parts.join(' • ') : '—';
};

export const BoardReviewerDashboard: React.FC = () => {
  const { t } = useTranslation();
  const adminService = AdminService.getInstance();
  const reviewerService = ReviewerService.getInstance();

  // Reviewer credentials & profile stats
  const [stats, setStats] = useState<ReviewerStatsDTO | null>(null);

  // Exam sessions queue from DB
  const [sessions, setSessions] = useState<ExamSessionItem[]>([]);
  const [isSessionsLoading, setIsSessionsLoading] = useState(true);

  // Filters
  const [stageFilter, setStageFilter] = useState<'BOARD_REVIEW' | 'FLAGGED' | 'TRAINING_REVIEW' | 'SYSTEM_REVIEW' | 'APPROVED' | 'PUBLISHED' | 'REJECTED' | 'ALL'>('BOARD_REVIEW');
  const [searchQuery, setSearchQuery] = useState('');
  const [trackFilter, setTrackFilter] = useState<'ALL' | 'STUDENT' | 'PUBLIC' | 'GUEST' | 'B2B'>('ALL');
  const [cohortFilter, setCohortFilter] = useState('ALL');
  const [passedFilter, setPassedFilter] = useState<'ALL' | 'true' | 'false'>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [cohortsList, setCohortsList] = useState<{ id: string; name: string }[]>([]);
  const [platformAnnouncements, setPlatformAnnouncements] = useState<SupportAnnouncementDTO[]>([]);

  // Detailed Inspection Modal
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [inspectDetail, setInspectDetail] = useState<ExamSessionDetailItem | null>(null);
  const [isInspectLoading, setIsInspectLoading] = useState(false);
  const [modalTab, setModalTab] = useState<'QUESTIONS' | 'PROCTORING'>('QUESTIONS');
  const [proctorFilter, setProctorFilter] = useState<'ALL' | 'FLAG' | 'ATTENTION' | 'INFO'>('ALL');
  const [actionNotes, setActionNotes] = useState('');
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isLightboxFullscreen, setIsLightboxFullscreen] = useState(false);
  const lightboxRef = useRef<HTMLDivElement>(null);

  // Load Reviewer Profile & Metrics
  const loadStats = useCallback(async () => {
    try {
      const data = await reviewerService.getStats();
      setStats(data);
    } catch (err) {
      console.error('Failed to load reviewer profile stats:', err);
    }
  }, []);

  // Load Cohort Choices & Platform Announcements
  useEffect(() => {
    adminService
      .getCohorts()
      .then((res: any) => {
        const list = Array.isArray(res) ? res : res?.results || [];
        setCohortsList(list.map((c: any) => ({ id: c.id, name: c.name })));
      })
      .catch(() => {});

    SupportTicketService.getInstance()
      .getAnnouncements()
      .then((list) => setPlatformAnnouncements((list || []).slice(0, 3)))
      .catch(() => {});
  }, []);

  // Fetch real exam sessions from database
  const fetchSessions = useCallback(async () => {
    try {
      setIsSessionsLoading(true);
      const params: Record<string, any> = {};

      if (stageFilter !== 'ALL') {
        params.stage = stageFilter;
      }

      if (trackFilter !== 'ALL') {
        params.track = trackFilter;
      }
      if (cohortFilter !== 'ALL') {
        params.cohort_id = cohortFilter;
      }
      if (passedFilter !== 'ALL') {
        params.passed = passedFilter;
      }
      if (dateFrom) {
        params.date_from = dateFrom;
      }
      if (dateTo) {
        params.date_to = dateTo;
      }
      if (searchQuery.trim()) {
        params.search = searchQuery.trim();
      }

      const res = await adminService.getExamSessions(params);
      const list = res.results || [];
      setSessions(list);
      if (list.length > 0) {
        setSelectedSessionId((prev) => (prev && list.some((x) => x.id === prev) ? prev : list[0].id));
      } else {
        setSelectedSessionId(null);
        setInspectDetail(null);
      }
    } catch (err) {
      console.error('Failed to fetch exam review sessions:', err);
    } finally {
      setIsSessionsLoading(false);
    }
  }, [stageFilter, trackFilter, cohortFilter, passedFilter, dateFrom, dateTo, searchQuery]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  // Load selected session detail inline whenever selection changes
  useEffect(() => {
    if (!selectedSessionId) {
      setInspectDetail(null);
      return;
    }
    let cancelled = false;
    setIsInspectLoading(true);
    setActionNotes('');
    setActionFeedback(null);
    adminService
      .getExamSessionDetail(selectedSessionId)
      .then((detail) => {
        if (!cancelled) setInspectDetail(detail);
      })
      .catch((err: any) => {
        console.error('Failed to load exam detail:', err);
      })
      .finally(() => {
        if (!cancelled) setIsInspectLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSessionId]);

  const handleSelectSession = (sessionId: string) => {
    setSelectedSessionId(sessionId);
    setModalTab('QUESTIONS');
  };

  // Submit Stage 1 Adjudication (Approve or Reject)
  const handleAdjudicate = async (decision: 'APPROVE' | 'REJECT') => {
    if (!inspectDetail) return;

    if (!actionNotes.trim()) {
      setActionFeedback({
        type: 'error',
        message: t('dashboard.reviewer.commentRequired'),
      });
      return;
    }

    setIsSubmittingAction(true);
    setActionFeedback(null);

    try {
      await adminService.executeExamStageAction(
        inspectDetail.id,
        'BOARD_DECISION',
        decision,
        actionNotes.trim()
      );

      setActionFeedback({
        type: 'success',
        message:
          decision === 'APPROVE'
            ? 'Exam certified and successfully forwarded to Stage 2 Training Admin audit.'
            : 'Exam disqualified and marked as REJECTED in the audit registry.',
      });

      // Reload detail to update modal state
      const updated = await adminService.getExamSessionDetail(inspectDetail.id);
      setInspectDetail(updated);

      // Refresh list and stats
      fetchSessions();
      loadStats();
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Adjudication action failed.';
      setActionFeedback({ type: 'error', message: msg });
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const questionsList = (inspectDetail as any)?.session_questions || inspectDetail?.questions || [];
  const proctoringEvents = inspectDetail?.proctoring_events || [];

  const getEventSeverity = (evt: any): 'FLAG' | 'ATTENTION' | 'INFO' => {
    const sev = String(evt?.severity || '').toUpperCase();
    if (sev === 'FLAG' || sev === 'ATTENTION' || sev === 'INFO') return sev as any;
    if (evt?.is_violation) return 'FLAG';
    if (['IDLE_ACTIVITY', 'IDLE_VIDEO', 'IDLE_SNAPSHOT'].includes(String(evt?.event_type || '').toUpperCase())) return 'ATTENTION';
    return 'INFO';
  };

  const galleryImages = useMemo(() => {
    const items: Array<{ url: string; label: string; filename: string }> = [];
    const profileUrl = (inspectDetail as any)?.student_profile_photo;
    const identityUrl = (inspectDetail as any)?.identity_image;
    if (profileUrl) {
      items.push({ url: profileUrl, label: t('dashboard.reviewer.profilePhoto'), filename: 'profile-photo.jpg' });
    }
    if (identityUrl) {
      items.push({ url: identityUrl, label: t('dashboard.reviewer.identitySelfie'), filename: 'identity-selfie.jpg' });
    }
    const filtered =
      proctorFilter === 'ALL'
        ? proctoringEvents
        : proctoringEvents.filter((e: any) => getEventSeverity(e) === proctorFilter);
    filtered
      .filter((e: any) => Boolean(e.snapshot_image))
      .forEach((snap: any, idx: number) => {
        const timeStr = snap.created_at
          ? new Date(snap.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
          : '';
        const name = String(snap.event_type || 'SNAPSHOT').replace(/_/g, ' ');
        items.push({
          url: snap.snapshot_image,
          label: timeStr ? `${timeStr} • ${name}` : name,
          filename: `evidence-${idx + 1}-${String(snap.event_type || 'snapshot').toLowerCase()}.jpg`,
        });
      });
    return items;
  }, [inspectDetail, proctoringEvents, proctorFilter, t]);

  const closeLightbox = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    setIsLightboxFullscreen(false);
    setLightboxIndex(null);
  }, []);

  const toggleLightboxFullscreen = async () => {
    try {
      if (!document.fullscreenElement && lightboxRef.current) {
        await lightboxRef.current.requestFullscreen();
        setIsLightboxFullscreen(true);
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsLightboxFullscreen(false);
      }
    } catch {
      // Ignore browser fullscreen errors
    }
  };

  useEffect(() => {
    const onFsChange = () => setIsLightboxFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') setLightboxIndex((i) => (i !== null && i > 0 ? i - 1 : i));
      else if (e.key === 'ArrowRight') setLightboxIndex((i) => (i !== null && i < galleryImages.length - 1 ? i + 1 : i));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, galleryImages.length, closeLightbox]);

  return (
    <div style={{ width: '100%', margin: 0, display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* ── Caseload Summary ───────────────────────────────────────────── */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '36px', padding: '4px 0' }}>
        {[
          { key: 'PENDING', label: t('dashboard.reviewer.summaryPending'), value: stats?.pending_queue_count ?? 0 },
          { key: 'CERTIFIED', label: t('dashboard.reviewer.summaryCertified'), value: stats?.total_certifications_approved ?? 0 },
          { key: 'REJECTED', label: t('dashboard.reviewer.summaryRejected'), value: stats?.total_violations_confirmed ?? 0 },
          { key: 'ALL', label: t('dashboard.reviewer.summaryTotal'), value: stats?.total_reviews_completed ?? 0 },
        ].map((item) => (
          <div key={item.key}>
            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              {item.label}
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px' }}>
              {item.value}
            </div>
          </div>
        ))}
      </div>

      {/* ── Platform Announcements (Read-only) ─────────────────────────── */}
      {platformAnnouncements.length > 0 && (
        <div
          style={{
            background: 'var(--bg-surface)',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-subtle)',
            padding: '14px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              <Bell size={15} color="var(--primary)" />
              <span>{t('admin.sidebar.announcements')}</span>
            </div>
            <Link
              to="/announcements"
              style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--primary)', textDecoration: 'none' }}
            >
              {t('announcements.viewAll')} →
            </Link>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px' }}>
            {platformAnnouncements.map((ann) => (
              <Link
                key={ann.id}
                to={`/announcements?id=${ann.id}`}
                style={{
                  textDecoration: 'none',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  <span>{ann.author_name || ann.author}</span>
                  <span>{ann.date}</span>
                </div>
                <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {ann.title}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ── Filter Bar ─────────────────────────────────────────────────── */}
      <div
        style={{
          background: 'var(--bg-surface)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-subtle)',
          padding: '14px 18px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          {/* Search Box */}
          <div style={{ position: 'relative', width: '260px', maxWidth: '100%' }}>
            <Search
              size={16}
              style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              placeholder={t('dashboard.reviewer.searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '7px 12px 7px 36px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
                fontSize: '0.84rem',
                outline: 'none',
              }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: '0.8rem',
                }}
              >
                ✕
              </button>
            )}
          </div>

          {/* Filter Dropdowns & Dates */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as any)}
              aria-label="Stage"
              style={{
                padding: '7px 10px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
                fontSize: '0.83rem',
                outline: 'none',
              }}
            >
              <option value="BOARD_REVIEW">{t('dashboard.reviewer.tabPending')}</option>
              <option value="FLAGGED">{t('dashboard.reviewer.tabFlagged')}</option>
              <option value="TRAINING_REVIEW">{t('dashboard.reviewer.tabTraining')}</option>
              <option value="SYSTEM_REVIEW">{t('dashboard.reviewer.systemApproval')}</option>
              <option value="APPROVED">{t('dashboard.reviewer.tabCertified')}</option>
              <option value="PUBLISHED">{t('dashboard.reviewer.tabPublished')}</option>
              <option value="REJECTED">{t('dashboard.reviewer.tabRejected')}</option>
              <option value="ALL">{t('dashboard.reviewer.tabAll')}</option>
            </select>

            <select
              value={trackFilter}
              onChange={(e) => setTrackFilter(e.target.value as any)}
              aria-label="Track"
              style={{
                padding: '7px 10px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
                fontSize: '0.83rem',
                outline: 'none',
              }}
            >
              <option value="ALL">{t('dashboard.reviewer.allTracks')}</option>
              <option value="STUDENT">{t('dashboard.reviewer.trackStudent')}</option>
              <option value="PUBLIC">{t('dashboard.reviewer.trackPublic')}</option>
              <option value="GUEST">{t('dashboard.reviewer.trackGuest')}</option>
              <option value="B2B">{t('dashboard.reviewer.trackEnterprise')}</option>
            </select>

            {cohortsList.length > 0 && (
              <select
                value={cohortFilter}
                onChange={(e) => setCohortFilter(e.target.value)}
                aria-label="Cohort"
                style={{
                  padding: '7px 10px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                  fontSize: '0.83rem',
                  outline: 'none',
                  maxWidth: '180px',
                }}
              >
                <option value="ALL">{t('dashboard.reviewer.allCohorts')}</option>
                {cohortsList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}

            <select
              value={passedFilter}
              onChange={(e) => setPassedFilter(e.target.value as any)}
              aria-label="Result"
              style={{
                padding: '7px 10px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
                fontSize: '0.83rem',
                outline: 'none',
              }}
            >
              <option value="ALL">{t('dashboard.reviewer.allResults')}</option>
              <option value="true">{t('dashboard.reviewer.passed')}</option>
              <option value="false">{t('dashboard.reviewer.failed')}</option>
            </select>

            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="From date"
              style={{
                padding: '6px 10px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
                fontSize: '0.82rem',
                outline: 'none',
              }}
            />

            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="To date"
              style={{
                padding: '6px 10px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
                fontSize: '0.82rem',
                outline: 'none',
              }}
            />

            {(searchQuery || stageFilter !== 'BOARD_REVIEW' || trackFilter !== 'ALL' || cohortFilter !== 'ALL' || passedFilter !== 'ALL' || dateFrom || dateTo) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStageFilter('BOARD_REVIEW');
                  setTrackFilter('ALL');
                  setCohortFilter('ALL');
                  setPassedFilter('ALL');
                  setDateFrom('');
                  setDateTo('');
                }}
                className="btn btn-secondary btn-sm"
                style={{ fontSize: '0.8rem', padding: '6px 10px' }}
              >
                {t('dashboard.reviewer.clearFilters')}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                fetchSessions();
                loadStats();
              }}
              disabled={isSessionsLoading}
              className="btn btn-secondary btn-sm"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.8rem',
                padding: '6px 12px',
              }}
            >
              <RefreshCw size={13} className={isSessionsLoading ? 'spin' : ''} />
              <span>{t('dashboard.reviewer.refresh')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── 4. Split-Pane Review Studio (Left: Students Panel, Right: Review Workspace) ── */}
      <div className="reviewer-studio-grid">
        {/* Left Panel: Candidate List */}
        <div
          style={{
            background: 'var(--bg-surface)',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-subtle)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            maxHeight: '75vh',
          }}
        >
          <div
            style={{
              padding: '12px 14px',
              borderBottom: '1px solid var(--border-subtle)',
              background: 'var(--bg-surface-elevated)',
              fontSize: '0.78rem',
              fontWeight: 700,
              color: 'var(--text-secondary)',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}
          >
            {t('dashboard.reviewer.colCandidate')} ({sessions.length})
          </div>

          <div style={{ overflowY: 'auto', flex: 1 }}>
            {isSessionsLoading ? (
              <div style={{ padding: '36px 16px', textAlign: 'center' }}>
                <Spinner message="Loading..." />
              </div>
            ) : sessions.length > 0 ? (
              sessions.map((s) => {
                const isSelected = selectedSessionId === s.id;
                const displayName = s.student_name && s.student_name !== 'Candidate'
                  ? s.student_name
                  : (s.student_phone || s.student_code || '—');

                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSelectSession(s.id)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '12px 14px',
                      border: 'none',
                      borderBottom: '1px solid var(--border-subtle)',
                      borderLeft: isSelected ? '3px solid #3B82F6' : '3px solid transparent',
                      background: isSelected ? 'var(--bg-surface-elevated)' : 'transparent',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%',
                          background: 'var(--bg-surface-elevated)',
                          border: '1px solid var(--border-subtle)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          fontSize: '0.74rem',
                          color: 'var(--text-primary)',
                          flexShrink: 0,
                        }}
                      >
                        {displayName.slice(0, 2).toUpperCase()}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontWeight: 700,
                            fontSize: '0.86rem',
                            color: 'var(--text-primary)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {displayName}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          {s.track || '—'}{s.cohort_name ? ` • ${s.cohort_name}` : ''}
                        </div>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {s.score ?? '—'}/{s.total_questions}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: (s.violation_count ?? 0) > 0 ? '#F59E0B' : 'var(--text-muted)', fontWeight: (s.violation_count ?? 0) > 0 ? 600 : 400 }}>
                        {(s.violation_count ?? 0) === 0 ? '0 Flags' : `${s.violation_count} Flags`}
                      </div>
                    </div>
                  </button>
                );
              })
            ) : (
              <div style={{ padding: '36px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                {t('dashboard.reviewer.noPendingExams')}
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Selected Student Review Workspace */}
        <div
          style={{
            background: 'var(--bg-surface)',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-subtle)',
            minHeight: '420px',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {!selectedSessionId ? (
            <div style={{ padding: '64px 24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              {sessions.length > 0 ? 'Select a student from the left panel to review.' : t('dashboard.reviewer.noPendingExams')}
            </div>
          ) : isInspectLoading || !inspectDetail ? (
            <div style={{ padding: '64px 24px', textAlign: 'center' }}>
              <Spinner message="Loading exam details..." />
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', padding: '20px 22px' }}>
              {/* Feedback Banner */}
              {actionFeedback && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'var(--bg-surface-elevated)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-medium)',
                  }}
                >
                  {actionFeedback.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
                  <span>{actionFeedback.message}</span>
                </div>
              )}

              {/* 3-Stage Pipeline Strip */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
                <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-surface-elevated)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                    <span>STAGE 1</span>
                    <span>{inspectDetail.board_decision || (inspectDetail.status === 'BOARD_REVIEW' || inspectDetail.status === 'FLAGGED' ? 'Active' : '—')}</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.84rem', marginTop: '3px', color: 'var(--text-primary)' }}>Board Reviewer</div>
                  {inspectDetail.board_notes && (
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: '3px', fontStyle: 'italic' }}>
                      "{inspectDetail.board_notes}"
                    </div>
                  )}
                </div>

                <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-surface-elevated)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                    <span>STAGE 2</span>
                    <span>{inspectDetail.training_decision || (inspectDetail.status === 'TRAINING_REVIEW' ? 'Active' : 'Pending')}</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.84rem', marginTop: '3px', color: 'var(--text-primary)' }}>Training Admin</div>
                  {inspectDetail.training_notes && (
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: '3px', fontStyle: 'italic' }}>
                      "{inspectDetail.training_notes}"
                    </div>
                  )}
                </div>

                <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-surface-elevated)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                    <span>STAGE 3</span>
                    <span>
                      {inspectDetail.certificate_number
                        ? 'Certified'
                        : inspectDetail.status === 'REJECTED'
                        ? 'Rejected'
                        : inspectDetail.status === 'APPROVED' || inspectDetail.status === 'PUBLISHED'
                        ? 'Approved'
                        : inspectDetail.status === 'SYSTEM_REVIEW'
                        ? 'Active'
                        : 'Pending'}
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.84rem', marginTop: '3px', color: 'var(--text-primary)' }}>System Admin</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: '3px' }}>
                    {inspectDetail.certificate_number || '—'}
                  </div>
                </div>
              </div>

              {/* Workspace Sub-Tabs: Questions vs Proctoring */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-subtle)' }}>
                <button
                  type="button"
                  onClick={() => setModalTab('QUESTIONS')}
                  style={{
                    padding: '8px 14px',
                    background: 'none',
                    border: 'none',
                    borderBottom: modalTab === 'QUESTIONS' ? '2px solid var(--text-primary)' : '2px solid transparent',
                    color: modalTab === 'QUESTIONS' ? 'var(--text-primary)' : 'var(--text-secondary)',
                    fontWeight: modalTab === 'QUESTIONS' ? 700 : 500,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                  }}
                >
                  Questions ({questionsList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setModalTab('PROCTORING')}
                  style={{
                    padding: '8px 14px',
                    background: 'none',
                    border: 'none',
                    borderBottom: modalTab === 'PROCTORING' ? '2px solid var(--text-primary)' : '2px solid transparent',
                    color: modalTab === 'PROCTORING' ? 'var(--text-primary)' : 'var(--text-secondary)',
                    fontWeight: modalTab === 'PROCTORING' ? 700 : 500,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                  }}
                >
                  {t('dashboard.reviewer.colProctoring')} ({inspectDetail.violation_count ?? 0})
                </button>
              </div>

              {/* Tab 1: Question Breakdown */}
              {modalTab === 'QUESTIONS' && (
                <div style={{ border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', maxHeight: '360px', overflowY: 'auto' }}>
                  {questionsList.length > 0 ? (
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                      <thead>
                        <tr style={{ background: 'var(--bg-surface-elevated)', borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-secondary)', textAlign: 'left' }}>
                          <th style={{ padding: '8px 12px', width: '36px' }}>#</th>
                          <th style={{ padding: '8px 12px' }}>Question</th>
                          <th style={{ padding: '8px 12px', width: '80px' }}>Selected</th>
                          <th style={{ padding: '8px 12px', width: '80px' }}>Key</th>
                          <th style={{ padding: '8px 12px', textAlign: 'right', width: '90px' }}>Result</th>
                        </tr>
                      </thead>
                      <tbody>
                        {questionsList.map((q: any) => {
                          const isCorrect = q.is_correct ?? (q.selected_option && q.selected_option === q.correct_option);
                          return (
                            <tr key={q.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                              <td style={{ padding: '9px 12px', color: 'var(--text-muted)', fontWeight: 600 }}>{q.sequence_number}</td>
                              <td style={{ padding: '9px 12px' }}>
                                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{q.question_text}</div>
                                {q.question_text_kinyarwanda && (
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>{q.question_text_kinyarwanda}</div>
                                )}
                              </td>
                              <td style={{ padding: '9px 12px', fontWeight: 700, color: 'var(--text-primary)' }}>{q.selected_option || '—'}</td>
                              <td style={{ padding: '9px 12px', fontWeight: 600, color: 'var(--text-secondary)' }}>{q.correct_option}</td>
                              <td style={{ padding: '9px 12px', textAlign: 'right', fontWeight: 600, color: isCorrect ? '#10B981' : '#EF4444' }}>
                                {isCorrect ? 'Correct' : 'Incorrect'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  ) : (
                    <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>
                      No question responses recorded for this session.
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: Proctoring Evidence & Timeline */}
              {modalTab === 'PROCTORING' && (() => {
                const getSeverity = (evt: any): 'FLAG' | 'ATTENTION' | 'INFO' => {
                  const sev = String(evt?.severity || '').toUpperCase();
                  if (sev === 'FLAG' || sev === 'ATTENTION' || sev === 'INFO') return sev as any;
                  if (evt?.is_violation) return 'FLAG';
                  if (['IDLE_ACTIVITY', 'IDLE_VIDEO', 'IDLE_SNAPSHOT'].includes(String(evt?.event_type || '').toUpperCase())) return 'ATTENTION';
                  return 'INFO';
                };

                const flagEvents = proctoringEvents.filter((e: any) => getSeverity(e) === 'FLAG');
                const attnEvents = proctoringEvents.filter((e: any) => getSeverity(e) === 'ATTENTION');
                const infoEvents = proctoringEvents.filter((e: any) => getSeverity(e) === 'INFO');
                const filteredEvents =
                  proctorFilter === 'ALL'
                    ? proctoringEvents
                    : proctoringEvents.filter((e: any) => getSeverity(e) === proctorFilter);

                const identityUrl = (inspectDetail as any).identity_image;
                const profileUrl = (inspectDetail as any).student_profile_photo;
                const audioClips = filteredEvents.filter(
                  (e: any) => e.media_file && ['INITIAL_AUDIO', 'TAB_SWITCH_AUDIO'].includes(String(e.event_type || '').toUpperCase())
                );
                const videoClips = filteredEvents.filter(
                  (e: any) => e.media_file && String(e.event_type || '').toUpperCase() === 'IDLE_VIDEO'
                );
                const snapshots = filteredEvents.filter((e: any) => Boolean(e.snapshot_image));

                return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {/* Summary Strip */}
                  <div
                    style={{
                      padding: '12px 16px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                      borderLeft: `3px solid ${(inspectDetail.violation_count ?? 0) > 0 ? '#EF4444' : attnEvents.length > 0 ? '#F59E0B' : '#10B981'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.84rem', color: flagEvents.length > 0 ? '#EF4444' : 'var(--text-primary)' }}>
                        {flagEvents.length} {t('dashboard.reviewer.filterFlags')}
                      </span>
                      <span style={{ fontWeight: 700, fontSize: '0.84rem', color: attnEvents.length > 0 ? '#F59E0B' : 'var(--text-secondary)' }}>
                        {attnEvents.length} {t('dashboard.reviewer.filterAttention')}
                      </span>
                      <span style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {infoEvents.length} {t('dashboard.reviewer.filterRoutine')}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {t('dashboard.reviewer.integrityScore')}: {(inspectDetail as any).integrity_score ?? 100}%
                    </div>
                  </div>

                  {/* Filter Pills */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    {([
                      { key: 'ALL', label: `${t('dashboard.reviewer.filterAll')} (${proctoringEvents.length})` },
                      { key: 'FLAG', label: `${t('dashboard.reviewer.filterFlags')} (${flagEvents.length})` },
                      { key: 'ATTENTION', label: `${t('dashboard.reviewer.filterAttention')} (${attnEvents.length})` },
                      { key: 'INFO', label: `${t('dashboard.reviewer.filterRoutine')} (${infoEvents.length})` },
                    ] as const).map((pill) => {
                      const active = proctorFilter === pill.key;
                      return (
                        <button
                          key={pill.key}
                          type="button"
                          onClick={() => setProctorFilter(pill.key)}
                          style={{
                            padding: '5px 12px',
                            borderRadius: '9999px',
                            border: active ? '1px solid var(--text-primary)' : '1px solid var(--border-subtle)',
                            background: active ? 'var(--text-primary)' : 'var(--bg-surface-elevated)',
                            color: active ? 'var(--bg-surface)' : 'var(--text-secondary)',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {pill.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Audio Clips (Mandatory 30s + Tab-Switch 10s) */}
                  {audioClips.length > 0 && (
                    <div style={{ border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {t('dashboard.reviewer.audioClips')} ({audioClips.length})
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '10px' }}>
                        {audioClips.map((clip: any, idx: number) => {
                          const isFlag = getSeverity(clip) === 'FLAG';
                          return (
                            <div key={clip.id || idx} style={{ padding: '8px 10px', borderRadius: '8px', background: 'var(--bg-surface-elevated)', border: `1px solid ${isFlag ? 'rgba(239, 68, 68, 0.4)' : 'var(--border-subtle)'}`, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.74rem' }}>
                                <span style={{ fontWeight: 700, color: isFlag ? '#EF4444' : 'var(--text-primary)' }}>
                                  {String(clip.event_type || '').replace(/_/g, ' ')}
                                </span>
                                <span style={{ color: 'var(--text-muted)' }}>
                                  {clip.created_at ? new Date(clip.created_at).toLocaleTimeString() : '—'}
                                </span>
                              </div>
                              <audio controls preload="none" src={clip.media_file} style={{ width: '100%', height: '32px' }} />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Idle Videos (10s Webcam Clips - Attention) */}
                  {videoClips.length > 0 && (
                    <div style={{ border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#F59E0B' }}>
                        {t('dashboard.reviewer.idleVideos')} ({videoClips.length})
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                        {videoClips.map((clip: any, idx: number) => (
                          <div key={clip.id || idx} style={{ padding: '8px', borderRadius: '8px', background: 'var(--bg-surface-elevated)', border: '1px solid rgba(245, 158, 11, 0.35)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem' }}>
                              <span style={{ fontWeight: 700, color: '#F59E0B' }}>
                                {t('dashboard.reviewer.tierAttention')} #{clip.sequence_number ?? idx}
                              </span>
                              <span style={{ color: 'var(--text-muted)' }}>
                                {clip.created_at ? new Date(clip.created_at).toLocaleTimeString() : '—'}
                              </span>
                            </div>
                            <video controls preload="none" src={clip.media_file} style={{ width: '100%', maxHeight: '150px', borderRadius: '6px', background: '#000' }} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Identity Selfie vs Profile Photo & Captured Evidence */}
                  {(identityUrl || profileUrl || snapshots.length > 0) && (
                    <div style={{ border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        <Camera size={15} />
                        <span>{t('dashboard.reviewer.evidenceGallery')} ({snapshots.length})</span>
                      </div>
                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        {profileUrl && (
                          <button type="button" onClick={() => { const idx = galleryImages.findIndex((g) => g.url === profileUrl); setLightboxIndex(idx >= 0 ? idx : 0); }} style={{ padding: 0, border: '1px solid var(--border-subtle)', borderRadius: '8px', overflow: 'hidden', width: '112px', background: '#000', cursor: 'pointer', display: 'flex', flexDirection: 'column' }}>
                            <img src={profileUrl} alt="Profile Photo" style={{ width: '100%', height: '74px', objectFit: 'cover' }} />
                            <span style={{ fontSize: '0.68rem', color: 'var(--text-primary)', padding: '2px 4px', background: 'var(--bg-surface-elevated)', width: '100%' }}>
                              {t('dashboard.reviewer.profilePhoto')}
                            </span>
                          </button>
                        )}
                        {identityUrl && (
                          <button type="button" onClick={() => { const idx = galleryImages.findIndex((g) => g.url === identityUrl); setLightboxIndex(idx >= 0 ? idx : 0); }} style={{ padding: 0, border: '2px solid var(--text-primary)', borderRadius: '8px', overflow: 'hidden', width: '112px', background: '#000', cursor: 'pointer', display: 'flex', flexDirection: 'column' }}>
                            <img src={identityUrl} alt="Identity Selfie" style={{ width: '100%', height: '74px', objectFit: 'cover' }} />
                            <span style={{ fontSize: '0.68rem', color: 'var(--text-primary)', padding: '2px 4px', background: 'var(--bg-surface-elevated)', width: '100%' }}>
                              {t('dashboard.reviewer.identitySelfie')}
                            </span>
                          </button>
                        )}
                        {snapshots.map((snap: any, idx: number) => {
                          const sev = getSeverity(snap);
                          const borderCol = sev === 'FLAG' ? 'rgba(239, 68, 68, 0.7)' : sev === 'ATTENTION' ? 'rgba(245, 158, 11, 0.7)' : 'var(--border-subtle)';
                          return (
                            <button key={snap.id || idx} type="button" onClick={() => { const gIdx = galleryImages.findIndex((g) => g.url === snap.snapshot_image); setLightboxIndex(gIdx >= 0 ? gIdx : 0); }} style={{ padding: 0, border: `1px solid ${borderCol}`, borderRadius: '8px', overflow: 'hidden', width: '112px', background: '#000', cursor: 'pointer', display: 'flex', flexDirection: 'column' }}>
                              <img src={snap.snapshot_image} alt={snap.event_type} style={{ width: '100%', height: '74px', objectFit: 'cover' }} />
                              <span style={{ fontSize: '0.66rem', color: 'var(--text-primary)', padding: '2px 4px', background: 'var(--bg-surface-elevated)', width: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {snap.created_at ? new Date(snap.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''} {String(snap.event_type || '').replace(/_/g, ' ')}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Events Timeline */}
                  <div style={{ border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', maxHeight: '260px', overflowY: 'auto' }}>
                    {filteredEvents.length > 0 ? (
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                        <thead>
                          <tr style={{ background: 'var(--bg-surface-elevated)', borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-secondary)', textAlign: 'left' }}>
                            <th style={{ padding: '8px 12px' }}>Time</th>
                            <th style={{ padding: '8px 12px' }}>Event</th>
                            <th style={{ padding: '8px 12px' }}>Type</th>
                            <th style={{ padding: '8px 12px' }}>Details</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredEvents.map((evt) => {
                            const sev = getSeverity(evt);
                            const typeColor = sev === 'FLAG' ? '#EF4444' : sev === 'ATTENTION' ? '#F59E0B' : 'var(--text-secondary)';
                            const typeLabel = sev === 'FLAG' ? t('dashboard.reviewer.tierFlag') : sev === 'ATTENTION' ? t('dashboard.reviewer.tierAttention') : t('dashboard.reviewer.tierInfo');
                            return (
                              <tr key={evt.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                                <td style={{ padding: '9px 12px', color: 'var(--text-muted)' }}>{evt.created_at ? new Date(evt.created_at).toLocaleTimeString() : '—'}</td>
                                <td style={{ padding: '9px 12px', fontWeight: 700, color: 'var(--text-primary)' }}>{String(evt.event_type || '').replace(/_/g, ' ')}</td>
                                <td style={{ padding: '9px 12px', color: typeColor, fontWeight: sev !== 'INFO' ? 700 : 500 }}>{typeLabel}</td>
                                <td style={{ padding: '9px 12px', color: 'var(--text-secondary)' }}>{formatProctorMeta(evt.metadata)}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    ) : (
                      <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>
                        {t('dashboard.reviewer.noEvents')}
                      </div>
                    )}
                  </div>
                </div>
                );
              })()}

              {/* Stage 1 Decision Panel */}
              <div style={{ background: 'var(--bg-surface-elevated)', borderRadius: 'var(--radius-lg)', padding: '16px 18px', border: '1px solid var(--border-subtle)' }}>
                {inspectDetail.status === 'BOARD_REVIEW' || inspectDetail.status === 'SUBMITTED' || inspectDetail.status === 'FLAGGED' ? (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <ShieldAlert size={16} />
                      <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                        {t('dashboard.reviewer.stageOneTitle')}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '0 0 10px 0' }}>
                      {t('dashboard.reviewer.stageOneHelp')}
                    </p>
                    <textarea
                      rows={3}
                      placeholder={t('dashboard.reviewer.remarksPlaceholder')}
                      value={actionNotes}
                      onChange={(e) => setActionNotes(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--text-primary)',
                        fontSize: '0.84rem',
                        outline: 'none',
                        resize: 'vertical',
                        marginBottom: '10px',
                      }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        disabled={isSubmittingAction || !actionNotes.trim()}
                        onClick={() => handleAdjudicate('REJECT')}
                        className="btn btn-secondary btn-md"
                        style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', color: '#EF4444', borderColor: 'rgba(239, 68, 68, 0.45)', opacity: !actionNotes.trim() ? 0.55 : 1 }}
                      >
                        <XCircle size={15} />
                        <span>{t('dashboard.reviewer.disqualifyBtn')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isSubmittingAction || !actionNotes.trim()}
                        onClick={() => handleAdjudicate('APPROVE')}
                        className="btn btn-primary btn-md"
                        style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', background: '#10B981', borderColor: '#10B981', color: '#FFFFFF', opacity: !actionNotes.trim() ? 0.55 : 1 }}
                      >
                        <CheckCircle2 size={15} />
                        <span>{t('dashboard.reviewer.certifyBtn')}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <CheckCircle2 size={18} />
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      <strong style={{ color: 'var(--text-primary)' }}>{inspectDetail.status}</strong>
                      {inspectDetail.board_notes ? ` — "${inspectDetail.board_notes}"` : ''}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      {lightboxIndex !== null && galleryImages[lightboxIndex] && (() => {
        const currentImg = galleryImages[lightboxIndex];
        const hasPrev = lightboxIndex > 0;
        const hasNext = lightboxIndex < galleryImages.length - 1;
        const handleDownload = async () => {
          try {
            const resp = await fetch(currentImg.url);
            const blob = await resp.blob();
            const objUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = objUrl;
            a.download = currentImg.filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(objUrl);
          } catch {
            window.open(currentImg.url, '_blank', 'noopener,noreferrer');
          }
        };
        return (
          <div
            ref={lightboxRef}
            onClick={closeLightbox}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0,0,0,0.9)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 10050,
              padding: '20px',
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: isLightboxFullscreen ? '94vw' : 'min(1120px, 90vw)',
                height: isLightboxFullscreen ? '90vh' : '82vh',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              {/* Controls directly on top of the image frame */}
              <div
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  color: '#FFFFFF',
                  flexShrink: 0,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.88rem', fontWeight: 700 }}>
                  <span>{currentImg.label}</span>
                  <span style={{ color: 'rgba(255,255,255,0.6)', fontWeight: 600 }}>
                    {lightboxIndex + 1} / {galleryImages.length}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={handleDownload}
                    title="Download"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid rgba(255,255,255,0.2)',
                      background: 'rgba(255,255,255,0.1)',
                      color: '#FFFFFF',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <Download size={15} />
                    <span>Download</span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleLightboxFullscreen}
                    title={isLightboxFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid rgba(255,255,255,0.2)',
                      background: 'rgba(255,255,255,0.1)',
                      color: '#FFFFFF',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {isLightboxFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                    <span>{isLightboxFullscreen ? 'Exit' : 'Fullscreen'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={closeLightbox}
                    title="Close"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      border: '1px solid rgba(255,255,255,0.2)',
                      background: 'rgba(255,255,255,0.1)',
                      color: '#FFFFFF',
                      cursor: 'pointer',
                    }}
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Fixed-size Image Stage with Stationary Prev/Next */}
              <div
                style={{
                  position: 'relative',
                  flex: 1,
                  width: '100%',
                  minHeight: 0,
                  background: '#090D16',
                  borderRadius: '10px',
                  border: '1px solid rgba(255,255,255,0.18)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                <button
                  type="button"
                  disabled={!hasPrev}
                  onClick={() => hasPrev && setLightboxIndex(lightboxIndex - 1)}
                  title="Previous"
                  style={{
                    position: 'absolute',
                    left: '14px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    zIndex: 2,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '44px',
                    height: '44px',
                    borderRadius: '9999px',
                    border: '1px solid rgba(255,255,255,0.28)',
                    background: hasPrev ? 'rgba(15,23,42,0.78)' : 'rgba(15,23,42,0.35)',
                    color: hasPrev ? '#FFFFFF' : 'rgba(255,255,255,0.3)',
                    cursor: hasPrev ? 'pointer' : 'not-allowed',
                  }}
                >
                  <ChevronLeft size={22} />
                </button>

                <img
                  src={currentImg.url}
                  alt={currentImg.label}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                  }}
                />

                <button
                  type="button"
                  disabled={!hasNext}
                  onClick={() => hasNext && setLightboxIndex(lightboxIndex + 1)}
                  title="Next"
                  style={{
                    position: 'absolute',
                    right: '14px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    zIndex: 2,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '44px',
                    height: '44px',
                    borderRadius: '9999px',
                    border: '1px solid rgba(255,255,255,0.28)',
                    background: hasNext ? 'rgba(15,23,42,0.78)' : 'rgba(15,23,42,0.35)',
                    color: hasNext ? '#FFFFFF' : 'rgba(255,255,255,0.3)',
                    cursor: hasNext ? 'pointer' : 'not-allowed',
                  }}
                >
                  <ChevronRight size={22} />
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default BoardReviewerDashboard;
