import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertCircle, Clock } from 'lucide-react';
import { TutorLmsService, type CohortQuizItem } from '../../../../core/services/TutorLmsService';
import { Spinner } from '../../../../components/common/Spinner';
import { useToast } from '../../../../context/ToastContext';
import { useTranslation } from '../../../../context/I18nContext';

interface ExtendDeadlineModalProps {
  isOpen: boolean;
  cohortId: string;
  quiz: CohortQuizItem | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const ExtendDeadlineModal: React.FC<ExtendDeadlineModalProps> = ({
  isOpen,
  cohortId,
  quiz,
  onClose,
  onSuccess,
}) => {
  const [extendedDeadline, setExtendedDeadline] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const { success, error: toastError } = useToast();
  const { t } = useTranslation();

  if (!isOpen || !quiz) return null;

  const currentDeadline = quiz.extended_deadline || quiz.deadline || quiz.default_deadline;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extendedDeadline) {
      toastError(t('dashboard.tutor.studio.modals.deadlineRequired'));
      return;
    }
    if (!reason.trim()) {
      toastError(t('dashboard.tutor.studio.modals.reasonRequired'));
      return;
    }

    setIsSubmitting(true);
    try {
      await TutorLmsService.getInstance().extendCohortQuizDeadline(cohortId, quiz.id, {
        extended_deadline: extendedDeadline,
        extension_reason: reason.trim(),
      });
      success(t('dashboard.tutor.studio.modals.deadlineExtendedToast', { title: quiz.title }));
      onSuccess();
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data?.error || err?.response?.data?.detail || err?.message || 'Failed to extend deadline.';
      toastError(typeof msg === 'string' ? msg : JSON.stringify(msg));
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        padding: '16px',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '520px',
          maxHeight: '90vh',
          overflowY: 'auto',
          borderRadius: 'var(--radius-2xl)',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-medium)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.4)',
        }}
      >
        <div
          style={{
            padding: '20px 24px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Clock size={18} color="var(--text-secondary)" />
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {t('dashboard.tutor.studio.modals.extendTitle')}
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {quiz.title}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '6px',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {currentDeadline && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.82rem',
                color: 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <AlertCircle size={15} color="var(--text-muted)" />
              <span>{t('dashboard.tutor.studio.modals.currentDeadline')} <strong style={{ color: 'var(--text-primary)' }}>{new Date(currentDeadline).toLocaleString()}</strong></span>
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              {t('dashboard.tutor.studio.modals.newDeadline')} <span style={{ color: 'var(--danger, #ef4444)' }}>*</span>
            </label>
            <input
              type="datetime-local"
              value={extendedDeadline}
              onChange={(e) => setExtendedDeadline(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)',
                background: 'var(--bg-surface-elevated)',
                color: 'var(--text-primary)',
                fontSize: '0.88rem',
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              {t('dashboard.tutor.studio.modals.reason')} <span style={{ color: 'var(--danger, #ef4444)' }}>*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t('dashboard.tutor.studio.modals.reasonPlaceholder')}
              rows={3}
              required
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)',
                background: 'var(--bg-surface-elevated)',
                color: 'var(--text-primary)',
                fontSize: '0.88rem',
                resize: 'vertical',
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
            <button type="button" onClick={onClose} disabled={isSubmitting} className="btn btn-secondary btn-sm">
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn btn-primary btn-sm"
            >
              {isSubmitting ? <Spinner size={16} /> : t('common.save')}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
