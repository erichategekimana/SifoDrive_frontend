import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, Compass, ArrowRight, Clock } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useTranslation } from '../../../context/I18nContext';

export const CohortUpcomingGate: React.FC = () => {
  const { user } = useAuth();
  const { language } = useTranslation();
  const isRw = language === 'rw';
  const [countdown, setCountdown] = useState<string>('');

  useEffect(() => {
    if (!user?.cohortStartDate) return;
    const update = () => {
      const startMs = new Date(`${user.cohortStartDate}T00:00:00`).getTime();
      const diff = startMs - Date.now();
      if (diff <= 0) {
        setCountdown(isRw ? 'Ritangira uyu munsi!' : 'Starting today!');
        return;
      }
      const days = Math.floor(diff / 86_400_000);
      const hours = Math.floor((diff % 86_400_000) / 3_600_000);
      const mins = Math.floor((diff % 3_600_000) / 60_000);
      setCountdown(
        isRw
          ? `Hasigaye iminsi ${days}, amasaha ${hours} n'iminota ${mins}`
          : `${days}d ${hours}h ${mins}m until start`
      );
    };
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, [user?.cohortStartDate, isRw]);

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return isRw ? 'Izatangazwa' : 'TBA';
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString(undefined, { dateStyle: 'long' });
  };

  return (
    <div style={{ maxWidth: '760px', margin: '28px auto', padding: '0 16px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div
        className="card"
        style={{
          padding: 'clamp(24px, 4vw, 36px)',
          borderRadius: '16px',
          border: '1px solid var(--border-medium)',
          background: 'var(--bg-surface)',
          boxShadow: 'var(--shadow-lg)',
        }}
      >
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
              background: 'rgba(5, 150, 105, 0.1)',
              color: '#059669',
              border: '1px solid rgba(5, 150, 105, 0.25)',
            }}
          >
            <CheckCircle2 size={14} />
            <span>
              {isRw ? 'Kwiyandikisha Kwemejwe' : 'Enrollment Confirmed'} ({user?.tuitionPaymentStatus || 'PAID'})
            </span>
          </span>

          {countdown && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '5px 12px',
                borderRadius: '999px',
                fontSize: '0.78rem',
                fontWeight: 700,
                background: 'rgba(2, 132, 199, 0.1)',
                color: '#0284c7',
              }}
            >
              <Clock size={14} />
              <span>{countdown}</span>
            </span>
          )}
        </div>

        <h1 style={{ fontSize: 'clamp(1.35rem, 2.5vw, 1.7rem)', fontWeight: 800, margin: '0 0 8px 0', color: 'var(--text-primary)' }}>
          {isRw
            ? `Murakaza neza, ${user?.fullName}! Itsinda ryawe riratangira vuba`
            : `Welcome, ${user?.fullName}! Your Cohort Starts Soon`}
        </h1>
        <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 22px 0' }}>
          {isRw
            ? 'Umwanya wawe wemejwe kandi wahawe Nimero y\'Umunyeshuri. Amasomo yawe, ibizamini, n\'amasomo y\'imbonankubone bizafunguka ku itariki itsinda ritangiriraho.'
            : 'Your seat is confirmed and your official Student ID has been issued. Your courses, live classes, quizzes, and cohort activities will unlock automatically on your cohort start date.'}
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '12px',
            padding: '16px 18px',
            borderRadius: '12px',
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-subtle)',
            marginBottom: '22px',
          }}
        >
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              {isRw ? 'Nimero y\'Umunyeshuri' : 'Student ID'}
            </div>
            <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '3px' }}>
              {user?.studentId || (isRw ? 'Iratangwa vuba' : 'Assigned on activation')}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              {isRw ? 'Itsinda (Cohort)' : 'Cohort'}
            </div>
            <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0284c7', marginTop: '3px' }}>
              {user?.cohortName || (isRw ? 'Itsinda Wahawe' : 'Assigned Cohort')}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              {isRw ? 'Itariki yo Gutangira' : 'Start Date'}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '3px' }}>
              <Calendar size={14} color="#0284c7" />
              <span>{formatDate(user?.cohortStartDate)}</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <Link
            to="/road-signs"
            className="btn btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}
          >
            <Compass size={17} />
            <span>{isRw ? 'Fungura Isomero ry\'Ibyapa' : 'Open Road Signs Library'}</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
};
