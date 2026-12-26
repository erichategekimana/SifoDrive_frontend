import { HttpClient } from '../api/HttpClient';
import { ApiEndpoints } from '../api/ApiEndpoints';
import { ResponseCache } from '../api/ResponseCache';

export interface AssignedCurriculumRef {
  id: string;
  name?: string;
  title?: string;
  code?: string;
}

export interface AssignedCourseRef {
  id: string;
  title?: string;
  name?: string;
  code?: string;
  curriculum_id?: string;
}

export interface TutorAdminSummary {
  id: string;
  full_name: string;
  phone_number: string;
  email: string | null;
  status: string;
  assigned_curricula_count: number;
  assigned_courses_count: number;
  assigned_cohorts_count: number;
  assigned_curricula: AssignedCurriculumRef[];
  assigned_courses: AssignedCourseRef[];
}

export interface CohortSelectorItem {
  id: string;
  name: string;
  code: string;
  identifier?: string;
  status?: string;
  max_capacity?: number;
  schedule_description?: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
  student_count: number;
}

export interface CohortStudentItem {
  id: string;
  name: string;
  first_name?: string;
  last_name?: string;
  student_id: string;
  phone_number: string;
  email?: string;
  category: string;
  profile_photo?: string | null;
  enrolled_at?: string;
}

export interface CohortDeadlineItem {
  id: string;
  type: 'QUIZ' | 'ACTIVITY';
  title: string;
  cohort_id: string;
  cohort_name: string;
  cohort_identifier: string;
  course_id: string;
  course_title: string;
  due_date: string | null;
  is_extended?: boolean;
  submissions_count?: number;
  total_students?: number;
  status: 'OPEN' | 'UPCOMING' | 'PASSED';
}

export interface CohortCourseItem {
  id: string;
  title: string;
  code: string;
  curriculum_id: string;
  curriculum_name: string;
  modules_count?: number;
}

export interface CohortModuleItem {
  id: string;
  title: string;
  order: number;
  is_default_published: boolean;
  is_published: boolean;
  is_locked: boolean;
  unlock_date: string | null;
  lessons_count?: number;
}

export interface CohortQuizItem {
  id: string;
  title: string;
  pass_score: number;
  allow_tutor_scheduling: boolean;
  default_open_date: string | null;
  default_deadline: string | null;
  open_date: string | null;
  deadline: string | null;
  extended_deadline: string | null;
  extension_reason: string;
  is_published: boolean;
  is_locked: boolean;
}

export type ActivityType = 'ASSIGNMENT' | 'PRACTICAL_DRILL' | 'CASE_STUDY' | 'DISCUSSION' | 'READING_EXERCISE' | string;
export type SubmissionType = 'FILE_UPLOAD' | 'TEXT_RESPONSE' | 'ONLINE_TEXT' | 'BOTH' | 'PRACTICAL_CHECKLIST' | 'PRACTICAL_EVALUATION' | 'NONE' | string;
export type SubmissionStatus = 'PENDING' | 'SUBMITTED' | 'GRADED' | 'RESUBMISSION_REQUESTED' | string;
export type ActivityResourceType = 'TEXT' | 'IMAGE' | 'GOOGLE_SLIDES' | 'PDF' | 'LINK';

export interface CohortActivityItem {
  id: string;
  cohort: string;
  cohort_name?: string;
  course: string;
  course_title?: string;
  module?: string | null;
  module_title?: string | null;
  created_by?: string;
  created_by_name?: string;
  tutor?: string;
  tutor_name?: string;
  title: string;
  title_kinyarwanda?: string;
  description: string;
  description_kinyarwanda?: string;
  instructions?: string;
  activity_type: ActivityType;
  submission_type: SubmissionType;
  allowed_submission_methods?: string[];
  resource_type?: ActivityResourceType;
  attachment?: string | null;
  attachment_file?: string | null;
  attachment_url?: string;
  total_points?: number;
  passing_points?: number;
  max_score?: number;
  pass_score?: number;
  open_date?: string | null;
  due_date: string | null;
  allow_late_submission?: boolean;
  allow_late_submissions?: boolean;
  late_penalty_percent?: number;
  is_published: boolean;
  is_locked: boolean;
  grades_published?: boolean;
  release_grades_immediately?: boolean;
  submission_count: number;
  graded_count: number;
  submission?: StudentActivitySubmissionItem | null;
  my_submission?: StudentActivitySubmissionItem | null;
  created_at?: string;
  updated_at?: string;
}

export interface StudentActivitySubmissionItem {
  id: string;
  activity: string;
  activity_title?: string;
  student: string;
  student_name?: string;
  student_phone?: string;
  submission_type?: SubmissionType;
  submission_method?: string;
  submission_text?: string;
  submission_link?: string;
  text_content?: string;
  attachment?: string | null;
  attachment_file?: string | null;
  status: SubmissionStatus;
  score: number | null;
  is_score_published?: boolean;
  max_score?: number;
  tutor_feedback?: string;
  feedback?: string;
  tutor?: string | null;
  tutor_name?: string | null;
  graded_by?: string;
  graded_by_name?: string;
  submitted_at: string;
  graded_at?: string | null;
}

export class TutorLmsService {
  private static instance: TutorLmsService;
  private http: HttpClient;

  private constructor() {
    this.http = HttpClient.getInstance();
  }

  public static getInstance(): TutorLmsService {
    if (!TutorLmsService.instance) {
      TutorLmsService.instance = new TutorLmsService();
    }
    return TutorLmsService.instance;
  }

  // --- Training Admin: Tutor Accreditation ---

  public async getAdminTutors(): Promise<TutorAdminSummary[]> {
    return ResponseCache.getInstance().getOrFetch('tutorlms:admin-tutors', () =>
      this.http.get<TutorAdminSummary[]>(ApiEndpoints.LMS.ADMIN_TUTORS), 45_000);
  }

  public async getTutorCurricula(tutorId: string): Promise<any[]> {
    const url = ApiEndpoints.LMS.ADMIN_TUTOR_CURRICULA(tutorId);
    return ResponseCache.getInstance().getOrFetch(`tutorlms:curricula:${tutorId}`, () =>
      this.http.get<any[]>(url), 45_000);
  }

  public async assignCurricula(tutorId: string, curriculumIds: string[]): Promise<{ message: string; assigned_curricula_ids: string[] }> {
    const url = ApiEndpoints.LMS.ADMIN_TUTOR_CURRICULA(tutorId);
    const res = await this.http.post<{ message: string; assigned_curricula_ids: string[] }>(url, {
      curriculum_ids: curriculumIds,
    });
    ResponseCache.getInstance().invalidate('tutorlms:');
    return res;
  }

  public async getTutorCourses(tutorId: string): Promise<any[]> {
    const url = ApiEndpoints.LMS.ADMIN_TUTOR_COURSES(tutorId);
    return ResponseCache.getInstance().getOrFetch(`tutorlms:courses:${tutorId}`, () =>
      this.http.get<any[]>(url), 45_000);
  }

  public async assignCourses(tutorId: string, courseIds: string[]): Promise<{ message: string; assigned_course_ids: string[] }> {
    const url = ApiEndpoints.LMS.ADMIN_TUTOR_COURSES(tutorId);
    const res = await this.http.post<{ message: string; assigned_course_ids: string[] }>(url, {
      course_ids: courseIds,
    });
    ResponseCache.getInstance().invalidate('tutorlms:');
    return res;
  }

  // --- Tutor LMS Studio: Cohorts & Content Control ---

  public async getTutorCohorts(): Promise<CohortSelectorItem[]> {
    return ResponseCache.getInstance().getOrFetch('tutorlms:cohorts', () =>
      this.http.get<CohortSelectorItem[]>(ApiEndpoints.LMS.TUTOR_COHORTS), 45_000);
  }

  public async getCohortStudents(cohortId: string): Promise<CohortStudentItem[]> {
    return ResponseCache.getInstance().getOrFetch(`tutorlms:cohort-students:${cohortId}`, async () => {
      try {
        const url = ApiEndpoints.LMS.TUTOR_COHORT_STUDENTS(cohortId);
        const res = await this.http.get<any>(url);
        const data = res?.data || res || [];
        return Array.isArray(data) ? data : [];
      } catch (err) {
        console.warn('Failed to fetch cohort students:', err);
        return [];
      }
    }, 45_000);
  }

  public async getTutorDeadlines(): Promise<CohortDeadlineItem[]> {
    return ResponseCache.getInstance().getOrFetch('tutorlms:deadlines', async () => {
      try {
        const res = await this.http.get<any>(ApiEndpoints.LMS.TUTOR_DEADLINES);
        const data = res?.data || res || [];
        return Array.isArray(data) ? data : [];
      } catch {
        return [];
      }
    }, 30_000);
  }

  public async getCohortCourses(cohortId: string): Promise<CohortCourseItem[]> {
    const url = ApiEndpoints.LMS.TUTOR_COHORT_COURSES(cohortId);
    return ResponseCache.getInstance().getOrFetch(`tutorlms:cohort-courses:${cohortId}`, () =>
      this.http.get<CohortCourseItem[]>(url), 45_000);
  }

  public async getCohortModules(cohortId: string, courseId: string): Promise<CohortModuleItem[]> {
    const url = ApiEndpoints.LMS.TUTOR_COHORT_MODULES(cohortId, courseId);
    return ResponseCache.getInstance().getOrFetch(`tutorlms:cohort-modules:${cohortId}:${courseId}`, () =>
      this.http.get<CohortModuleItem[]>(url), 30_000);
  }

  public async updateCohortModuleRelease(
    cohortId: string,
    moduleId: string,
    payload: { is_published?: boolean; is_locked?: boolean; unlock_date?: string | null }
  ): Promise<CohortModuleItem> {
    const url = ApiEndpoints.LMS.TUTOR_COHORT_MODULE_RELEASE(cohortId, moduleId);
    const res = await this.http.post<CohortModuleItem>(url, payload);
    ResponseCache.getInstance().invalidate('tutorlms:cohort-modules:');
    ResponseCache.getInstance().invalidate('lms:course');
    return res;
  }

  public async getCohortQuizzes(cohortId: string, courseId: string): Promise<CohortQuizItem[]> {
    const url = ApiEndpoints.LMS.TUTOR_COHORT_QUIZZES(cohortId, courseId);
    return ResponseCache.getInstance().getOrFetch(`tutorlms:cohort-quizzes:${cohortId}:${courseId}`, () =>
      this.http.get<CohortQuizItem[]>(url), 30_000);
  }

  public async scheduleCohortQuiz(
    cohortId: string,
    quizId: string,
    payload: {
      open_date?: string | null;
      deadline?: string | null;
      is_published?: boolean;
      is_locked?: boolean;
    }
  ): Promise<CohortQuizItem> {
    const url = ApiEndpoints.LMS.TUTOR_COHORT_QUIZ_SCHEDULE(cohortId, quizId);
    const res = await this.http.post<CohortQuizItem>(url, payload);
    ResponseCache.getInstance().invalidate('tutorlms:');
    ResponseCache.getInstance().invalidate('admin:quizzes');
    return res;
  }

  public async extendCohortQuizDeadline(
    cohortId: string,
    quizId: string,
    payload: { extended_deadline: string; extension_reason: string }
  ): Promise<CohortQuizItem> {
    const url = ApiEndpoints.LMS.TUTOR_COHORT_QUIZ_EXTEND(cohortId, quizId);
    const res = await this.http.post<CohortQuizItem>(url, payload);
    ResponseCache.getInstance().invalidate('tutorlms:');
    ResponseCache.getInstance().invalidate('admin:quizzes');
    return res;
  }

  // --- Tutor Activities Management ---

  public async getCohortActivities(cohortId: string, courseId?: string): Promise<CohortActivityItem[]> {
    let url = ApiEndpoints.LMS.TUTOR_COHORT_ACTIVITIES(cohortId);
    if (courseId) {
      url += `?course_id=${encodeURIComponent(courseId)}`;
    }
    return ResponseCache.getInstance().getOrFetch(`tutorlms:cohort-activities:${cohortId}:${courseId || 'all'}`, () =>
      this.http.get<CohortActivityItem[]>(url), 30_000);
  }

  public async createCohortActivity(
    cohortId: string,
    data: Partial<CohortActivityItem> | FormData
  ): Promise<CohortActivityItem> {
    const url = ApiEndpoints.LMS.TUTOR_COHORT_ACTIVITIES(cohortId);
    const res = await this.http.post<CohortActivityItem>(url, data);
    ResponseCache.getInstance().invalidate('tutorlms:');
    return res;
  }

  public async updateCohortActivity(
    cohortId: string,
    activityId: string,
    data: Partial<CohortActivityItem> | FormData
  ): Promise<CohortActivityItem> {
    const url = ApiEndpoints.LMS.TUTOR_COHORT_ACTIVITY_DETAIL(cohortId, activityId);
    const res = await this.http.patch<CohortActivityItem>(url, data);
    ResponseCache.getInstance().invalidate('tutorlms:');
    return res;
  }

  public async deleteCohortActivity(cohortId: string, activityId: string): Promise<void> {
    const url = ApiEndpoints.LMS.TUTOR_COHORT_ACTIVITY_DETAIL(cohortId, activityId);
    await this.http.delete(url);
    ResponseCache.getInstance().invalidate('tutorlms:');
  }

  public async getActivitySubmissions(cohortId: string, activityId: string): Promise<StudentActivitySubmissionItem[]> {
    const url = ApiEndpoints.LMS.TUTOR_COHORT_ACTIVITY_SUBMISSIONS(cohortId, activityId);
    return ResponseCache.getInstance().getOrFetch(`tutorlms:activity-subs:${cohortId}:${activityId}`, () =>
      this.http.get<StudentActivitySubmissionItem[]>(url), 20_000);
  }

  public async gradeActivitySubmission(
    cohortId: string,
    activityId: string,
    submissionId: string,
    payload: { score: number; feedback?: string }
  ): Promise<StudentActivitySubmissionItem> {
    const url = ApiEndpoints.LMS.TUTOR_COHORT_ACTIVITY_GRADE(cohortId, activityId, submissionId);
    const res = await this.http.post<StudentActivitySubmissionItem>(url, payload);
    ResponseCache.getInstance().invalidate('tutorlms:');
    return res;
  }

  public async publishActivityGrades(cohortId: string, activityId: string): Promise<CohortActivityItem> {
    const url = ApiEndpoints.LMS.TUTOR_COHORT_ACTIVITY_PUBLISH_GRADES(cohortId, activityId);
    const res = await this.http.post<CohortActivityItem>(url, {});
    ResponseCache.getInstance().invalidate('tutorlms:');
    return res;
  }

  // --- Student Cohort Activities ---

  public async getStudentCohortActivities(cohortId?: string, courseId?: string): Promise<CohortActivityItem[]> {
    let url = ApiEndpoints.LMS.STUDENT_COHORT_ACTIVITIES(cohortId);
    if (courseId) {
      url += `?course_id=${encodeURIComponent(courseId)}`;
    }
    return ResponseCache.getInstance().getOrFetch(`tutorlms:student-activities:${cohortId || 'me'}:${courseId || 'all'}`, () =>
      this.http.get<CohortActivityItem[]>(url), 30_000);
  }

  public async submitStudentActivity(
    cohortId: string,
    activityId: string,
    formData: FormData
  ): Promise<StudentActivitySubmissionItem> {
    const url = ApiEndpoints.LMS.STUDENT_COHORT_ACTIVITY_SUBMIT(cohortId, activityId);
    const res = await this.http.post<StudentActivitySubmissionItem>(url, formData);
    ResponseCache.getInstance().invalidate('tutorlms:');
    return res;
  }
}
