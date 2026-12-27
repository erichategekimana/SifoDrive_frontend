/**
 * SifoDrive — Lightweight Public / Guest Exam API Service
 * =======================================================
 * Extracted from the 2,899-line AdminService so public routes (/pricing,
 * /practice-exams) never download admin console API code.
 */

import { HttpClient } from '../api/HttpClient';
import { ApiEndpoints } from '../api/ApiEndpoints';
import type {
  CandidateSessionItem,
  ExamCreditBalance,
  ExamPackageItem,
} from './AdminService';

export type { CandidateSessionItem, ExamCreditBalance, ExamPackageItem };

export class PublicExamService {
  private static instance: PublicExamService;
  private readonly http: HttpClient;

  private constructor() {
    this.http = HttpClient.getInstance();
  }

  public static getInstance(): PublicExamService {
    if (!PublicExamService.instance) {
      PublicExamService.instance = new PublicExamService();
    }
    return PublicExamService.instance;
  }

  public async getPublicExamPackages(includeAll: boolean = false): Promise<ExamPackageItem[]> {
    const query = includeAll ? '?include_all=true' : '';
    const res = await this.http.get<any>(`${ApiEndpoints.ADMIN.PUBLIC_EXAM_PACKAGES}${query}`);
    if (res && Array.isArray(res.data)) return res.data;
    if (Array.isArray(res)) return res;
    return [];
  }

  public async getPublicExamCredits(phone?: string, token?: string): Promise<ExamCreditBalance> {
    const candidateToken =
      token ||
      sessionStorage.getItem('sifo_candidate_access_token') ||
      localStorage.getItem('sifo_candidate_access_token') ||
      '';
    const queryParts: string[] = [];
    if (phone) queryParts.push(`phone_number=${encodeURIComponent(phone)}`);
    if (candidateToken) queryParts.push(`token=${encodeURIComponent(candidateToken)}`);
    const query = queryParts.length ? `?${queryParts.join('&')}` : '';
    const res = await this.http.get<any>(`${ApiEndpoints.ADMIN.PUBLIC_EXAM_CREDITS}${query}`);
    return res?.data || res;
  }

  public async requestPublicExamOTP(phone_number: string, full_name?: string): Promise<{
    phone_number: string;
    expires_in_seconds: number;
  }> {
    const res = await this.http.post<any>(ApiEndpoints.ADMIN.PUBLIC_EXAM_OTP_REQUEST, {
      phone_number,
      full_name: full_name || '',
    });
    return res?.data || res;
  }

  public async verifyPublicExamOTP(phone_number: string, otp_code: string): Promise<{
    phone_number: string;
    access_token?: string;
    verified: boolean;
  }> {
    const res = await this.http.post<any>(ApiEndpoints.ADMIN.PUBLIC_EXAM_OTP_VERIFY, {
      phone_number,
      otp_code,
    });
    const data = res?.data || res;
    if (data?.access_token) {
      try {
        sessionStorage.setItem('sifo_candidate_access_token', data.access_token);
        localStorage.setItem('sifo_candidate_access_token', data.access_token);
        const cleanPhone = (data.phone_number || phone_number || '').trim();
        if (cleanPhone) {
          sessionStorage.setItem(`sifo_candidate_token_${cleanPhone}`, data.access_token);
          localStorage.setItem(`sifo_candidate_token_${cleanPhone}`, data.access_token);
        }
      } catch {}
    }
    return data;
  }

  public async buyPublicExamCredits(payload: {
    package_key: string;
    paying_number: string;
    phone_number?: string;
    full_name?: string;
    exam_count?: number;
    enterprise_duration?: 'WEEKLY' | 'MONTHLY' | 'ANNUAL';
  }): Promise<any> {
    const res = await this.http.post<any>(ApiEndpoints.ADMIN.PUBLIC_EXAM_BUY, payload);
    return res?.data || res;
  }

  public async getPublicExamPaymentStatus(referenceId: string): Promise<any> {
    const res = await this.http.get<any>(ApiEndpoints.ADMIN.PUBLIC_EXAM_PAYMENT_STATUS(referenceId));
    const data = res?.data || res;
    if (data?.access_token) {
      try {
        sessionStorage.setItem('sifo_candidate_access_token', data.access_token);
        localStorage.setItem('sifo_candidate_access_token', data.access_token);
        if (data.phone_number) {
          sessionStorage.setItem(`sifo_candidate_token_${data.phone_number}`, data.access_token);
          localStorage.setItem(`sifo_candidate_token_${data.phone_number}`, data.access_token);
        }
      } catch {}
    }
    return data;
  }

  public async startPublicPracticeExam(phone?: string, token?: string): Promise<CandidateSessionItem> {
    const cleanPhone = (phone || '').trim();
    const candidateToken =
      token ||
      (cleanPhone
        ? sessionStorage.getItem(`sifo_candidate_token_${cleanPhone}`) ||
          localStorage.getItem(`sifo_candidate_token_${cleanPhone}`)
        : null) ||
      sessionStorage.getItem('sifo_candidate_access_token') ||
      localStorage.getItem('sifo_candidate_access_token') ||
      undefined;

    const res = await this.http.post<any>(ApiEndpoints.ADMIN.PUBLIC_EXAM_START, {
      phone_number: cleanPhone,
      access_token: candidateToken,
    });
    const session: CandidateSessionItem = res?.data || res;
    if (session?.session_token) {
      try {
        sessionStorage.setItem(`sifo_exam_token_${session.id}`, session.session_token);
        sessionStorage.setItem('sifo_active_exam_token', session.session_token);
      } catch {}
    }
    return session;
  }

  public async getPublicExamHistory(phone?: string): Promise<any[]> {
    const res = await this.http.get<any>(ApiEndpoints.ADMIN.PUBLIC_EXAM_HISTORY(phone));
    return Array.isArray(res) ? res : res?.data || [];
  }

  public async verifyPublicCertificate(hashOrCode: string): Promise<any> {
    return this.http.get<any>(ApiEndpoints.ADMIN.EXAM_CERTIFICATE_VERIFY(hashOrCode));
  }
}
