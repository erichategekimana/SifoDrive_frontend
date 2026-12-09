import React, { useState } from 'react';
import { Lock, Unlock, Calendar } from 'lucide-react';
import { TutorLmsService, type CohortModuleItem } from '../../../../core/services/TutorLmsService';
import { useToast } from '../../../../context/ToastContext';
import { useTranslation } from '../../../../context/I18nContext';

interface CohortModuleReleasePanelProps {
  cohortId: string;
  courseId: string;
  modules: CohortModuleItem[];
  isLoading: boolean;
  onRefresh: () => Promise<void>;
}

export const CohortModuleReleasePanel: React.FC<CohortModuleReleasePanelProps> = ({
  cohortId,
  courseId: _courseId,
  modules,
  isLoading,
  onRefresh,
}) => {
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const { success, error: toastError } = useToast();
  const { t } = useTranslation();

  const handleToggleLock = async (mod: CohortModuleItem) => {
    setUpdatingId(mod.id);
    try {
      const isCurrentlyLocked = mod.is_locked || !mod.is_published;
      const nextLocked = !isCurrentlyLocked;
      await TutorLmsService.getInstance().updateCohortModuleRelease(cohortId, mod.id, {
        is_locked: nextLocked,
        is_published: !nextLocked,
      });
      success(
        t(
          nextLocked
            ? 'dashboard.tutor.studio.moduleLockedToast'
            : 'dashboard.tutor.studio.moduleUnlockedToast',
          { title: mod.title }
        )
      );
      await onRefresh();
    } catch (err: any) {
      toastError(err?.message || t('common.errorOccurred'));
    } finally {
      setUpdatingId(null);
    }
  };

  if (isLoading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        {t('dashboard.tutor.studio.loadingModules')}
      </div>
    );
  }

  if (modules.length === 0) {
    return (
      <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        {t('dashboard.tutor.studio.noPublishedModules')}
      </div>
    );
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
        <thead>
          <tr style={{ background: 'var(--bg-surface-elevated)', textAlign: 'left' }}>
            <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600, width: '64px' }}>
              {t('dashboard.tutor.studio.colOrder')}
            </th>
            <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>
              {t('dashboard.tutor.studio.colModule')}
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
          {modules.map((mod) => {
            const isBusy = updatingId === mod.id;
            const isLocked = mod.is_locked || !mod.is_published;

            return (
              <tr key={mod.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '14px 16px', fontWeight: 700, color: 'var(--text-muted)' }}>
                  #{mod.order}
                </td>
                <td style={{ padding: '14px 16px' }}>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{mod.title}</div>
                  {mod.unlock_date && (
                    <div
                      style={{
                        fontSize: '0.75rem',
                        color: 'var(--text-secondary)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        marginTop: '3px',
                      }}
                    >
                      <Calendar size={12} />
                      {t('dashboard.tutor.studio.autoUnlocks', {
                        date: new Date(mod.unlock_date).toLocaleDateString(),
                      })}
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
                  <button
                    onClick={() => handleToggleLock(mod)}
                    disabled={isBusy}
                    className={`btn btn-sm ${isLocked ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.78rem' }}
                  >
                    {isLocked ? <Unlock size={14} /> : <Lock size={14} />}
                    <span>
                      {isLocked
                        ? t('dashboard.tutor.studio.btnUnlock')
                        : t('dashboard.tutor.studio.btnLock')}
                    </span>
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
