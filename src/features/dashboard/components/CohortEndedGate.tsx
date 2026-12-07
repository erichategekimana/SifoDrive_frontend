import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Signpost } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useTranslation } from '../../../context/I18nContext';

export const CohortEndedGate: React.FC = () => {
  const { user } = useAuth();
  const { language } = useTranslation();
  const isRw = language === 'rw';

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString(undefined, { dateStyle: 'medium' });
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
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div style={{ marginBottom: '16px' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 12px',
              borderRadius: '999px',
              fontSize: '0.78rem',
              fontWeight: 700,
              background: '#0f172a',
              color: '#ffffff',
            }}
          >
            <CheckCircle2 size={14} />
            <span>{isRw ? 'Icyiciro Cyarangiye' : 'Cohort Completed'}</span>
          </span>
        </div>

        <h1 style={{ fontSize: 'clamp(1.35rem, 2.5vw, 1.65rem)', fontWeight: 800, margin: '0 0 8px 0', color: 'var(--text-primary)' }}>
          {isRw
            ? `Murakoze gusoza icyiciro, ${user?.fullName || ''}`
            : `Cohort Completed, ${user?.fullName || ''}`}
        </h1>
        <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 22px 0' }}>
          {isRw
            ? 'Amasomo y\'iki cyiciro yararangiye. Ushobora gukoresha Amateka (History) ku ruhande rw\'ibumoso kugira ngo usubire mu masomo cyangwa imyitozo wakoze.'
            : 'This cohort has concluded. You can use History on the left menu anytime to revisit past courses, assignments, or reviews.'}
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
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '4px' }}>
              {user?.studentId || '—'}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              {isRw ? 'Itsinda' : 'Cohort'}
            </div>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '4px' }}>
              {user?.cohortName || '—'}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              {isRw ? 'Igihe Cyamaze' : 'Cohort Dates'}
            </div>
            <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '4px' }}>
              {formatDate(user?.cohortStartDate)} — {formatDate(user?.cohortEndDate)}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <Link
            to="/road-signs"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 18px',
              borderRadius: '10px',
              background: '#0f172a',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.86rem',
              textDecoration: 'none',
            }}
          >
            <Signpost size={16} />
            <span>{isRw ? 'Isomero ry\'Ibyapa' : 'Road Signs Library'}</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
