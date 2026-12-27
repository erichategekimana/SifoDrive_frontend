export type AnalyticsTimeframe =
  | '7d'
  | '30d'
  | '90d'
  | '1y'
  | 'all'
  | 'q1'
  | 'q2'
  | 'q3'
  | 'q4'
  | 'custom';

export type AnalyticsTab =
  | 'finance'
  | 'students'
  | 'lms'
  | 'public'
  | 'users'
  | 'apps'
  | 'operations';

export interface AnalyticsMeta {
  timeframe: string;
  label: string;
  start: string | null;
  end: string;
  previous_start: string | null;
  previous_end: string | null;
  bucket: 'day' | 'week' | 'month';
  year: number;
  sections_loaded: string[];
  sections_allowed: string[];
  section_errors: Record<string, string>;
  generated_at: string;
  query_time_ms: number;
}

export interface AnalyticsExecutive {
  gross_revenue_rwf: number;
  revenue_change_pct: number | null;
  total_users: number;
  new_users: number;
  new_users_change_pct: number | null;
  total_students: number;
  exam_pass_rate: number;
  certificates_issued: number;
  sms_delivery_rate: number;
  alerts_total: number;
  health_status: 'HEALTHY' | 'DEGRADED' | 'UNKNOWN';
}

export interface AnalyticsFinance {
  gross_revenue_rwf: number;
  previous_revenue_rwf: number;
  revenue_change_pct: number | null;
  avg_ticket_rwf: number;
  transactions: {
    total: number;
    success: number;
    pending: number;
    failed: number;
    success_rate: number;
    pending_amount_rwf: number;
    failed_amount_rwf: number;
  };
  revenue_trend: Array<{
    period: string;
    iso: string | null;
    revenue: number;
    momo: number;
    count: number;
  }>;
  fee_streams: Array<{
    key: string;
    amount: number;
    count: number;
    percentage: number;
  }>;
  providers: Array<{
    provider: string;
    amount: number;
    total_count: number;
    success_count: number;
  }>;
  failure_reasons: Array<{
    reason: string;
    count: number;
  }>;
  tuition: {
    total: number;
    paid: number;
    conditional: number;
    unpaid: number;
    exempt: number;
    by_method: {
      MOMO: number;
      BANK_TRANSFER: number;
      SPONSORED: number;
    };
  };
  bookings: {
    total_count: number;
    completed_count: number;
    total_value_rwf: number;
    completed_value_rwf: number;
    pending_value_rwf: number;
  };
  commissions: {
    period_records: number;
    period_accrued_rwf: number;
    period_paid_rwf: number;
    period_unpaid_rwf: number;
    period_client_volume_rwf: number;
    lifetime_accrued_rwf: number;
    lifetime_paid_rwf: number;
    lifetime_unpaid_rwf: number;
    by_service: Array<{
      service_type: string;
      count: number;
      commission_rwf: number;
      client_volume_rwf: number;
    }>;
  };
}

export interface AnalyticsStudents {
  total_students: number;
  new_students: number;
  tuition: {
    paid: number;
    conditional: number;
    unpaid: number;
    sponsored: number;
  };
  exams: {
    total_attempts: number;
    submitted: number;
    passed: number;
    failed: number;
    pass_rate: number;
    avg_score: number;
    avg_integrity: number;
    total_violations: number;
    certificates_issued: number;
    pipeline: {
      board_review: number;
      training_review: number;
      system_review: number;
      approved: number;
      published: number;
      rejected: number;
    };
  };
  lms: {
    submissions_total: number;
    submissions_graded: number;
    avg_submission_score: number;
  };
  attendance: {
    total_records: number;
    present: number;
    late: number;
    absent: number;
    attendance_rate: number;
    avg_minutes: number;
  };
  cohorts: Array<{
    id: string;
    name: string;
    code: string;
    status: string;
    is_active: boolean;
    exam_count: number;
    pass_rate: number;
  }>;
}

export interface AnalyticsUsers {
  total_users: number;
  new_users: number;
  previous_new_users: number;
  new_users_change_pct: number | null;
  by_role: Array<{ role: string; count: number }>;
  by_status: Array<{ status: string; count: number }>;
  two_factor: {
    enabled: number;
    rate: number;
  };
  signup_trend: Array<{
    period: string;
    iso: string | null;
    count: number;
  }>;
  institutions: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
  };
  agents: {
    total: number;
    approved: number;
    pending: number;
  };
}

export interface AnalyticsApps {
  public_exams: {
    total_attempts: number;
    submitted: number;
    passed: number;
    pass_rate: number;
    avg_score: number;
  };
  bookings: {
    total: number;
    pending: number;
    processing: number;
    slots_unavailable: number;
    completed: number;
    cancelled: number;
    completion_rate: number;
    by_district: Array<{ district: string; count: number }>;
    by_category: Array<{ category: string; count: number }>;
  };
  sms_api_clients: {
    total: number;
    active: number;
    total_sent: number;
    apps: Array<{
      id: string;
      name: string;
      app_slug: string;
      is_active: boolean;
      total_sent_count: number;
      daily_limit: number;
      last_used_at: string | null;
    }>;
  };
  lms_content: {
    courses_total: number;
    active_cohorts: number;
    live_classes_total: number;
    live_classes_completed: number;
    live_classes_scheduled: number;
    live_classes_cancelled: number;
    announcements_count: number;
    discussions_count: number;
  };
}

export interface AnalyticsOperations {
  health: {
    status: 'HEALTHY' | 'DEGRADED';
    database_ok: boolean;
    database_latency_ms: number;
    database_error: string;
    checked_at: string;
  };
  sms: {
    total: number;
    delivered: number;
    failed: number;
    pending: number;
    delivery_rate: number;
    by_app: Array<{
      source_app: string;
      total: number;
      delivered: number;
      failed: number;
    }>;
    failure_reasons: Array<{
      reason: string;
      count: number;
    }>;
  };
  audit: {
    total: number;
    info: number;
    warning: number;
    error: number;
    critical: number;
    alerts_total: number;
    top_actions: Array<{ action: string; count: number }>;
    recent_alerts: Array<{
      id: string;
      action: string;
      severity: string;
      endpoint: string;
      http_method: string;
      timestamp: string | null;
    }>;
  };
}

export interface AnalyticsLms {
  summary: {
    courses_total: number;
    modules_total: number;
    lessons_total: number;
    activities_total: number;
    groups_total: number;
    announcements_count: number;
    discussions_count: number;
    replies_count: number;
    cohorts_total: number;
    cohorts_active: number;
  };
  submissions: {
    total: number;
    graded: number;
    pending: number;
    avg_score: number;
  };
  live_classes: {
    total: number;
    scheduled: number;
    live: number;
    completed: number;
    cancelled: number;
  };
  attendance: {
    total_records: number;
    present: number;
    late: number;
    absent: number;
    attendance_rate: number;
    avg_minutes: number;
  };
  exams: {
    total_attempts: number;
    submitted: number;
    passed: number;
    failed: number;
    pass_rate: number;
    avg_score: number;
    certificates_issued: number;
    pipeline: {
      board_review: number;
      training_review: number;
      system_review: number;
      approved: number;
      published: number;
      rejected: number;
    };
  };
  cohorts: Array<{
    id: string;
    name: string;
    code: string;
    status: string;
    is_active: boolean;
    exam_count: number;
    submitted_count: number;
    passed_count: number;
    pass_rate: number;
    live_class_count: number;
    activity_count: number;
  }>;
  courses: Array<{
    id: string;
    title: string;
    modules: number;
    lessons: number;
    quizzes: number;
    activities: number;
    announcements: number;
    discussions: number;
  }>;
}

export interface AnalyticsPublic {
  visits: {
    total_page_views: number;
    unique_sessions: number;
    trend: Array<{
      period: string;
      iso: string | null;
      views: number;
      sessions: number;
    }>;
    by_device: Array<{ device: string; count: number }>;
    by_language: Array<{ language: string; count: number }>;
  };
  top_pages: Array<{ page_path: string; views: number; sessions: number }>;
  top_interactions: Array<{ label: string; event_type: string; count: number }>;
  exam_purchases: {
    count: number;
    revenue_rwf: number;
    credits_sold: number;
  };
  public_exams: {
    total_attempts: number;
    submitted: number;
    passed: number;
    failed: number;
    pass_rate: number;
    avg_score: number;
  };
  inquiries_count: number;
}

export interface PlatformAnalyticsData {
  executive: AnalyticsExecutive;
  finance?: AnalyticsFinance | null;
  students?: AnalyticsStudents | null;
  lms?: AnalyticsLms | null;
  public?: AnalyticsPublic | null;
  users?: AnalyticsUsers | null;
  apps?: AnalyticsApps | null;
  operations?: AnalyticsOperations | null;
  meta: AnalyticsMeta;
}
