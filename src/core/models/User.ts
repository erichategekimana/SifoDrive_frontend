/**
 * Sifo Drive — User Domain Model
 * Encapsulates identity, role permissions, and legal consent status.
 */

export type UserRole = 'GUEST' | 'STUDENT' | 'TUTOR' | 'AGENT' | 'FINANCE_OFFICER' | 'BOARD_REVIEWER' | 'TRAINING_ADMIN' | 'ENTERPRISE_ADMIN' | 'SYSTEM_ADMIN';
export type UserStatus = 'PENDING_VERIFICATION' | 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';

export interface UserDTO {
  id: string;
  phone_number?: string;
  phoneNumber?: string;
  email?: string;
  role: UserRole;
  full_name?: string;
  fullName?: string;
  first_name?: string;
  firstName?: string;
  last_name?: string;
  lastName?: string;
  profile_photo?: string | null;
  profilePhoto?: string | null;
  biography?: string;
  links?: Array<{ title: string; url: string }>;
  contact_methods?: Array<{ type: string; value: string; is_primary?: boolean }>;
  contactMethods?: Array<{ type: string; value: string; is_primary?: boolean }>;
  two_factor_enabled?: boolean;
  twoFactorEnabled?: boolean;
  two_factor_method?: 'phone' | 'email';
  twoFactorMethod?: 'phone' | 'email';
  last_login_ip?: string | null;
  lastLoginIp?: string | null;
  last_login?: string | null;
  lastLogin?: string | null;
  status: UserStatus;
  student_id?: string | null;
  studentId?: string | null;
  terms_accepted?: boolean;
  termsAccepted?: boolean;
  privacy_accepted?: boolean;
  privacyAccepted?: boolean;
  enrollment_status?: 'ENROLLED' | 'ENDED' | 'SEAT_RESERVED' | 'RESERVATION_EXPIRED' | 'UNENROLLED' | 'NOT_APPLICABLE';
  enrollmentStatus?: 'ENROLLED' | 'ENDED' | 'SEAT_RESERVED' | 'RESERVATION_EXPIRED' | 'UNENROLLED' | 'NOT_APPLICABLE';
  tuition_payment_status?: 'UNPAID' | 'CONDITIONAL' | 'PAID' | null;
  tuitionPaymentStatus?: 'UNPAID' | 'CONDITIONAL' | 'PAID' | null;
  tuition_payment_method?: 'MOMO' | 'BANK_TRANSFER' | 'SPONSORED' | null;
  tuitionPaymentMethod?: 'MOMO' | 'BANK_TRANSFER' | 'SPONSORED' | null;
  tuition_payment_reference?: string;
  tuitionPaymentReference?: string;
  cohort_name?: string | null;
  cohortName?: string | null;
  cohort_code?: string | null;
  cohortCode?: string | null;
  cohort_start_date?: string | null;
  cohortStartDate?: string | null;
  cohort_end_date?: string | null;
  cohortEndDate?: string | null;
  cohort_phase?: 'UPCOMING' | 'ACTIVE' | 'ENDED' | null;
  cohortPhase?: 'UPCOMING' | 'ACTIVE' | 'ENDED' | null;
  reserved_cohort_name?: string | null;
  reservedCohortName?: string | null;
  reserved_cohort_start_date?: string | null;
  reservedCohortStartDate?: string | null;
  reserved_cohort_end_date?: string | null;
  reservedCohortEndDate?: string | null;
  reservation_expires_at?: string | null;
  reservationExpiresAt?: string | null;
  tuition_fee_rwf?: number;
  tuitionFeeRwf?: number;
  has_active_tuition?: boolean;
  hasActiveTuition?: boolean;
}

export class User {
  public readonly id: string;
  public readonly phoneNumber: string;
  public readonly email: string;
  public readonly role: UserRole;
  public readonly fullName: string;
  public readonly firstName: string;
  public readonly lastName: string;
  public readonly profilePhoto: string | null;
  public readonly biography: string;
  public readonly links: Array<{ title: string; url: string }>;
  public readonly contactMethods: Array<{ type: string; value: string; is_primary?: boolean }>;
  public readonly twoFactorEnabled: boolean;
  public readonly twoFactorMethod: 'phone' | 'email';
  public readonly lastLoginIp: string | null;
  public readonly lastLogin: string | null;
  public readonly status: UserStatus;
  public readonly studentId: string | null;
  public readonly termsAccepted: boolean;
  public readonly privacyAccepted: boolean;
  public readonly enrollmentStatus: 'ENROLLED' | 'ENDED' | 'SEAT_RESERVED' | 'RESERVATION_EXPIRED' | 'UNENROLLED' | 'NOT_APPLICABLE';
  public readonly tuitionPaymentStatus: 'UNPAID' | 'CONDITIONAL' | 'PAID' | null;
  public readonly tuitionPaymentMethod: 'MOMO' | 'BANK_TRANSFER' | 'SPONSORED' | null;
  public readonly tuitionPaymentReference: string;
  public readonly cohortName: string | null;
  public readonly cohortCode: string | null;
  public readonly cohortStartDate: string | null;
  public readonly cohortEndDate: string | null;
  public readonly cohortPhase: 'UPCOMING' | 'ACTIVE' | 'ENDED' | null;
  public readonly reservedCohortName: string | null;
  public readonly reservedCohortStartDate: string | null;
  public readonly reservedCohortEndDate: string | null;
  public readonly reservationExpiresAt: string | null;
  public readonly tuitionFeeRwf: number;
  public readonly hasActiveTuition: boolean;

  constructor(dto: UserDTO) {
    this.id = dto.id;
    this.phoneNumber = dto.phoneNumber || dto.phone_number || '';
    this.email = dto.email || '';
    this.role = dto.role;
    this.firstName = dto.firstName || dto.first_name || '';
    this.lastName = dto.lastName || dto.last_name || '';
    this.fullName = dto.fullName || dto.full_name || `${this.firstName} ${this.lastName}`.trim() || 'User';
    let photo = dto.profilePhoto ?? dto.profile_photo ?? null;
    if (photo && typeof photo === 'string') {
      const trimmed = photo.trim();
      if (trimmed) {
        if (
          trimmed.startsWith('http://') ||
          trimmed.startsWith('https://') ||
          trimmed.startsWith('data:') ||
          trimmed.startsWith('blob:')
        ) {
          photo = trimmed;
        } else if (trimmed.startsWith('/media/')) {
          photo = trimmed;
        } else if (trimmed.startsWith('media/')) {
          photo = `/${trimmed}`;
        } else if (trimmed.startsWith('/')) {
          photo = `/media${trimmed}`;
        } else {
          photo = `/media/${trimmed}`;
        }
      } else {
        photo = null;
      }
    }
    this.profilePhoto = photo;
    this.biography = dto.biography || '';
    this.links = Array.isArray(dto.links) ? dto.links : [];
    this.contactMethods = Array.isArray(dto.contactMethods || dto.contact_methods) ? (dto.contactMethods || dto.contact_methods)! : [];
    this.twoFactorEnabled = Boolean(dto.twoFactorEnabled ?? dto.two_factor_enabled ?? false);
    this.twoFactorMethod = dto.twoFactorMethod || dto.two_factor_method || 'phone';
    this.lastLoginIp = dto.lastLoginIp ?? dto.last_login_ip ?? null;
    this.lastLogin = dto.lastLogin ?? dto.last_login ?? null;
    this.status = dto.status;
    this.studentId = dto.studentId ?? dto.student_id ?? null;
    this.termsAccepted = Boolean(
      dto.termsAccepted ??
      dto.terms_accepted ??
      (dto as any).has_accepted_terms
    );
    this.privacyAccepted = Boolean(
      dto.privacyAccepted ??
      dto.privacy_accepted ??
      (dto as any).has_accepted_privacy_policy
    );
    this.enrollmentStatus = dto.enrollmentStatus ?? dto.enrollment_status ?? (this.role === 'STUDENT' ? 'UNENROLLED' : 'NOT_APPLICABLE');
    this.tuitionPaymentStatus = dto.tuitionPaymentStatus ?? dto.tuition_payment_status ?? null;
    this.tuitionPaymentMethod = dto.tuitionPaymentMethod ?? dto.tuition_payment_method ?? null;
    this.tuitionPaymentReference = dto.tuitionPaymentReference ?? dto.tuition_payment_reference ?? '';
    this.cohortName = dto.cohortName ?? dto.cohort_name ?? null;
    this.cohortCode = dto.cohortCode ?? dto.cohort_code ?? null;
    this.cohortStartDate = dto.cohortStartDate ?? dto.cohort_start_date ?? null;
    this.cohortEndDate = dto.cohortEndDate ?? dto.cohort_end_date ?? null;
    this.cohortPhase = dto.cohortPhase ?? dto.cohort_phase ?? null;
    this.reservedCohortName = dto.reservedCohortName ?? dto.reserved_cohort_name ?? null;
    this.reservedCohortStartDate = dto.reservedCohortStartDate ?? dto.reserved_cohort_start_date ?? null;
    this.reservedCohortEndDate = dto.reservedCohortEndDate ?? dto.reserved_cohort_end_date ?? null;
    this.reservationExpiresAt = dto.reservationExpiresAt ?? dto.reservation_expires_at ?? null;
    this.tuitionFeeRwf = dto.tuitionFeeRwf ?? dto.tuition_fee_rwf ?? 15000;
    this.hasActiveTuition = Boolean(dto.hasActiveTuition ?? dto.has_active_tuition ?? false);
  }


  public isGuest(): boolean {
    return this.role === 'GUEST';
  }

  public isStudent(): boolean {
    return this.role === 'STUDENT';
  }

  /**
   * True when a STUDENT account has not yet satisfied tuition payment
   * (must see the StudentTuitionGate payment page before accessing learning views).
   */
  public isUnpaidStudent(): boolean {
    if (this.role !== 'STUDENT') return false;
    if (!this.hasActiveTuition) return true;
    return ['SEAT_RESERVED', 'RESERVATION_EXPIRED', 'UNENROLLED'].includes(this.enrollmentStatus);
  }

  public isUpcomingCohortStudent(): boolean {
    return (
      this.role === 'STUDENT' &&
      this.hasActiveTuition &&
      this.enrollmentStatus === 'ENROLLED' &&
      this.cohortPhase === 'UPCOMING'
    );
  }

  public isEndedCohortStudent(): boolean {
    return (
      this.role === 'STUDENT' &&
      this.hasActiveTuition &&
      (this.enrollmentStatus === 'ENDED' || this.cohortPhase === 'ENDED')
    );
  }

  public isTutor(): boolean {
    return this.role === 'TUTOR';
  }

  public isAgent(): boolean {
    return this.role === 'AGENT';
  }

  public isTrainingAdmin(): boolean {
    return this.role === 'TRAINING_ADMIN';
  }

  public isBoardReviewer(): boolean {
    return this.role === 'BOARD_REVIEWER';
  }

  public isEnterpriseAdmin(): boolean {
    return this.role === 'ENTERPRISE_ADMIN';
  }

  public isAdmin(): boolean {
    return this.role === 'SYSTEM_ADMIN';
  }

  public isSystemAdmin(): boolean {
    return this.role === 'SYSTEM_ADMIN';
  }

  public isAnyAdmin(): boolean {
    return this.role === 'SYSTEM_ADMIN' || this.role === 'TRAINING_ADMIN';
  }

  public isStaff(): boolean {
    return ['TUTOR', 'AGENT', 'FINANCE_OFFICER', 'BOARD_REVIEWER', 'TRAINING_ADMIN', 'ENTERPRISE_ADMIN', 'SYSTEM_ADMIN'].includes(this.role);
  }

  public hasAcceptedLegalConsent(): boolean {
    return this.termsAccepted && this.privacyAccepted;
  }

  public canAccessStudentContent(): boolean {
    return this.isStudent() || this.isStaff();
  }

  public getInitials(): string {
    const parts = this.fullName.split(' ').filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return (this.fullName[0] || 'U').toUpperCase();
  }

  public getRoleDisplay(): string {
    switch (this.role) {
      case 'GUEST': return 'Guest Learner';
      case 'STUDENT': return 'Student';
      case 'TUTOR': return 'Theory Instructor';
      case 'AGENT': return 'Sifo Agent';
      case 'TRAINING_ADMIN': return 'Training Administrator';
      case 'BOARD_REVIEWER': return 'Board Reviewer';
      case 'ENTERPRISE_ADMIN': return 'Driving School Director';
      case 'SYSTEM_ADMIN': return 'System Administrator';
      default: return this.role;
    }
  }
}
