import { ApiEndpoints } from '../api/ApiEndpoints';
import { HttpClient } from '../api/HttpClient';
import { ResponseCache } from '../api/ResponseCache';
import { LiveClass, type LiveClassDTO } from '../models/LiveClass';
import type { LiveClassScheduleItem } from './AdminService';
export type { LiveClassScheduleItem };
import { Logger } from '../utils/Logger';

const logger = new Logger('LiveClassService');

export class LiveClassService {
  private static instance: LiveClassService;
  private readonly http: HttpClient;

  private constructor() {
    this.http = HttpClient.getInstance();
  }

  public static getInstance(): LiveClassService {
    if (!LiveClassService.instance) {
      LiveClassService.instance = new LiveClassService();
    }
    return LiveClassService.instance;
  }

  /**
   * Fetch master class schedules (one record per recurring course offering)
   */
  public async getSchedules(params?: { cohort?: string }): Promise<LiveClassScheduleItem[]> {
    const cacheKey = `live:schedules:${params?.cohort || 'all'}`;
    return ResponseCache.getInstance().getOrFetch(cacheKey, async () => {
      logger.info('Fetching live class master schedules');
      try {
        let url = ApiEndpoints.LIVE_CLASSES.SCHEDULES;
        if (params?.cohort) {
          url += `?cohort=${encodeURIComponent(params.cohort)}`;
        }
        const data = await this.http.get<any>(url);
        const results = Array.isArray(data) ? data : data?.results || [];
        return results;
      } catch (err) {
        logger.error('Failed to load master schedules:', err);
        return [];
      }
    }, 45_000);
  }

  /**
   * Fetch single master schedule detail with child session dates
   */
  public async getScheduleDetail(scheduleId: string): Promise<LiveClassScheduleItem | null> {
    return ResponseCache.getInstance().getOrFetch(`live:schedule:${scheduleId}`, async () => {
      logger.info(`Fetching live class schedule detail ${scheduleId}`);
      try {
        const data = await this.http.get<any>(ApiEndpoints.LIVE_CLASSES.SCHEDULE_DETAIL(scheduleId));
        return data?.data || data;
      } catch (err) {
        logger.error(`Failed to load schedule detail ${scheduleId}:`, err);
        return null;
      }
    }, 30_000);
  }

  /**
   * Fetch scheduled live classes from database
   */
  public async getClasses(params?: { upcoming?: boolean; cohort?: string; month?: string }): Promise<LiveClass[]> {
    const queryParts: string[] = [];
    if (params?.upcoming) queryParts.push('upcoming=true');
    if (params?.cohort) queryParts.push(`cohort=${encodeURIComponent(params.cohort)}`);
    if (params?.month) queryParts.push(`month=${encodeURIComponent(params.month)}`);
    const qs = queryParts.join('&');
    const cacheKey = `live:classes:${qs || 'all'}`;

    return ResponseCache.getInstance().getOrFetch(cacheKey, async () => {
      logger.info('Fetching live classes schedule');
      try {
        const url = qs ? `${ApiEndpoints.LIVE_CLASSES.LIST}?${qs}` : ApiEndpoints.LIVE_CLASSES.LIST;
        const data = await this.http.get<any>(url);
        const results = Array.isArray(data) ? data : data?.results || [];
        return results.map((dto: LiveClassDTO) => new LiveClass(dto));
      } catch (err) {
        logger.error('Failed to load live classes from database:', err);
        return [];
      }
    }, 30_000);
  }

  /**
   * Post or update recent session recording (Tutor as host or Training Admin)
   */
  public async postRecording(classId: string, recordingUrl: string, notes?: string): Promise<LiveClass> {
    logger.info(`Posting recording for live class ${classId}`);
    try {
      const data = await this.http.post<any>(ApiEndpoints.LIVE_CLASSES.RECORDING(classId), {
        recording_url: recordingUrl,
        notes: notes || undefined,
      });
      ResponseCache.getInstance().invalidate('live:');
      const dto: LiveClassDTO = data?.data || data;
      return new LiveClass(dto);
    } catch (err) {
      logger.error('Failed to post live class recording:', err);
      throw err;
    }
  }

  /**
   * Add or publish recording directly with Google Link, date, and time
   */
  public async addRecording(payload: {
    sessionId?: string;
    title?: string;
    date: string;
    startTime?: string;
    endTime?: string;
    googleLink: string;
    notes?: string;
    cohortId?: string;
  }): Promise<LiveClass> {
    logger.info('Adding live class recording', payload);
    try {
      const data = await this.http.post<any>(ApiEndpoints.LIVE_CLASSES.RECORDINGS_ADD, {
        session_id: payload.sessionId || undefined,
        title: payload.title,
        scheduled_date: payload.date,
        start_time: payload.startTime,
        end_time: payload.endTime,
        recording_url: payload.googleLink,
        notes: payload.notes || undefined,
        cohort: payload.cohortId || undefined,
      });
      ResponseCache.getInstance().invalidate('live:');
      const dto: LiveClassDTO = data?.data || data;
      return new LiveClass(dto);
    } catch (err) {
      logger.error('Failed to add recording:', err);
      throw err;
    }
  }

  /**
   * Schedule new live class session (Training Admin)
   */
  public async scheduleClass(payload: Partial<LiveClassDTO>): Promise<LiveClass> {
    logger.info('Scheduling live class');
    try {
      const data = await this.http.post<any>(ApiEndpoints.LIVE_CLASSES.LIST, payload);
      ResponseCache.getInstance().invalidate('live:');
      const dto: LiveClassDTO = data?.data || data;
      return new LiveClass(dto);
    } catch (err) {
      logger.error('Failed to schedule live class:', err);
      throw err;
    }
  }

  /**
   * Update live class session details (Training Admin or Tutor)
   */
  public async updateClass(classId: string, payload: Partial<LiveClassDTO>): Promise<LiveClass> {
    logger.info(`Updating live class ${classId}`);
    try {
      const data = await this.http.patch<any>(ApiEndpoints.LIVE_CLASSES.DETAIL(classId), payload);
      ResponseCache.getInstance().invalidate('live:');
      const dto: LiveClassDTO = data?.data || data;
      return new LiveClass(dto);
    } catch (err) {
      logger.error('Failed to update live class:', err);
      throw err;
    }
  }

  /**
   * Delete a live class schedule (Training Admin or System Admin)
   */
  public async deleteClass(classId: string): Promise<void> {
    logger.info(`Deleting live class ${classId}`);
    try {
      await this.http.delete<any>(ApiEndpoints.LIVE_CLASSES.DETAIL(classId));
      ResponseCache.getInstance().invalidate('live:');
    } catch (err) {
      logger.error('Failed to delete live class:', err);
      throw err;
    }
  }

  /**
   * Get attendance summary
   */
  public async getAttendanceSummary(): Promise<any> {
    return ResponseCache.getInstance().getOrFetch('live:my-attendance', async () => {
      try {
        return await this.http.get(ApiEndpoints.LIVE_CLASSES.MY_ATTENDANCE);
      } catch {
        return {
          attendance_rate: 0,
          total_sessions: 0,
          attended: 0,
        };
      }
    }, 45_000);
  }

  /**
   * Get attendance records for a specific live class (Tutors & Admins)
   */
  public async getClassAttendance(classId: string): Promise<ClassAttendanceItem[]> {
    logger.info(`Fetching attendance records for class ${classId}`);
    try {
      const res = await this.http.get<any>(ApiEndpoints.LIVE_CLASSES.CLASS_ATTENDANCE(classId));
      let rawList = res;
      if (res && typeof res === 'object') {
        if (Array.isArray(res.data)) {
          rawList = res.data;
        } else if (Array.isArray(res.results)) {
          rawList = res.results;
        } else if (res.data && Array.isArray(res.data.results)) {
          rawList = res.data.results;
        }
      }
      return Array.isArray(rawList) ? rawList : [];
    } catch (err) {
      logger.error(`Failed to fetch attendance for class ${classId}:`, err);
      return [];
    }
  }

  /**
   * Batch record or update student attendance for a live class session
   */
  public async batchRecordAttendance(
    classId: string,
    records: BatchAttendancePayloadItem[]
  ): Promise<{ live_class_id: string; updated_count: number }> {
    logger.info(`Batch recording attendance for class ${classId} (${records.length} records)`);
    try {
      const res = await this.http.post<any>(
        ApiEndpoints.LIVE_CLASSES.CLASS_ATTENDANCE_BATCH(classId),
        { records }
      );
      ResponseCache.getInstance().invalidate('live:');
      ResponseCache.getInstance().invalidate('tutor:');
      return res?.data || res;
    } catch (err) {
      logger.error(`Failed to batch record attendance for class ${classId}:`, err);
      throw err;
    }
  }

  /**
   * Get individual student attendance details and summary
   */
  public async getStudentAttendanceDetail(studentId: string): Promise<StudentAttendanceDetailDTO | null> {
    logger.info(`Fetching attendance report for student ${studentId}`);
    try {
      const res = await this.http.get<any>(ApiEndpoints.LIVE_CLASSES.STUDENT_ATTENDANCE(studentId));
      return res?.data || res || null;
    } catch (err) {
      logger.error(`Failed to fetch student attendance for student ${studentId}:`, err);
      return null;
    }
  }
}

export interface ClassAttendanceItem {
  id: string;
  live_class: string;
  class_title?: string;
  scheduled_at?: string;
  student: string;
  student_name: string;
  student_phone?: string;
  student_photo?: string | null;
  status: 'PRESENT' | 'LATE' | 'ABSENT' | 'EXCUSED';
  joined_at?: string | null;
  minutes_attended?: number;
  marked_by?: string;
  marked_by_name?: string;
  notes?: string;
  created_at?: string;
  updated_at?: string;
}

export interface BatchAttendancePayloadItem {
  student_id: string;
  status: 'PRESENT' | 'LATE' | 'ABSENT' | 'EXCUSED';
  minutes_attended?: number;
  joined_at?: string | null;
  notes?: string;
}

export interface StudentAttendanceDetailDTO {
  student_id: string;
  student_name: string;
  phone_number?: string;
  profile_photo?: string | null;
  summary: {
    rate?: number;
    percentage?: number;
    present_count?: number;
    late_count?: number;
    absent_count?: number;
    excused_count?: number;
    total_attended?: number;
    total_classes?: number;
  };
  attendances: ClassAttendanceItem[];
}

