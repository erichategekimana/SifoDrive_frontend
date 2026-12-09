import React, { useState } from 'react';
import { Plus, FileText, Trash2, Edit2, Users, CheckCircle } from 'lucide-react';
import { TutorLmsService, type CohortActivityItem } from '../../../../core/services/TutorLmsService';
import { CreateActivityModal } from './CreateActivityModal';
import { ReviewSubmissionsModal } from './ReviewSubmissionsModal';
import { useToast } from '../../../../context/ToastContext';
import { useTranslation } from '../../../../context/I18nContext';

interface CohortActivitiesPanelProps {
  cohortId: string;
  courseId: string;
  activities: CohortActivityItem[];
  isLoading: boolean;
  onRefresh: () => Promise<void>;
}

export const CohortActivitiesPanel: React.FC<CohortActivitiesPanelProps> = ({
  cohortId,
  courseId,
  activities,
  isLoading,
  onRefresh,
}) => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [activityToEdit, setActivityToEdit] = useState<CohortActivityItem | null>(null);
  const [activityForSubmissions, setActivityForSubmissions] = useState<CohortActivityItem | null>(null);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const { success, error: toastError } = useToast();
  const { t } = useTranslation();

  const handleDeleteActivity = async (activity: CohortActivityItem) => {
    if (!window.confirm(`Are you sure you want to delete activity "${activity.title}"?`)) {
      return;
    }
    setIsDeleting(activity.id);
    try {
      await TutorLmsService.getInstance().deleteCohortActivity(cohortId, activity.id);
      success(`Activity "${activity.title}" deleted.`);
      await onRefresh();
    } catch (err: any) {
      toastError(err?.message || t('common.errorOccurred'));
    } finally {
      setIsDeleting(null);
    }
  };

  if (activityForSubmissions) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <ReviewSubmissionsModal
          isOpen={true}
          cohortId={activityForSubmissions.cohort || cohortId}
          activity={activityForSubmissions}
          onClose={() => setActivityForSubmissions(null)}
          onSuccess={onRefresh}
          backLabel={t('dashboard.tutor.studio.backToActivities')}
        />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)' }}>
          {t('dashboard.tutor.studio.activitiesTitle', { count: String(activities.length) })}
        </h4>

        <button
          onClick={() => {
            setActivityToEdit(null);
            setIsCreateModalOpen(true);
          }}
          className="btn btn-primary btn-sm"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <Plus size={15} />
          <span>{t('dashboard.tutor.studio.createActivity')}</span>
        </button>
      </div>

      {isLoading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          {t('dashboard.tutor.studio.loadingActivities')}
        </div>
      ) : activities.length === 0 ? (
        <div
          style={{
            padding: '48px',
            textAlign: 'center',
            background: 'var(--bg-surface-elevated)',
            borderRadius: 'var(--radius-lg)',
            border: '1px dashed var(--border-subtle)',
          }}
        >
          <FileText size={32} color="var(--text-muted)" style={{ margin: '0 auto 12px' }} />
          <h5 style={{ margin: '0 0 14px', fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            {t('dashboard.tutor.studio.noActivities')}
          </h5>
          <button
            onClick={() => {
              setActivityToEdit(null);
              setIsCreateModalOpen(true);
            }}
            className="btn btn-primary btn-sm"
          >
            {t('dashboard.tutor.studio.createActivity')}
          </button>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
            <thead>
              <tr style={{ background: 'var(--bg-surface-elevated)', textAlign: 'left' }}>
                <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>
                  {t('dashboard.tutor.studio.colActivity')}
                </th>
                <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>
                  {t('dashboard.tutor.studio.colPoints')}
                </th>
                <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>
                  {t('dashboard.tutor.studio.colDueDate')}
                </th>
                <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>
                  {t('dashboard.tutor.studio.colSubmissions')}
                </th>
                <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600, textAlign: 'right' }}>
                  {t('dashboard.tutor.studio.colAction')}
                </th>
              </tr>
            </thead>
            <tbody>
              {activities.map((act) => {
                const maxPoints = (act as any).total_points ?? act.max_score;
                const passPoints = (act as any).passing_points ?? act.pass_score;

                return (
                  <tr key={act.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{act.title}</div>
                      {act.description && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          {act.description}
                        </div>
                      )}
                    </td>

                    <td style={{ padding: '14px 16px', whiteSpace: 'nowrap' }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.84rem' }}>
                        {maxPoints !== undefined && maxPoints !== null
                          ? t('dashboard.tutor.studio.pointsValue', { points: String(maxPoints) })
                          : '—'}
                      </div>
                      {passPoints !== undefined && passPoints !== null && (
                        <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                          {t('dashboard.tutor.studio.passPoints', { points: String(passPoints) })}
                        </div>
                      )}
                    </td>

                    <td style={{ padding: '14px 16px', whiteSpace: 'nowrap' }}>
                      {act.due_date ? (
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          {new Date(act.due_date).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                        </span>
                      ) : (
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                          {t('dashboard.tutor.studio.noDueDate')}
                        </span>
                      )}
                    </td>

                    <td style={{ padding: '14px 16px', whiteSpace: 'nowrap' }}>
                      <button
                        onClick={() => setActivityForSubmissions(act)}
                        style={{
                          background: 'var(--bg-surface-elevated)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 'var(--radius-full)',
                          padding: '4px 10px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          cursor: 'pointer',
                          color: 'var(--text-secondary)',
                          fontSize: '0.76rem',
                          fontWeight: 600,
                        }}
                      >
                        <Users size={12} />
                        <span>
                          {t('dashboard.tutor.studio.submissionsCount', {
                            total: String(act.submission_count ?? 0),
                            graded: String(act.graded_count ?? 0),
                          })}
                        </span>
                      </button>
                    </td>

                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px' }}>
                        <button
                          onClick={() => setActivityForSubmissions(act)}
                          className="btn btn-secondary btn-sm"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.76rem' }}
                        >
                          <CheckCircle size={13} />
                          <span>{t('dashboard.tutor.studio.btnGrade')}</span>
                        </button>

                        <button
                          onClick={() => {
                            setActivityToEdit(act);
                            setIsCreateModalOpen(true);
                          }}
                          className="btn btn-secondary btn-sm"
                          style={{ fontSize: '0.76rem', padding: '6px' }}
                          title="Edit Activity"
                        >
                          <Edit2 size={13} />
                        </button>

                        <button
                          onClick={() => handleDeleteActivity(act)}
                          disabled={isDeleting === act.id}
                          className="btn btn-secondary btn-sm"
                          style={{ fontSize: '0.76rem', padding: '6px', color: 'var(--text-secondary)' }}
                          title="Delete Activity"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <CreateActivityModal
        isOpen={isCreateModalOpen}
        cohortId={cohortId}
        courseId={courseId}
        activityToEdit={activityToEdit}
        onClose={() => {
          setIsCreateModalOpen(false);
          setActivityToEdit(null);
        }}
        onSuccess={onRefresh}
      />
    </div>
  );
};
