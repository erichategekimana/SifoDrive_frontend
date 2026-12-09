import React, { useState } from 'react';
import { Calendar, Clock, Lock, Unlock } from 'lucide-react';
import { TutorLmsService, type CohortQuizItem } from '../../../../core/services/TutorLmsService';
import { ExtendDeadlineModal } from './ExtendDeadlineModal';
import { useToast } from '../../../../context/ToastContext';
import { useTranslation } from '../../../../context/I18nContext';

interface CohortQuizSchedulePanelProps {
  cohortId: string;
  courseId: string;
  quizzes: CohortQuizItem[];
  isLoading: boolean;
  onRefresh: () => Promise<void>;
}

export const CohortQuizSchedulePanel: React.FC<CohortQuizSchedulePanelProps> = ({
  cohortId,
  courseId: _courseId,
  quizzes,
  isLoading,
  onRefresh,
}) => {
  const [selectedQuizForExtension, setSelectedQuizForExtension] = useState<CohortQuizItem | null>(null);
  const [editingScheduleQuizId, setEditingScheduleQuizId] = useState<string | null>(null);
  const [openDateInput, setOpenDateInput] = useState<string>('');
  const [deadlineInput, setDeadlineInput] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [updatingLockId, setUpdatingLockId] = useState<string | null>(null);
  const { success, error: toastError } = useToast();
  const { t } = useTranslation();

  const handleStartEditSchedule = (q: CohortQuizItem) => {
    setEditingScheduleQuizId(q.id);
    setOpenDateInput(q.open_date ? q.open_date.slice(0, 16) : '');
    setDeadlineInput(q.deadline ? q.deadline.slice(0, 16) : '');
  };

  const handleSaveSchedule = async (quizId: string) => {
    setIsSubmitting(true);
    try {
      await TutorLmsService.getInstance().scheduleCohortQuiz(cohortId, quizId, {
        open_date: openDateInput || null,
        deadline: deadlineInput || null,
      });
      success(t('dashboard.tutor.studio.quizScheduleUpdated'));
      setEditingScheduleQuizId(null);
      await onRefresh();
    } catch (err: any) {
      toastError(err?.message || t('common.errorOccurred'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleLock = async (q: CohortQuizItem) => {
    setUpdatingLockId(q.id);
    try {
      const isCurrentlyLocked = q.is_locked || !q.is_published;
      const nextLocked = !isCurrentlyLocked;
      await TutorLmsService.getInstance().scheduleCohortQuiz(cohortId, q.id, {
        is_locked: nextLocked,
        is_published: !nextLocked,
      });
      success(
        t(
          nextLocked
            ? 'dashboard.tutor.studio.quizLockedToast'
            : 'dashboard.tutor.studio.quizUnlockedToast',
          { title: q.title }
        )
      );
      await onRefresh();
    } catch (err: any) {
      toastError(err?.message || t('common.errorOccurred'));
    } finally {
      setUpdatingLockId(null);
    }
  };

  if (isLoading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        {t('dashboard.tutor.studio.loadingQuizzes')}
      </div>
    );
  }

  if (quizzes.length === 0) {
    return (
      <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        {t('dashboard.tutor.studio.noPublishedQuizzes')}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
          <thead>
            <tr style={{ background: 'var(--bg-surface-elevated)', textAlign: 'left' }}>
              <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>
                {t('dashboard.tutor.studio.colQuiz')}
              </th>
              <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>
                {t('dashboard.tutor.studio.colOpen')}
              </th>
              <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>
                {t('dashboard.tutor.studio.colDeadline')}
              </th>
              <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>
                {t('dashboard.tutor.studio.colAccess')}
              </th>
              <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600, textAlign: 'right' }}>
                {t('dashboard.tutor.studio.colAction')}
              </th>
            </tr>
          </thead>
          <tbody>
            {quizzes.map((q) => {
              const isEditing = editingScheduleQuizId === q.id;
              const isBusy = updatingLockId === q.id;
              const hasExtension = !!q.extended_deadline;
              const isLocked = q.is_locked || !q.is_published;
              const passScore = (q as any).passing_score ?? q.pass_score;

              return (
                <tr key={q.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{q.title}</div>
                    {passScore !== undefined && passScore !== null && (
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {t('dashboard.tutor.studio.passScore', { score: String(passScore) })}
                      </div>
                    )}
                  </td>

                  <td style={{ padding: '14px 16px', whiteSpace: 'nowrap' }}>
                    {isEditing ? (
                      <input
                        type="datetime-local"
                        value={openDateInput}
                        onChange={(e) => setOpenDateInput(e.target.value)}
                        style={{
                          padding: '6px 8px',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--border-subtle)',
                          background: 'var(--bg-surface-elevated)',
                          color: 'var(--text-primary)',
                          fontSize: '0.78rem',
                        }}
                      />
                    ) : (
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                        {q.open_date ? new Date(q.open_date).toLocaleString() : t('dashboard.tutor.studio.openImmediately')}
                      </span>
                    )}
                  </td>

                  <td style={{ padding: '14px 16px', whiteSpace: 'nowrap' }}>
                    {isEditing ? (
                      <input
                        type="datetime-local"
                        value={deadlineInput}
                        onChange={(e) => setDeadlineInput(e.target.value)}
                        style={{
                          padding: '6px 8px',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--border-subtle)',
                          background: 'var(--bg-surface-elevated)',
                          color: 'var(--text-primary)',
                          fontSize: '0.78rem',
                        }}
                      />
                    ) : (
                      <div>
                        {hasExtension ? (
                          <div>
                            <span style={{ color: '#b45309', fontWeight: 700, fontSize: '0.82rem' }}>
                              {new Date(q.extended_deadline!).toLocaleString()}
                            </span>
                            {q.extension_reason && (
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px', whiteSpace: 'normal' }}>
                                {t('dashboard.tutor.studio.extendedReason', { reason: q.extension_reason })}
                              </div>
                            )}
                          </div>
                        ) : q.deadline ? (
                          <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                            {new Date(q.deadline).toLocaleString()}
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                            {t('dashboard.tutor.studio.noDeadline')}
                          </span>
                        )}
                      </div>
                    )}
                  </td>

                  <td style={{ padding: '14px 16px' }}>
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: 'var(--radius-full)',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        background: isLocked ? 'rgba(245, 158, 11, 0.12)' : 'rgba(5, 135, 40, 0.12)',
                        color: isLocked ? '#b45309' : '#058728',
                        border: `1px solid ${isLocked ? 'rgba(245, 158, 11, 0.3)' : 'rgba(5, 135, 40, 0.3)'}`,
                      }}
                    >
                      {isLocked
                        ? t('dashboard.tutor.studio.statusLocked')
                        : t('dashboard.tutor.studio.statusUnlocked')}
                    </span>
                  </td>

                  <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                      {isEditing ? (
                        <>
                          <button
                            onClick={() => handleSaveSchedule(q.id)}
                            disabled={isSubmitting}
                            className="btn btn-primary btn-sm"
                            style={{ fontSize: '0.76rem', padding: '5px 10px' }}
                          >
                            {t('common.save')}
                          </button>
                          <button
                            onClick={() => setEditingScheduleQuizId(null)}
                            className="btn btn-secondary btn-sm"
                            style={{ fontSize: '0.76rem', padding: '5px 10px' }}
                          >
                            {t('common.cancel')}
                          </button>
                        </>
                      ) : (
                        <>
                          {q.allow_tutor_scheduling && (
                            <button
                              onClick={() => handleStartEditSchedule(q)}
                              className="btn btn-secondary btn-sm"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.76rem' }}
                            >
                              <Calendar size={13} />
                              <span>{t('dashboard.tutor.studio.btnSchedule')}</span>
                            </button>
                          )}

                          <button
                            onClick={() => setSelectedQuizForExtension(q)}
                            className="btn btn-secondary btn-sm"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.76rem' }}
                          >
                            <Clock size={13} />
                            <span>{t('dashboard.tutor.studio.btnExtend')}</span>
                          </button>

                          <button
                            onClick={() => handleToggleLock(q)}
                            disabled={isBusy}
                            className={`btn btn-sm ${isLocked ? 'btn-primary' : 'btn-secondary'}`}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.76rem' }}
                          >
                            {isLocked ? <Unlock size={13} /> : <Lock size={13} />}
                            <span>
                              {isLocked
                                ? t('dashboard.tutor.studio.btnUnlock')
                                : t('dashboard.tutor.studio.btnLock')}
                            </span>
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ExtendDeadlineModal
        isOpen={!!selectedQuizForExtension}
        cohortId={cohortId}
        quiz={selectedQuizForExtension}
        onClose={() => setSelectedQuizForExtension(null)}
        onSuccess={onRefresh}
      />
    </div>
  );
};
