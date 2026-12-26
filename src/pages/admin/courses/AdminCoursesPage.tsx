import React, { useState, Suspense } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useTranslation } from '../../../context/I18nContext';
import { Spinner } from '../../../components/common/Spinner';
import { useLmsStudioData } from '../../../features/lms/hooks/useLmsStudioData';
import { CoursesHeader } from './CoursesHeader';
import { CoursesTabsNav, type LMSStudioSection } from './CoursesTabsNav';
import { lazyLoad } from '../../../routes/lazyLoad';

const CurriculaSection = lazyLoad(() => import('../../../features/lms/components/CurriculaSection'), 'CurriculaSection');
const CohortsSection = lazyLoad(() => import('../../../features/lms/components/CohortsSection'), 'CohortsSection');
const LearnersSection = lazyLoad(() => import('../../../features/lms/components/LearnersSection'), 'LearnersSection');
const TutorsSection = lazyLoad(() => import('../../../features/lms/components/TutorsSection'), 'TutorsSection');

export const AdminCoursesPage: React.FC = () => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const isTrainingAdmin = user?.isTrainingAdmin();
  const isSystemAdmin = user?.isSystemAdmin();

  const [activeSection, setActiveSection] = useState<LMSStudioSection>('curricula');

  const {
    curricula,
    courses,
    cohorts,
    tutors,
    students,
    guests,
    isLoading,
    isRefetching,
    refetch,
  } = useLmsStudioData({
    include: ['curricula', 'courses', 'cohorts', 'tutors', 'students', 'guests'],
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Page Header */}
      <CoursesHeader
        isTrainingAdmin={isTrainingAdmin}
        t={t}
        onRefresh={() => refetch()}
        isLoading={isLoading}
        isRefetching={isRefetching}
      />

      {/* Functional Section Navigation Tabs */}
      <CoursesTabsNav
        activeSection={activeSection}
        onSectionChange={setActiveSection}
        curriculaCount={curricula.length}
        cohortsCount={cohorts.length}
        learnersCount={students.length + guests.length}
        tutorsCount={tutors.length}
        t={t}
      />

      {/* Main Studio View Body */}
      {isLoading && courses.length === 0 && curricula.length === 0 ? (
        <div style={{ padding: '80px 0', textAlign: 'center' }}>
          <Spinner message="Loading LMS Studio data..." />
        </div>
      ) : (
        <Suspense fallback={<div style={{ padding: '48px 0', display: 'flex', justifyContent: 'center' }}><Spinner /></div>}>
          {activeSection === 'curricula' && (
            <CurriculaSection
              curricula={curricula}
              courses={courses}
              isSystemAdmin={isSystemAdmin}
              isTrainingAdmin={isTrainingAdmin}
              refetch={refetch}
            />
          )}

          {activeSection === 'cohorts' && (
            <CohortsSection
              cohorts={cohorts}
              tutors={tutors}
              refetch={refetch}
            />
          )}

          {activeSection === 'learners' && (
            <LearnersSection
              students={students}
              guests={guests}
              cohorts={cohorts}
              tutors={tutors}
              refetch={refetch}
            />
          )}

          {activeSection === 'tutors' && (
            <TutorsSection
              tutors={tutors}
              cohorts={cohorts}
              curricula={curricula}
              courses={courses}
              refetch={refetch}
            />
          )}
        </Suspense>
      )}
    </div>
  );
};

export default AdminCoursesPage;
