/**
 * src/features/lms/hooks/useLmsStudioData.ts
 * ============================================
 * Shared data-loading hook for the LMS Studio.
 *
 * Extracts all API calls from AdminCoursesPage into a single, reusable hook.
 * Each section component imports only what it needs — lazy loading is trivially
 * added per-section in future by replacing the relevant Promise.allSettled call.
 *
 * Design principles:
 *   - Single Responsibility: this hook is responsible for data + refetch only.
 *   - Open/Closed: new data sources are added here without touching consumers.
 *   - DRY: one `refetch` function replaces dozens of `loadAllData()` calls.
 */

import { useState, useEffect, useCallback } from 'react';
import { AdminService } from '../../../core/services/AdminService';
import type {
  CohortItem,
  AdminUserItem,
  LiveClassAdminItem,
  CurriculumItem,
  QuizItem,
  CohortActivityItem,
} from '../../../core/services/AdminService';

export interface LmsStudioData {
  curricula: CurriculumItem[];
  courses: any[];
  cohorts: CohortItem[];
  tutors: AdminUserItem[];
  students: AdminUserItem[];
  guests: AdminUserItem[];
  questions: any[];
  liveClasses: LiveClassAdminItem[];
  quizzes: QuizItem[];
  activities: CohortActivityItem[];
  isLoading: boolean;
  isRefetching: boolean;
  refetch: () => Promise<void>;
}

export type LmsStudioSlice =
  | 'curricula'
  | 'courses'
  | 'cohorts'
  | 'tutors'
  | 'students'
  | 'guests'
  | 'questions'
  | 'liveClasses'
  | 'quizzes'
  | 'activities';

const ALL_LMS_SLICES: LmsStudioSlice[] = [
  'curricula',
  'courses',
  'cohorts',
  'tutors',
  'students',
  'guests',
  'questions',
  'liveClasses',
  'quizzes',
  'activities',
];

export function useLmsStudioData(options?: { include?: LmsStudioSlice[] }): LmsStudioData {
  const adminService = AdminService.getInstance();
  const includeKey = (options?.include ?? ALL_LMS_SLICES).join(',');

  const [curricula, setCurricula] = useState<CurriculumItem[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [cohorts, setCohorts] = useState<CohortItem[]>([]);
  const [tutors, setTutors] = useState<AdminUserItem[]>([]);
  const [students, setStudents] = useState<AdminUserItem[]>([]);
  const [guests, setGuests] = useState<AdminUserItem[]>([]);
  const [questions, setQuestions] = useState<any[]>([]);
  const [liveClasses, setLiveClasses] = useState<LiveClassAdminItem[]>([]);
  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [activities, setActivities] = useState<CohortActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefetching, setIsRefetching] = useState<boolean>(false);

  const refetch = useCallback(async () => {
    const enabled = new Set(includeKey.split(',').filter(Boolean) as LmsStudioSlice[]);
    setIsRefetching(true);
    try {
      const [
        curriculaRes,
        coursesRes,
        cohortsRes,
        tutorsRes,
        studentsRes,
        guestsRes,
        questionsRes,
        classesRes,
        quizzesRes,
        activitiesRes,
      ] = await Promise.allSettled([
        enabled.has('curricula') ? adminService.getCurricula() : Promise.resolve(null),
        enabled.has('courses') ? adminService.getCourses() : Promise.resolve(null),
        enabled.has('cohorts') ? adminService.getCohorts() : Promise.resolve(null),
        enabled.has('tutors') ? adminService.getUsers({ role: 'TUTOR' }) : Promise.resolve(null),
        enabled.has('students') ? adminService.getUsers({ role: 'STUDENT' }) : Promise.resolve(null),
        enabled.has('guests') ? adminService.getUsers({ role: 'GUEST' }) : Promise.resolve(null),
        enabled.has('questions') ? adminService.getQuestions() : Promise.resolve(null),
        enabled.has('liveClasses') ? adminService.getLiveClasses() : Promise.resolve(null),
        enabled.has('quizzes') ? adminService.getQuizzes() : Promise.resolve(null),
        enabled.has('activities') ? adminService.getCohortActivities() : Promise.resolve(null),
      ]);

      if (curriculaRes.status === 'fulfilled' && curriculaRes.value !== null) setCurricula(curriculaRes.value);
      if (coursesRes.status === 'fulfilled' && coursesRes.value !== null) setCourses(coursesRes.value);
      if (cohortsRes.status === 'fulfilled' && cohortsRes.value !== null) setCohorts(cohortsRes.value);
      if (tutorsRes.status === 'fulfilled' && tutorsRes.value !== null) setTutors(tutorsRes.value.results || []);
      if (studentsRes.status === 'fulfilled' && studentsRes.value !== null) setStudents(studentsRes.value.results || []);
      if (guestsRes.status === 'fulfilled' && guestsRes.value !== null) setGuests(guestsRes.value.results || []);
      if (questionsRes.status === 'fulfilled' && questionsRes.value !== null) setQuestions(questionsRes.value);
      if (classesRes.status === 'fulfilled' && classesRes.value !== null) setLiveClasses(classesRes.value);
      if (quizzesRes.status === 'fulfilled' && quizzesRes.value !== null) {
        setQuizzes(Array.isArray(quizzesRes.value) ? quizzesRes.value : []);
      }
      if (activitiesRes.status === 'fulfilled' && activitiesRes.value !== null) {
        setActivities(Array.isArray(activitiesRes.value) ? activitiesRes.value : []);
      }
    } catch (err) {
      console.error('Failed to load LMS data:', err);
    } finally {
      setIsLoading(false);
      setIsRefetching(false);
    }
  }, [includeKey]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return {
    curricula,
    courses,
    cohorts,
    tutors,
    students,
    guests,
    questions,
    liveClasses,
    quizzes,
    activities,
    isLoading,
    isRefetching,
    refetch,
  };
}
