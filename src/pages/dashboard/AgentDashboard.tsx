import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  RefreshCw,
  CheckCircle2,
  XCircle,
  Send,
  X,
} from 'lucide-react';
import { useTranslation } from '../../context/I18nContext';
import { useToast } from '../../context/ToastContext';
import {
  AgentKioskService,
  type AgentDashboardDTO,
  type AgentClientDTO,
  type AgentCommissionDTO,
  type AgentBookingOrderDTO,
} from '../../core/services/AgentKioskService';
import { Spinner } from '../../components/common/Spinner';

type AgentTab = 'overview' | 'clients' | 'bookings' | 'commissions';

export const AgentDashboard: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { success: toastSuccess, error: toastError } = useToast();
  const agentService = AgentKioskService.getInstance();

  const [activeTab, setActiveTab] = useState<AgentTab>('overview');
  const [dashboard, setDashboard] = useState<AgentDashboardDTO | null>(null);
  const [clients, setClients] = useState<AgentClientDTO[]>([]);
  const [commissions, setCommissions] = useState<AgentCommissionDTO[]>([]);
  const [bookings, setBookings] = useState<AgentBookingOrderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Modals
  const [showOnboardModal, setShowOnboardModal] = useState(false);
  const [onboardForm, setOnboardForm] = useState({
    first_name: '',
    last_name: '',
    phone_number: '',
    email: '',
    role: 'GUEST' as 'GUEST' | 'STUDENT',
  });
  const [submittingOnboard, setSubmittingOnboard] = useState(false);

  const [showServiceModal, setShowServiceModal] = useState(false);
  const [serviceForm, setServiceForm] = useState({
    client_phone: '',
    service_type: '',
    service_reference: '',
    notes: '',
  });
  const [submittingService, setSubmittingService] = useState(false);

  const [completingBooking, setCompletingBooking] = useState<AgentBookingOrderDTO | null>(null);
  const [bookingCompleteForm, setBookingCompleteForm] = useState({
    irembo_billing_number: '',
    confirmed_test_date: '',
    confirmed_test_time: '',
    confirmed_venue: '',
    agent_notes: '',
  });
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [requestingPayout, setRequestingPayout] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [dashData, clientData, commData, bookingData] = await Promise.all([
        agentService.getDashboard(),
        agentService.getClients(),
        agentService.getCommissions(),
        agentService.getAssignedBookings().catch(() => []),
      ]);
      setDashboard(dashData);
      setClients(clientData);
      setCommissions(commData);
      setBookings(bookingData);

      const firstPermitted = (dashData?.services || []).find((s) => s.permitted_for_agent);
      if (firstPermitted && !serviceForm.service_type) {
        setServiceForm((prev) => ({ ...prev, service_type: firstPermitted.service_type }));
      }
    } catch (err: any) {
      setLoadError(err?.message || t('common.errorOccurred'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const permittedServices = (dashboard?.services || []).filter((s) => s.permitted_for_agent);

  const handleOnboardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingOnboard) return;
    setSubmittingOnboard(true);
    try {
      await agentService.onboardClient({
        phone_number: onboardForm.phone_number.trim(),
        first_name: onboardForm.first_name.trim(),
        last_name: onboardForm.last_name.trim(),
        email: onboardForm.email.trim() || undefined,
        role: onboardForm.role,
      });
      toastSuccess(t('dashboard.agent.onboardSuccess'));
      setShowOnboardModal(false);
      setOnboardForm({ first_name: '', last_name: '', phone_number: '', email: '', role: 'GUEST' });
      await loadAll();
    } catch (err: any) {
      toastError(err?.message || t('common.errorOccurred'));
    } finally {
      setSubmittingOnboard(false);
    }
  };

  const handleServiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingService) return;
    setSubmittingService(true);
    try {
      const res = await agentService.facilitateService({
        client_phone: serviceForm.client_phone.trim(),
        service_type: serviceForm.service_type,
        service_reference: serviceForm.service_reference.trim() || undefined,
        notes: serviceForm.notes.trim() || undefined,
      });
      const earned = res?.commission_amount_rwf ?? '';
      toastSuccess(
        earned
          ? t('dashboard.agent.serviceRecorded', { amount: earned })
          : t('dashboard.agent.serviceRecordedGeneric')
      );
      setShowServiceModal(false);
      setServiceForm({
        client_phone: '',
        service_type: permittedServices[0]?.service_type || '',
        service_reference: '',
        notes: '',
      });
      await loadAll();
    } catch (err: any) {
      toastError(err?.message || t('common.errorOccurred'));
    } finally {
      setSubmittingService(false);
    }
  };

  const handleCompleteBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completingBooking || submittingBooking) return;
    setSubmittingBooking(true);
    try {
      await agentService.completeAssignedBooking(completingBooking.id, {
        irembo_billing_number: bookingCompleteForm.irembo_billing_number.trim(),
        confirmed_test_date: bookingCompleteForm.confirmed_test_date || undefined,
        confirmed_test_time: bookingCompleteForm.confirmed_test_time || undefined,
        confirmed_venue: bookingCompleteForm.confirmed_venue.trim() || undefined,
        agent_notes: bookingCompleteForm.agent_notes.trim() || undefined,
      });
      toastSuccess(t('dashboard.agent.bookingCompleted'));
      setCompletingBooking(null);
      setBookingCompleteForm({
        irembo_billing_number: '',
        confirmed_test_date: '',
        confirmed_test_time: '',
        confirmed_venue: '',
        agent_notes: '',
      });
      await loadAll();
    } catch (err: any) {
      toastError(err?.message || t('common.errorOccurred'));
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleRequestPayout = async () => {
    if (requestingPayout) return;
    setRequestingPayout(true);
    try {
      await agentService.requestPayout();
      toastSuccess(t('dashboard.agent.payoutRequested'));
    } catch (err: any) {
      toastError(err?.message || t('common.errorOccurred'));
    } finally {
      setRequestingPayout(false);
    }
  };

  if (loading && !dashboard) {
    return (
      <div style={{ padding: '48px', display: 'flex', justifyContent: 'flex-start' }}>
        <Spinner size={30} message={t('common.loading')} />
      </div>
    );
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1240px', width: '100%', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.03em' }}>
            {dashboard?.agent_code || '—'} {dashboard?.district ? `• ${dashboard.district}` : ''}
          </div>
          <h1 style={{ margin: '2px 0 0', fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            {dashboard?.business_name || t('dashboard.agent.title')}
          </h1>
          {dashboard && !dashboard.is_approved && (
            <div style={{ marginTop: '6px', fontSize: '0.82rem', fontWeight: 600, color: '#D97706' }}>
              {t('dashboard.agent.pendingApproval')}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => navigate('/pricing')}
            disabled={!dashboard?.is_approved}
            className="btn btn-primary btn-sm"
          >
            <span>Buy Exams</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/register')}
            disabled={!dashboard?.is_approved}
            className="btn btn-secondary btn-sm"
          >
            <span>Register Student</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/partner-with-us#enroll-institution')}
            disabled={!dashboard?.is_approved}
            className="btn btn-secondary btn-sm"
          >
            <span>Register Enterprise</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/booking')}
            disabled={!dashboard?.is_approved}
            className="btn btn-secondary btn-sm"
          >
            <span>Booking</span>
          </button>
          <button
            type="button"
            onClick={loadAll}
            className="btn btn-secondary btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <RefreshCw size={14} />
            <span>{t('common.refresh') || 'Refresh'}</span>
          </button>
        </div>
      </div>

      {loadError && (
        <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-md)', border: '1px solid rgba(239, 68, 68, 0.35)', color: '#EF4444', fontSize: '0.85rem' }}>
          {loadError}
        </div>
      )}

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '10px' }}>
        {([
          { key: 'overview', label: t('dashboard.agent.tabOverview') },
          { key: 'clients', label: `${t('dashboard.agent.tabClients')} (${clients.length})` },
          { key: 'bookings', label: `${t('dashboard.agent.tabBookings')} (${bookings.length})` },
          { key: 'commissions', label: `${t('dashboard.agent.tabCommissions')} (${commissions.length})` },
        ] as const).map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              style={{
                padding: '7px 14px',
                borderRadius: 'var(--radius-md)',
                border: active ? '1px solid var(--text-primary)' : '1px solid var(--border-subtle)',
                background: active ? 'var(--text-primary)' : 'var(--bg-surface)',
                color: active ? 'var(--bg-surface)' : 'var(--text-secondary)',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* 4 Minimal KPI Counters */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '16px' }}>
            <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>{t('dashboard.agent.accruedBalance')}</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '4px' }}>
                {(dashboard?.pending_balance_rwf ?? 0).toLocaleString()} RWF
              </div>
              {(dashboard?.pending_balance_rwf ?? 0) > 0 && (
                <button
                  type="button"
                  onClick={handleRequestPayout}
                  disabled={requestingPayout}
                  style={{
                    marginTop: '8px',
                    padding: '4px 10px',
                    borderRadius: '6px',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-surface-elevated)',
                    color: 'var(--text-primary)',
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    cursor: requestingPayout ? 'not-allowed' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Send size={12} />
                  <span>{t('dashboard.agent.requestPayout')}</span>
                </button>
              )}
            </div>

            <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>{t('dashboard.agent.totalPaidOut')}</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '4px' }}>
                {(dashboard?.total_paid_out_rwf ?? 0).toLocaleString()} RWF
              </div>
            </div>

            <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>{t('dashboard.agent.clientsCount')}</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '4px' }}>
                {dashboard?.total_clients_onboarded ?? 0}
              </div>
            </div>

            <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>{t('dashboard.agent.nextPayout')}</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '4px' }}>
                {t('dashboard.agent.daysRemaining', { days: dashboard?.days_until_payout ?? 30 })}
              </div>
            </div>
          </div>

          {/* Service Permissions & Commission Rates */}
          <div style={{ border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', background: 'var(--bg-surface)', overflowX: 'auto' }}>
            <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-subtle)', fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
              {t('dashboard.agent.servicesRulesTitle')}
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ background: 'var(--bg-surface-elevated)', borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '10px 14px' }}>{t('dashboard.agent.colService')}</th>
                  <th style={{ padding: '10px 14px' }}>{t('dashboard.agent.colClientFee')}</th>
                  <th style={{ padding: '10px 14px' }}>{t('dashboard.agent.colCommission')}</th>
                  <th style={{ padding: '10px 14px' }}>{t('dashboard.agent.colAccess')}</th>
                </tr>
              </thead>
              <tbody>
                {(dashboard?.services || []).map((svc) => (
                  <tr key={svc.service_type} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: 'var(--text-primary)' }}>{svc.service_name}</td>
                    <td style={{ padding: '10px 14px', color: 'var(--text-secondary)' }}>{svc.default_client_price_rwf.toLocaleString()} RWF</td>
                    <td style={{ padding: '10px 14px', fontWeight: 700, color: 'var(--text-primary)' }}>{svc.commission_fee_rwf.toLocaleString()} RWF</td>
                    <td style={{ padding: '10px 14px' }}>
                      {svc.permitted_for_agent ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#10B981', fontWeight: 600, fontSize: '0.78rem' }}>
                          <CheckCircle2 size={14} /> {t('dashboard.agent.allowed')}
                        </span>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.78rem' }}>
                          <XCircle size={14} /> {t('dashboard.agent.restricted')}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: CLIENTS */}
      {activeTab === 'clients' && (
        <div style={{ border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', background: 'var(--bg-surface)', overflowX: 'auto' }}>
          {clients.length === 0 ? (
            <div style={{ padding: '32px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>{t('dashboard.agent.noClients')}</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ background: 'var(--bg-surface-elevated)', borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '10px 14px' }}>{t('dashboard.agent.colClient')}</th>
                  <th style={{ padding: '10px 14px' }}>{t('dashboard.agent.colPhone')}</th>
                  <th style={{ padding: '10px 14px' }}>{t('dashboard.agent.colRole')}</th>
                  <th style={{ padding: '10px 14px' }}>{t('dashboard.agent.colStatus')}</th>
                  <th style={{ padding: '10px 14px' }}>{t('dashboard.agent.colDate')}</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => (
                  <tr key={c.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: 'var(--text-primary)' }}>{c.full_name}</td>
                    <td style={{ padding: '10px 14px', color: 'var(--text-secondary)' }}>{c.phone_number}</td>
                    <td style={{ padding: '10px 14px', color: 'var(--text-secondary)' }}>{c.role}</td>
                    <td style={{ padding: '10px 14px', color: 'var(--text-secondary)' }}>{c.status}</td>
                    <td style={{ padding: '10px 14px', color: 'var(--text-muted)' }}>{c.created_at ? new Date(c.created_at).toLocaleDateString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* TAB 3: ASSIGNED BOOKINGS */}
      {activeTab === 'bookings' && (
        <div style={{ border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', background: 'var(--bg-surface)', overflowX: 'auto' }}>
          {bookings.length === 0 ? (
            <div style={{ padding: '32px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>{t('dashboard.agent.noBookings')}</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ background: 'var(--bg-surface-elevated)', borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '10px 14px' }}>{t('dashboard.agent.colTicket')}</th>
                  <th style={{ padding: '10px 14px' }}>{t('dashboard.agent.colClient')}</th>
                  <th style={{ padding: '10px 14px' }}>{t('dashboard.agent.colDistrict')}</th>
                  <th style={{ padding: '10px 14px' }}>{t('dashboard.agent.colStatus')}</th>
                  <th style={{ padding: '10px 14px' }}>{t('dashboard.agent.colAction')}</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 700, color: 'var(--text-primary)' }}>{b.ticket_number}</td>
                    <td style={{ padding: '10px 14px', color: 'var(--text-secondary)' }}>
                      {b.applicant_name || '—'} {b.applicant_phone ? `(${b.applicant_phone})` : ''}
                    </td>
                    <td style={{ padding: '10px 14px', color: 'var(--text-secondary)' }}>{b.district || '—'}</td>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: 'var(--text-primary)' }}>{b.state}</td>
                    <td style={{ padding: '10px 14px' }}>
                      {b.state !== 'COMPLETED' && b.state !== 'CANCELLED' ? (
                        <button
                          type="button"
                          onClick={() => setCompletingBooking(b)}
                          className="btn btn-primary btn-sm"
                        >
                          {t('dashboard.agent.completeBookingBtn')}
                        </button>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>{b.irembo_billing_number || '—'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* TAB 4: COMMISSIONS LEDGER */}
      {activeTab === 'commissions' && (
        <div style={{ border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', background: 'var(--bg-surface)', overflowX: 'auto' }}>
          {commissions.length === 0 ? (
            <div style={{ padding: '32px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>{t('dashboard.agent.noTransactions')}</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ background: 'var(--bg-surface-elevated)', borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '10px 14px' }}>{t('dashboard.agent.colDate')}</th>
                  <th style={{ padding: '10px 14px' }}>{t('dashboard.agent.colClient')}</th>
                  <th style={{ padding: '10px 14px' }}>{t('dashboard.agent.colService')}</th>
                  <th style={{ padding: '10px 14px' }}>{t('dashboard.agent.colReference')}</th>
                  <th style={{ padding: '10px 14px' }}>{t('dashboard.agent.colCommission')}</th>
                  <th style={{ padding: '10px 14px' }}>{t('dashboard.agent.colStatus')}</th>
                </tr>
              </thead>
              <tbody>
                {commissions.map((c) => (
                  <tr key={c.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '10px 14px', color: 'var(--text-muted)' }}>{new Date(c.created_at).toLocaleDateString()}</td>
                    <td style={{ padding: '10px 14px', color: 'var(--text-primary)', fontWeight: 600 }}>
                      {c.client_name || '—'} {c.client_phone ? `(${c.client_phone})` : ''}
                    </td>
                    <td style={{ padding: '10px 14px', color: 'var(--text-secondary)' }}>{c.service_type}</td>
                    <td style={{ padding: '10px 14px', color: 'var(--text-muted)' }}>{c.service_reference || '—'}</td>
                    <td style={{ padding: '10px 14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {c.commission_amount_rwf.toLocaleString()} RWF
                    </td>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: c.status === 'PAID_OUT' ? '#10B981' : '#F59E0B' }}>
                      {c.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ONBOARD CLIENT MODAL */}
      {showOnboardModal && (
        <div
          onClick={() => setShowOnboardModal(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: '460px', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xl)', padding: '20px 24px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>{t('dashboard.agent.onboardModalTitle')}</h3>
              <button type="button" onClick={() => setShowOnboardModal(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleOnboardSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>{t('auth.firstName')}</label>
                  <input required value={onboardForm.first_name} onChange={(e) => setOnboardForm({ ...onboardForm, first_name: e.target.value })} className="input" style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>{t('auth.lastName')}</label>
                  <input required value={onboardForm.last_name} onChange={(e) => setOnboardForm({ ...onboardForm, last_name: e.target.value })} className="input" style={{ width: '100%' }} />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>{t('auth.phoneNumber')}</label>
                <input required placeholder="0788 000 000" value={onboardForm.phone_number} onChange={(e) => setOnboardForm({ ...onboardForm, phone_number: e.target.value })} className="input" style={{ width: '100%' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>{t('dashboard.agent.colRole')}</label>
                  <select value={onboardForm.role} onChange={(e) => setOnboardForm({ ...onboardForm, role: e.target.value as 'GUEST' | 'STUDENT' })} className="input" style={{ width: '100%' }}>
                    <option value="GUEST">Guest</option>
                    <option value="STUDENT">Student</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>{t('auth.email')}</label>
                  <input type="email" value={onboardForm.email} onChange={(e) => setOnboardForm({ ...onboardForm, email: e.target.value })} className="input" style={{ width: '100%' }} />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                <button type="button" onClick={() => setShowOnboardModal(false)} className="btn btn-secondary btn-sm">{t('common.cancel') || 'Cancel'}</button>
                <button type="submit" disabled={submittingOnboard} className="btn btn-primary btn-sm">{submittingOnboard ? t('common.loading') : t('dashboard.agent.submitBtn')}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FACILITATE SERVICE MODAL */}
      {showServiceModal && (
        <div
          onClick={() => setShowServiceModal(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: '460px', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xl)', padding: '20px 24px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>{t('dashboard.agent.facilitateModalTitle')}</h3>
              <button type="button" onClick={() => setShowServiceModal(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleServiceSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>{t('auth.phoneNumber')}</label>
                <input required placeholder="0788 000 000" value={serviceForm.client_phone} onChange={(e) => setServiceForm({ ...serviceForm, client_phone: e.target.value })} className="input" style={{ width: '100%' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>{t('dashboard.agent.colService')}</label>
                <select required value={serviceForm.service_type} onChange={(e) => setServiceForm({ ...serviceForm, service_type: e.target.value })} className="input" style={{ width: '100%' }}>
                  {permittedServices.map((s) => (
                    <option key={s.service_type} value={s.service_type}>
                      {s.service_name} ({s.commission_fee_rwf.toLocaleString()} RWF)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>{t('dashboard.agent.colReference')}</label>
                <input value={serviceForm.service_reference} onChange={(e) => setServiceForm({ ...serviceForm, service_reference: e.target.value })} className="input" style={{ width: '100%' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>{t('dashboard.agent.notesLabel')}</label>
                <textarea rows={2} value={serviceForm.notes} onChange={(e) => setServiceForm({ ...serviceForm, notes: e.target.value })} className="input" style={{ width: '100%' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                <button type="button" onClick={() => setShowServiceModal(false)} className="btn btn-secondary btn-sm">{t('common.cancel') || 'Cancel'}</button>
                <button type="submit" disabled={submittingService} className="btn btn-primary btn-sm">{submittingService ? t('common.loading') : t('dashboard.agent.submitBtn')}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* COMPLETE ASSIGNED BOOKING MODAL */}
      {completingBooking && (
        <div
          onClick={() => setCompletingBooking(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: '460px', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xl)', padding: '20px 24px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {t('dashboard.agent.completeBookingBtn')} • {completingBooking.ticket_number}
              </h3>
              <button type="button" onClick={() => setCompletingBooking(null)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCompleteBooking} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>{t('dashboard.agent.iremboBillingNo')}</label>
                <input required value={bookingCompleteForm.irembo_billing_number} onChange={(e) => setBookingCompleteForm({ ...bookingCompleteForm, irembo_billing_number: e.target.value })} className="input" style={{ width: '100%' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>{t('dashboard.agent.testDate')}</label>
                  <input type="date" value={bookingCompleteForm.confirmed_test_date} onChange={(e) => setBookingCompleteForm({ ...bookingCompleteForm, confirmed_test_date: e.target.value })} className="input" style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>{t('dashboard.agent.testTime')}</label>
                  <input type="time" value={bookingCompleteForm.confirmed_test_time} onChange={(e) => setBookingCompleteForm({ ...bookingCompleteForm, confirmed_test_time: e.target.value })} className="input" style={{ width: '100%' }} />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>{t('dashboard.agent.venue')}</label>
                <input value={bookingCompleteForm.confirmed_venue} onChange={(e) => setBookingCompleteForm({ ...bookingCompleteForm, confirmed_venue: e.target.value })} className="input" style={{ width: '100%' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                <button type="button" onClick={() => setCompletingBooking(null)} className="btn btn-secondary btn-sm">{t('common.cancel') || 'Cancel'}</button>
                <button type="submit" disabled={submittingBooking} className="btn btn-primary btn-sm">{submittingBooking ? t('common.loading') : t('dashboard.agent.submitBtn')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AgentDashboard;
