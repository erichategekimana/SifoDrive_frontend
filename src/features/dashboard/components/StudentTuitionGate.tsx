import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  ShieldCheck,
  CheckCircle2,
  Phone,
  AlertTriangle,
  Loader2,
  Building2,
  Landmark,
  Smartphone,
  Compass,
  Calendar,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useTranslation } from '../../../context/I18nContext';
import { useToast } from '../../../context/ToastContext';
import { HttpClient } from '../../../core/api/HttpClient';
import { ResponseCache } from '../../../core/api/ResponseCache';

type PaymentTab = 'MOMO' | 'BANK_TRANSFER' | 'SPONSORED';

export const StudentTuitionGate: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { language } = useTranslation();
  const isRw = language === 'rw';
  const { success: toastSuccess, error: toastError } = useToast();

  const [selectedMethod, setSelectedMethod] = useState<PaymentTab>('MOMO');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || '');
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<string>('');
  const [tuitionConfig, setTuitionConfig] = useState<{
    tuition_fee_rwf?: number;
    seat_hold_hours?: number;
    momo_enabled?: boolean;
    bank_transfer_enabled?: boolean;
    sponsored_enabled?: boolean;
    bank_name?: string;
    bank_account_name?: string;
    bank_account_number?: string;
    bank_instructions?: string;
  } | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const isReserved = user?.enrollmentStatus === 'SEAT_RESERVED';
  const isExpired = user?.enrollmentStatus === 'RESERVATION_EXPIRED';
  const feeRwf = tuitionConfig?.tuition_fee_rwf ?? user?.tuitionFeeRwf ?? 15000;
  const momoEnabled = tuitionConfig?.momo_enabled ?? true;
  const bankEnabled = tuitionConfig?.bank_transfer_enabled ?? true;
  const sponsoredEnabled = tuitionConfig?.sponsored_enabled ?? true;

  useEffect(() => {
    let mounted = true;
    ResponseCache.getInstance()
      .getOrFetch('payments:tuition-config', async () => {
        const res = await HttpClient.getInstance().get<any>('/api/v1/payments/tuition/config/');
        return res?.data || res;
      })
      .then((cfg) => {
        if (!mounted || !cfg) return;
        setTuitionConfig(cfg);
        if (cfg.momo_enabled === false) {
          if (cfg.bank_transfer_enabled !== false) setSelectedMethod('BANK_TRANSFER');
          else if (cfg.sponsored_enabled !== false) setSelectedMethod('SPONSORED');
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!user?.reservationExpiresAt) return;
    const updateCountdown = () => {
      const diff = new Date(user.reservationExpiresAt!).getTime() - Date.now();
      if (diff <= 0) {
        setCountdown(isRw ? 'Yarangiye' : 'Expired');
        return;
      }
      const hours = Math.floor(diff / 3_600_000);
      const mins = Math.floor((diff % 3_600_000) / 60_000);
      const secs = Math.floor((diff % 60_000) / 1000);
      setCountdown(`${hours}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`);
    };
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(timer);
  }, [user?.reservationExpiresAt, isRw]);

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) {
        window.clearInterval(pollTimerRef.current);
      }
    };
  }, []);

  const stopPolling = () => {
    if (pollTimerRef.current) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  const handlePayMomo = async (e: React.FormEvent) => {
    e.preventDefault();
    stopPolling();
    setIsProcessing(true);
    setStatusMessage(null);

    try {
      const res = await HttpClient.getInstance().post<any>('/api/v1/payments/tuition/initiate/', {
        phone_number: phoneNumber.trim(),
      });
      const payload = res?.data || res;
      const refId = payload?.reference_id;
      if (!refId) {
        throw new Error(
          isRw
            ? 'Ntibishobotse kubona nimero y\'ubwishyu ya MTN MoMo.'
            : 'Could not obtain MTN Mobile Money payment reference.'
        );
      }

      setStatusMessage(
        isRw
          ? 'Ubutumwa bwa MTN MoMo bwoherejwe. Shyiramo umubare w\'ibanga kuri telefoni yawe kugira ngo wemeze ubwishyu...'
          : 'MTN MoMo prompt sent. Enter your PIN on your phone to confirm enrollment...'
      );
      let attempts = 0;

      pollTimerRef.current = window.setInterval(async () => {
        attempts += 1;
        try {
          const statusRes = await HttpClient.getInstance().get<any>(
            `/api/v1/payments/tuition/status/${refId}/`
          );
          const statusData = statusRes?.data || statusRes;
          const st = (statusData?.status || 'PENDING').toUpperCase();

          if (st === 'SUCCESSFUL') {
            stopPolling();
            setIsProcessing(false);
            ResponseCache.getInstance().clear();
            toastSuccess(
              isRw
                ? 'Ubwishyu bwa MTN MoMo bwemejwe! Umwanya wawe mu itsinda n\'inimero y\'umunyeshuri byafunguwe.'
                : 'MTN MoMo tuition confirmed! Your cohort seat and Student ID are now active.'
            );
            await refreshUser();
          } else if (st === 'FAILED') {
            stopPolling();
            setIsProcessing(false);
            setStatusMessage(null);
            toastError(
              statusData?.reason ||
                (isRw ? 'Ubwishyu bwanzwe cyangwa bwahagaritswe.' : 'Payment was declined or cancelled.')
            );
          } else if (attempts >= 30) {
            stopPolling();
            setIsProcessing(false);
            setStatusMessage(
              isRw
                ? 'Ubwishyu buracyategerejwe. Numara kubwemeza kuri telefoni, vugurura iyi paji.'
                : 'Payment is still pending. Once approved on your phone, refresh this page.'
            );
          }
        } catch {
          if (attempts >= 30) {
            stopPolling();
            setIsProcessing(false);
          }
        }
      }, 4000);
    } catch (err: any) {
      setIsProcessing(false);
      toastError(
        err?.message ||
          (isRw ? 'Ntibishobotse gutangiza ubwishyu bwa MTN MoMo.' : 'Failed to initiate MTN Mobile Money payment.')
      );
    }
  };

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString(undefined, { dateStyle: 'medium' });
  };

  return (
    <div style={{ maxWidth: '820px', margin: '24px auto', padding: '0 16px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 3-Step Enrollment Progress Bar */}
      <div
        className="card"
        style={{
          padding: '16px 20px',
          borderRadius: '14px',
          border: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface)',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '12px',
        }}
      >
        {[
          { step: '1', label: isRw ? 'Konti Yemejwe' : 'Account Verified', done: true, active: false },
          { step: '2', label: isRw ? 'Ishyura Amasomo' : 'Complete Tuition Payment', done: false, active: true },
          { step: '3', label: isRw ? 'Tangira Itsinda & Habwa ID' : 'Start Cohort & Receive ID', done: false, active: false },
        ].map((item) => (
          <div key={item.step} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.8rem',
                fontWeight: 800,
                flexShrink: 0,
                background: item.done || item.active ? '#0f172a' : 'var(--bg-surface-elevated)',
                color: item.done || item.active ? '#ffffff' : 'var(--text-muted)',
                border: item.done || item.active ? 'none' : '1px solid var(--border-medium)',
              }}
            >
              {item.done ? <CheckCircle2 size={16} /> : item.step}
            </div>
            <span
              style={{
                fontSize: '0.84rem',
                fontWeight: item.active || item.done ? 700 : 500,
                color: item.active || item.done ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              {item.label}
            </span>
          </div>
        ))}
      </div>

      {/* Main Tuition & Cohort Card */}
      <div
        className="card"
        style={{
          padding: 'clamp(22px, 4vw, 32px)',
          borderRadius: '16px',
          border: '1px solid var(--border-medium)',
          background: 'var(--bg-surface)',
          boxShadow: 'var(--shadow-lg)',
        }}
      >
        {/* Top Hold Timer Badge */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '18px' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 12px',
              borderRadius: '999px',
              fontSize: '0.78rem',
              fontWeight: 700,
              background: isExpired ? 'rgba(220, 38, 38, 0.1)' : 'rgba(2, 132, 199, 0.1)',
              color: isExpired ? '#dc2626' : '#0284c7',
              border: isExpired ? '1px solid rgba(220, 38, 38, 0.25)' : '1px solid rgba(2, 132, 199, 0.25)',
            }}
          >
            {isExpired ? <AlertTriangle size={14} /> : <Clock size={14} />}
            <span>
              {isReserved
                ? isRw
                  ? `Umwanya Ubitse (Amasaha 72) • ${countdown || 'Birakora'}`
                  : `72-Hour Seat Hold • ${countdown || 'Active'}`
                : isExpired
                ? isRw
                  ? 'Igihe cy\'Amasaha 72 cyo Kubika Umwanya Cyarangiye'
                  : '72-Hour Seat Hold Expired'
                : isRw
                ? 'Ubwishyu bw\'Amasomo Burakenewe'
                : 'Tuition Payment Required'}
            </span>
          </span>
        </div>

        <h1 style={{ fontSize: 'clamp(1.35rem, 2.5vw, 1.65rem)', fontWeight: 800, margin: '0 0 8px 0', color: 'var(--text-primary)' }}>
          {isRw ? 'Intambwe Ikurikira: Kwishyura Amasomo' : 'Next Step: Tuition Payment'}
        </h1>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 20px 0' }}>
          {isReserved
            ? isRw
              ? 'Umwanya wawe ubitse by\'agateganyo mu gihe cy\'amasaha 72. Uzuza ubwishyu hano hasi kugira ngo uhabwe Nimero y\'Umunyeshuri kandi ufungurirwe amasomo, ibizamini, n\'amasomo y\'imbonankubone.'
              : 'Your spot is temporarily held for 72 hours. Complete tuition below to receive your official Student ID and unlock your cohort curriculum, live classes, quizzes, and activities.'
            : isExpired
            ? isRw
              ? 'Igihe cy\'amasaha 72 cyo kubika umwanya wawe cyarangiye. Konti yawe iracyakora — ishyura hano hasi kugira ngo winjizwe mu itsinda riri gufungura ry\'ubutaha.'
              : 'Your 72-hour seat hold expired, so your spot was released. Your account is still active — complete tuition below to be enrolled into the next open cohort.'
            : isRw
            ? 'Uzuza ubwishyu bw\'amasomo hano hasi kugira ngo wemeze umwanya wawe mu itsinda, uhabwe Nimero y\'Umunyeshuri, kandi utangire kwiga.'
            : 'Complete your tuition payment below to confirm your cohort seat, receive your official Student ID, and begin studying.'}
        </p>

        {/* Cohort Card */}
        <div
          style={{
            padding: '14px 18px',
            borderRadius: '12px',
            background: 'rgba(2, 132, 199, 0.06)',
            border: '1px solid rgba(2, 132, 199, 0.22)',
            marginBottom: '22px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#0284c7', marginBottom: '4px' }}>
              {isRw ? 'Itsinda (Cohort)' : 'Cohort'}
            </div>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              {user?.reservedCohortName || (isRw ? 'Itsinda Rikurikira Riri Gufungura' : 'Next Available Open Cohort')}
            </div>
            {(user?.reservedCohortStartDate || user?.reservedCohortEndDate) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                <Calendar size={14} color="#0284c7" />
                <span>
                  {user.reservedCohortStartDate
                    ? `${isRw ? 'Ritangira' : 'Starts'}: ${formatDate(user.reservedCohortStartDate)}`
                    : ''}
                  {user.reservedCohortStartDate && user.reservedCohortEndDate ? ' • ' : ''}
                  {user.reservedCohortEndDate
                    ? `${isRw ? 'Rirangira' : 'Ends'}: ${formatDate(user.reservedCohortEndDate)}`
                    : ''}
                </span>
              </div>
            )}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              {isRw ? 'Ikiguzi cy\'Amasomo' : 'Tuition Fee'}
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#058728' }}>
              {feeRwf.toLocaleString()} RWF
            </div>
          </div>
        </div>

        {/* Payment Method Tabs (MTN MoMo, Bank Transfer, Sponsored — No Airtel) */}
        <div style={{ marginBottom: '18px' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '8px' }}>
            {isRw ? 'Uburyo bwo Kwishyura' : 'Payment Method'}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px' }}>
            {[
              ...(momoEnabled
                ? [
                    {
                      id: 'MOMO' as PaymentTab,
                      label: 'MTN Mobile Money',
                      sub: isRw ? 'Gufungura Ako Kanya' : 'Instant Activation',
                      icon: <Smartphone size={17} />,
                    },
                  ]
                : []),
              ...(bankEnabled
                ? [
                    {
                      id: 'BANK_TRANSFER' as PaymentTab,
                      label: isRw ? 'Kwishyura kuri Banki' : 'Bank Transfer',
                      sub: isRw ? 'Ohereza Inyemezabwishyu' : 'Send Receipt to Admin',
                      icon: <Landmark size={17} />,
                    },
                  ]
                : []),
              ...(sponsoredEnabled
                ? [
                    {
                      id: 'SPONSORED' as PaymentTab,
                      label: isRw ? 'Ishuri / Umutera Nkunga' : 'School / Sponsored',
                      sub: isRw ? 'Kwemezwa n\'Ikigo' : 'Institution Approval',
                      icon: <Building2 size={17} />,
                    },
                  ]
                : []),
            ].map((tab) => {
              const active = selectedMethod === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedMethod(tab.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '12px 14px',
                    borderRadius: '12px',
                    border: active ? '2px solid #0284c7' : '1px solid var(--border-medium)',
                    background: active ? 'rgba(2, 132, 199, 0.08)' : 'var(--bg-surface-elevated)',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ color: active ? '#0284c7' : 'var(--text-muted)' }}>{tab.icon}</div>
                  <div>
                    <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>{tab.label}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{tab.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Method 1: MTN MoMo (Instant Auto-Confirmation) */}
        {selectedMethod === 'MOMO' && (
          <form onSubmit={handlePayMomo} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                {isRw ? 'Numero ya MTN Mobile Money' : 'MTN Mobile Money Number'}
              </label>
              <div style={{ position: 'relative' }}>
                <Phone size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  required
                  placeholder="0788 000 000"
                  style={{
                    width: '100%',
                    padding: '11px 14px 11px 38px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-medium)',
                    background: 'var(--bg-surface-elevated)',
                    color: 'var(--text-primary)',
                    fontSize: '0.95rem',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            </div>

            {statusMessage && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  background: 'rgba(2, 132, 199, 0.1)',
                  border: '1px solid rgba(2, 132, 199, 0.25)',
                  color: '#0284c7',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                }}
              >
                {isProcessing && <Loader2 size={16} className="animate-spin" style={{ flexShrink: 0 }} />}
                <span>{statusMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isProcessing}
              className="btn btn-primary"
              style={{
                padding: '13px 20px',
                borderRadius: '10px',
                fontSize: '0.95rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                background: '#058728',
                borderColor: '#058728',
              }}
            >
              <ShieldCheck size={18} />
              <span>
                {isProcessing
                  ? isRw
                    ? 'Gutegereza Kwemezwa na MTN MoMo...'
                    : 'Waiting for MTN MoMo Confirmation...'
                  : isRw
                  ? `Ishyura ${feeRwf.toLocaleString()} RWF ukoresheje MTN MoMo`
                  : `Pay ${feeRwf.toLocaleString()} RWF via MTN MoMo`}
              </span>
            </button>
          </form>
        )}

        {/* Method 2: Bank Transfer Instructions */}
        {selectedMethod === 'BANK_TRANSFER' && (
          <div
            style={{
              padding: '16px 18px',
              borderRadius: '12px',
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              fontSize: '0.86rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.6,
            }}
          >
            <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.92rem' }}>
              {isRw ? 'Amabwiriza yo Kwishyura kuri Banki' : 'Bank Transfer Instructions'}
            </div>
            {(tuitionConfig?.bank_name || tuitionConfig?.bank_account_number) && (
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: '8px',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-medium)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '16px',
                  fontSize: '0.82rem',
                }}
              >
                {tuitionConfig.bank_name && (
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>{isRw ? 'Banki: ' : 'Bank: '}</span>
                    <strong style={{ color: 'var(--text-primary)' }}>{tuitionConfig.bank_name}</strong>
                  </div>
                )}
                {tuitionConfig.bank_account_name && (
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>{isRw ? 'Nyiri Konti: ' : 'Account Name: '}</span>
                    <strong style={{ color: 'var(--text-primary)' }}>{tuitionConfig.bank_account_name}</strong>
                  </div>
                )}
                {tuitionConfig.bank_account_number && (
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>{isRw ? 'Nimero ya Konti: ' : 'Account No: '}</span>
                    <strong style={{ color: 'var(--text-primary)', fontFamily: 'monospace' }}>{tuitionConfig.bank_account_number}</strong>
                  </div>
                )}
              </div>
            )}
            {tuitionConfig?.bank_instructions && (
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                {tuitionConfig.bank_instructions}
              </p>
            )}
            {isRw ? (
              <ol style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <li>Ishyura <strong>{feeRwf.toLocaleString()} RWF</strong> kuri konti ya banki ya <strong>Sifo Group Ltd</strong>, ushyireho amazina yawe na numero ya telefoni (<strong>{user?.phoneNumber}</strong>).</li>
                <li>Ohereza ifoto cyangwa PDF y&apos;inyemezabwishyu binyuze muri <strong>Ubufasha (Support)</strong>. Kwemeza bishobora gutwara amasaha 24.</li>
                <li>Ubuyobozi buzasuzuma inyemezabwishyu buhindure imiterere y&apos;ubwishyu bwawe, uhite ufungurirwa itsinda n&apos;inimero y&apos;umunyeshuri.</li>
              </ol>
            ) : (
              <ol style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <li>Deposit <strong>{feeRwf.toLocaleString()} RWF</strong> to the official <strong>Sifo Group Ltd</strong> bank account using your full name and phone number (<strong>{user?.phoneNumber}</strong>) as reference.</li>
                <li>Send a photo/PDF of your bank slip to our Support team via the <strong>Support</strong> tab. Confirmation can take 24 hours.</li>
                <li>An administrator will verify your receipt and update your payment status to <strong>Paid</strong> (or <strong>Conditional</strong>), activating your cohort seat and Student ID immediately.</li>
              </ol>
            )}
            <div style={{ marginTop: '6px' }}>
              <Link to="/help?category=finance&method=bank" className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <span>{isRw ? 'Ohereza Inyemezabwishyu muri Ubufasha' : 'Submit Receipt via Support'}</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        )}

        {/* Method 3: School / Enterprise Sponsored */}
        {selectedMethod === 'SPONSORED' && (
          <div
            style={{
              padding: '16px 18px',
              borderRadius: '12px',
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              fontSize: '0.86rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.6,
            }}
          >
            <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.92rem' }}>
              {isRw ? 'Kwiyandikisha Binyuze ku Ishuri, Agenti, cyangwa Ikigo' : 'School, Agent, or Enterprise Sponsored Enrollment'}
            </div>
            {isRw ? (
              <ol style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <li>Tanga numero ya telefoni wiyandikishijeho (<strong>{user?.phoneNumber}</strong>) ku ishuri ryawe, ikigo, cyangwa umu-agent wemewe wa Sifo.</li>
                <li>Ubuyobozi nibumara kwemeza inkunga y&apos;ubwishyu, umwanya wawe mu itsinda uzahita ufungurwa.</li>
              </ol>
            ) : (
              <ol style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <li>Share your registered phone number (<strong>{user?.phoneNumber}</strong>) with your driving academy, university coordinator, or accredited Sifo agent.</li>
                <li>Once confirmed by our Admin/Finance team, your status will be updated to <strong>Paid</strong> or <strong>Conditional</strong> under <strong>Sponsored</strong>, unlocking your cohort automatically.</li>
              </ol>
            )}
            <div style={{ marginTop: '6px' }}>
              <Link to="/help?category=finance&method=sponsored" className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <span>{isRw ? 'Vugana n\'Ubufasha' : 'Contact Enrollment Support'}</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Road Signs Library Preview Card */}
      <div
        className="card"
        style={{
          padding: '18px 22px',
          borderRadius: '14px',
          border: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: 'rgba(5, 150, 105, 0.1)',
              color: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Compass size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              {isRw ? 'Tangira Kwitegura mu Isomero ry\'Ibyapa byo mu Muhanda' : 'Start Preparing with the Road Signs Library'}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {isRw
                ? 'Menya ibyapa n\'ibimenyetso byo mu muhanda mu Rwanda mu gihe urimo kuzuza kwiyandikisha.'
                : 'Explore official Rwandan road signs and markings while completing your enrollment.'}
            </div>
          </div>
        </div>
        <Link
          to="/road-signs"
          className="btn btn-secondary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}
        >
          <span>{isRw ? 'Fungura Isomero ry\'Ibyapa' : 'Open Road Signs Library'}</span>
          <ArrowRight size={15} />
        </Link>
      </div>
    </div>
  );
};
