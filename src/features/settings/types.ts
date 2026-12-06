export type SettingsTab = 'platform' | 'finance' | 'rules' | 'notifications' | 'academy';

export type PlatformSubSection = 'public' | 'student' | 'tutors' | 'admins' | 'general';

export interface PlatformFeatureFlag {
  id: string;
  name: string;
  nameKinyarwanda?: string;
  category: 'core' | 'examinations' | 'payments' | 'lms' | 'security' | 'experimental';
  scope?: PlatformSubSection;
  description: string;
  descriptionKinyarwanda?: string;
  isEnabled: boolean;
  status: 'STABLE' | 'BETA' | 'ALPHA' | 'EXPERIMENTAL';
  targetAudience: 'ALL' | 'BETA_TESTERS' | 'STAFF_ONLY' | 'DISABLED';
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  version: string;
  lastToggledAt?: string;
  toggledBy?: string;
}

export interface PublicBackgroundConfig {
  enabled: boolean;
  imageDataUrl: string;
  imageFileName?: string;
  imageDimensions?: { width: number; height: number };
  lightImageOpacity: number;
  lightGradientOpacity: number;
  darkImageOpacity: number;
  darkGradientOpacity: number;
}

export interface PublicAboutUsConfig {
  aboutUsTitle: string;
  aboutUsTitleRw: string;
  aboutUsSubtitle: string;
  aboutUsSubtitleRw: string;
  whoWeAreTitle: string;
  whoWeAreTitleRw: string;
  whoWeAreDesc: string;
  whoWeAreDescRw: string;
}

export interface ContactInfoCardItem {
  id: string;
  icon: 'map_pin' | 'phone' | 'mail' | 'clock' | 'globe' | 'message';
  color: string;
  title: string;
  titleRw: string;
  line1: string;
  line1Rw?: string;
  line2: string;
  line2Rw?: string;
  enabled: boolean;
}

export type SocialPlatformType =
  | 'whatsapp'
  | 'facebook'
  | 'instagram'
  | 'x'
  | 'youtube'
  | 'linkedin'
  | 'tiktok'
  | 'telegram'
  | 'website';

export interface SocialPlatformItem {
  id: string;
  platform: SocialPlatformType;
  label: string;
  handle: string;
  url: string;
  enabled: boolean;
}

export interface ContactTeamMember {
  id: string;
  name: string;
  role: string;
  roleRw: string;
  bio: string;
  bioRw: string;
  photoUrl: string;
  email?: string;
  phone?: string;
}

export interface PublicContactConfig {
  address: string;
  addressRw: string;
  phone: string;
  email: string;
  brandDescription?: string;
  brandDescriptionRw?: string;
  heroTitle?: string;
  heroTitleRw?: string;
  heroHighlight?: string;
  heroHighlightRw?: string;
  heroSubtitle?: string;
  heroSubtitleRw?: string;
  whatsappNumber?: string;
  whatsappBtnText?: string;
  whatsappBtnTextRw?: string;
  contactCards?: ContactInfoCardItem[];
  socialLinksEnabled?: boolean;
  socialLinksTitle?: string;
  socialLinksTitleRw?: string;
  socialLinksSubtitle?: string;
  socialLinksSubtitleRw?: string;
  socialLinks?: SocialPlatformItem[];
  teamEnabled?: boolean;
  teamTitle?: string;
  teamTitleRw?: string;
  teamSubtitle?: string;
  teamSubtitleRw?: string;
  teamMembers?: ContactTeamMember[];
  directMessageEnabled?: boolean;
  directMessageTitle?: string;
  directMessageTitleRw?: string;
  directMessageSubtitle?: string;
  directMessageSubtitleRw?: string;
  directMessageBtnText?: string;
  directMessageBtnTextRw?: string;
  directMessageSuccessTitle?: string;
  directMessageSuccessTitleRw?: string;
}

export interface PublicLegalConfig {
  privacyPolicy: string;
  privacyPolicyRw: string;
  termsAndConditions: string;
  termsAndConditionsRw: string;
  cookies: string;
  cookiesRw: string;
  privacyPolicyContent: string;
  privacyPolicyContentRw: string;
  termsAndConditionsContent: string;
  termsAndConditionsContentRw: string;
}

export interface PublicNavTabConfig {
  id: string; // 'home' | 'service_concierge' | 'school_program' | 'newsroom' | 'partner' | 'contact'
  label: string;
  labelKinyarwanda: string;
  path: string;
  isEnabled: boolean;
  order: number;
  description?: string;
}

export interface PublicStatsConfig {
  passRate: string;
  activeLearners: string;
  totalExams: string;
  serviceConcierge: string;
}

export interface AgentServiceStep {
  id: string;
  stepNumber: number;
  title: string;
  titleRw: string;
  description: string;
  descriptionRw: string;
}

export type BookingFormFieldKey =
  | 'fullName'
  | 'phoneNumber'
  | 'nationalId'
  | 'dateOfBirth'
  | 'licenseCategory'
  | 'provisionalLicenseNumber'
  | 'preferredDistrict'
  | 'testingCenter'
  | 'workingSite'
  | 'teacher'
  | 'preferredDate'
  | 'notes';

export interface AgentServiceOption {
  id: string;
  key: string;
  label: string;
  labelRw: string;
  enabled: boolean;
  fields?: BookingFormFieldKey[];
}

export interface BookingFormFieldVisibility {
  fullName?: boolean;
  phoneNumber?: boolean;
  nationalId?: boolean;
  dateOfBirth?: boolean;
  serviceType?: boolean;
  licenseCategory?: boolean;
  provisionalLicenseNumber?: boolean;
  preferredDistrict?: boolean;
  testingCenter?: boolean;
  workingSite?: boolean;
  teacher?: boolean;
  preferredDate?: boolean;
  notes?: boolean;
}

export interface AgentServicesBookingFormConfig {
  isEnabled?: boolean;
  formTitle?: string;
  formTitleRw?: string;
  formSubtitle?: string;
  formSubtitleRw?: string;
  fieldVisibility?: BookingFormFieldVisibility;
  serviceFieldsMap?: Record<string, BookingFormFieldKey[]>;
  serviceOptions?: AgentServiceOption[];
  districtOptions?: AgentServiceOption[];
  testingCenterOptions?: AgentServiceOption[];
  workingSiteOptions?: AgentServiceOption[];
  teacherOptions?: AgentServiceOption[];
  allowProvisionalExam?: boolean;
  allowPracticalExam?: boolean;
  allowSlotReservation?: boolean;
  allowLicenseRenewal?: boolean;
  requirePreferredDate?: boolean;
  requireTestingCenter?: boolean;
  showNotesField?: boolean;
  defaultLocation?: string;
  submitButtonText?: string;
  submitButtonTextRw?: string;
}

export interface PublicAgentServicesConfig {
  enableBooking: boolean;
  autoAssignAgent: boolean;
  iremboSyncEnabled: boolean;
  hotlinePhone: string;
  hotlineWhatsapp: string;
  noticeEn: string;
  noticeRw: string;
  howItWorksTitle?: string;
  howItWorksTitleRw?: string;
  steps?: AgentServiceStep[];
  bookingForm?: AgentServicesBookingFormConfig;
}

export interface SchoolProgramHeroSlide {
  id: string;
  mediaType: 'video' | 'image';
  mediaUrl: string;
  posterUrl?: string;
  badge?: string;
  badgeRw?: string;
  badgeLogoUrl?: string;
  title: string;
  titleRw: string;
  description: string;
  descriptionRw: string;
  primaryBtnText?: string;
  primaryBtnTextRw?: string;
  primaryBtnLink?: string;
  secondaryBtnText?: string;
  secondaryBtnTextRw?: string;
  secondaryBtnLink?: string;
}

export interface SchoolProgramPillar {
  id: string;
  badge: string;
  badgeRw: string;
  title: string;
  titleRw: string;
  desc: string;
  descRw: string;
  highlights: string[];
  highlightsRw: string[];
}

export interface SchoolProgramJourneySection {
  enabled?: boolean;
  bgImageUrl?: string;
  portraitImageUrl?: string;
  gradientColor1?: string;
  gradientColor2?: string;
  gradientColor3?: string;
  headline: string;
  headlineRw: string;
  description: string;
  descriptionRw: string;
  subLead: string;
  subLeadRw: string;
  intakeMonth: string;
  intakeMonthRw: string;
  intakeYear: string;
  intakeStatus: string;
  intakeStatusRw: string;
  intakeDeadline: string;
  intakeDeadlineRw: string;
  importantNotice: string;
  importantNoticeRw: string;
  actionText: string;
  actionTextRw: string;
  actionLink: string;
}

export interface SchoolProgramPartnerOrSponsorItem {
  id: string;
  name: string;
  nameRw?: string;
  badge?: string;
  badgeRw?: string;
  logoUrl?: string;
  websiteUrl?: string;
  bgColor?: string;
}

export interface SchoolProgramSponsorsPartnersSection {
  enabled?: boolean;
  title?: string;
  titleRw?: string;
  subtitle?: string;
  subtitleRw?: string;
  items?: SchoolProgramPartnerOrSponsorItem[];
  // Backwards compatibility fields
  sponsors?: SchoolProgramPartnerOrSponsorItem[];
  partners?: SchoolProgramPartnerOrSponsorItem[];
  sponsorsTitle?: string;
  sponsorsTitleRw?: string;
  sponsorsSubtitle?: string;
  sponsorsSubtitleRw?: string;
  partnersTitle?: string;
  partnersTitleRw?: string;
  partnersSubtitle?: string;
  partnersSubtitleRw?: string;
}

export interface SchoolProgramBottomStripConfig {
  enabled?: boolean;
  academiesCountText: string;
  academiesCountTextRw: string;
  candidatesCountText: string;
  candidatesCountTextRw: string;
  actionText?: string;
  actionTextRw?: string;
  actionLink?: string;
}

export interface PublicSchoolProgramConfig {
  useCustomBackground: boolean;
  backgroundType: 'video' | 'slideshow' | 'image';
  videoUrl: string;
  videoPosterUrl?: string;
  imageBgUrl?: string;
  overlayOpacity: number;
  overlayGradient: boolean;
  slideshowInterval: number;
  slides: SchoolProgramHeroSlide[];
  bottomStrip?: SchoolProgramBottomStripConfig;
  pillars?: SchoolProgramPillar[];
  journeySection?: SchoolProgramJourneySection;
  sponsorsPartners?: SchoolProgramSponsorsPartnersSection;
}

export type NewsArticleCategory = string;

export interface NewsCategoryItem {
  id: string;
  label: { en: string; rw: string };
}

export interface NewsArticleMediaItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  caption?: string;
}

export type NewsArticleBlock =
  | { id: string; type: 'text'; content: { en: string; rw: string } }
  | { id: string; type: 'image'; url: string; caption?: { en: string; rw: string } }
  | { id: string; type: 'video'; url: string; caption?: { en: string; rw: string } };

export interface NewsArticleComment {
  id: string;
  articleId: string;
  authorName: string;
  authorEmail: string;
  content: string;
  createdAt: string;
  status: 'pending' | 'approved' | 'hidden';
}

export interface NewsArticle {
  id: string;
  category: NewsArticleCategory;
  badge: { en: string; rw: string };
  title: { en: string; rw: string };
  summary: { en: string; rw: string };
  content?: { en: string; rw: string };
  date: string;
  readTime: string;
  isFeatured?: boolean;
  isPublished?: boolean;
  author?: string;
  coverImageUrl?: string;
  media?: NewsArticleMediaItem[];
  blocks?: NewsArticleBlock[];
}

export interface PublicNewsroomConfig {
  heroBadge?: { en: string; rw: string };
  heroTitle?: { en: string; rw: string };
  heroSubtitle?: { en: string; rw: string };
  newsletterEnabled?: boolean;
  newsletterTitle?: { en: string; rw: string };
  newsletterSubtitle?: { en: string; rw: string };
  newsletterPlaceholder?: { en: string; rw: string };
  newsletterButtonText?: { en: string; rw: string };
  newsletterSuccessText?: { en: string; rw: string };
  categories?: NewsCategoryItem[];
  articles: NewsArticle[];
  comments?: NewsArticleComment[];
}

export type AgentApplicationFieldKey =
  | 'fullName'
  | 'phone'
  | 'email'
  | 'nationalId'
  | 'businessName'
  | 'district'
  | 'sector'
  | 'notes';

export type InstitutionRegistrationFieldKey =
  | 'institutionName'
  | 'contactPerson'
  | 'phone'
  | 'email'
  | 'institutionType'
  | 'studentVolume'
  | 'notes';

export interface PartnerAgentSubmission {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  nationalId: string;
  businessName: string;
  district: string;
  sector: string;
  notes?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}

export interface PartnerInstitutionSubmission {
  id: string;
  institutionName: string;
  contactPerson: string;
  phone: string;
  email: string;
  institutionType: string;
  studentVolume: string;
  notes?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}

export interface PartnerTypeItem {
  id: string;
  icon: 'building' | 'users' | 'car' | 'credit_card' | 'handshake' | 'award';
  color: string;
  badge: string;
  badgeRw: string;
  title: string;
  titleRw: string;
  desc: string;
  descRw: string;
  benefits: string[];
  benefitsRw: string[];
}

export interface PublicPartnerWithUsConfig {
  heroBadge?: string;
  heroBadgeRw?: string;
  heroTitle?: string;
  heroTitleRw?: string;
  heroHighlight?: string;
  heroHighlightRw?: string;
  heroSubtitle?: string;
  heroSubtitleRw?: string;
  heroBtnText?: string;
  heroBtnTextRw?: string;
  typesTitle?: string;
  typesTitleRw?: string;
  typesSubtitle?: string;
  typesSubtitleRw?: string;
  partnershipTypes?: PartnerTypeItem[];
  agentFormEnabled?: boolean;
  agentFormFields?: AgentApplicationFieldKey[];
  institutionFormEnabled?: boolean;
  institutionFormFields?: InstitutionRegistrationFieldKey[];
  agentSubmissions?: PartnerAgentSubmission[];
  institutionSubmissions?: PartnerInstitutionSubmission[];
}

export interface PlatformEnvironmentConfig {
  maintenanceMode: boolean;
  maintenanceMessage: string;
  maintenanceMessageKinyarwanda: string;
  readOnlyMode: boolean;
  sandboxSimulation: boolean;
  debugTelemetry: boolean;
  strictDeviceLockdown: boolean;
  aiProctoringStrictness: 'LENIENT' | 'MODERATE' | 'STRICT';
  rateLimitingTier: 'STANDARD' | 'AGGRESSIVE' | 'RELAXED';
  betaTestingCohortPercentage: number;

  // Public Sub-section Settings
  allowPublicGuestCheckout?: boolean;
  publicCatalogVisible?: boolean;
  publicSelfRegistration?: boolean;
  publicSignsFreeAccess?: boolean;
  guestTrialExamCount?: number;
  captchaOnGuestCheckout?: boolean;
  publicBackground?: PublicBackgroundConfig;
  publicNavTabs?: PublicNavTabConfig[];
  publicExamDisplayMode?: 'LIST' | 'ONE_BY_ONE';
  publicAboutUs?: PublicAboutUsConfig;
  publicContact?: PublicContactConfig;
  publicLegal?: PublicLegalConfig;
  publicStats?: PublicStatsConfig;
  publicAgentServices?: PublicAgentServicesConfig;
  publicSchoolProgram?: PublicSchoolProgramConfig;
  publicNewsroom?: PublicNewsroomConfig;
  publicPartnerWithUs?: PublicPartnerWithUsConfig;

  // Student Sub-section Settings
  studentAudioNarration?: boolean;
  studentInstantFeedback?: boolean;
  studentOfflinePwaMode?: boolean;
  studentRetakeCooldownMinutes?: number;
  studentPassingScorePercent?: number;

  // Tutor Sub-section Settings
  tutorLiveClassWebRtc?: boolean;
  tutorQrAttendanceScan?: boolean;
  tutorGpsRouteTracking?: boolean;
  tutorDirectMessaging?: boolean;
  tutorAutoDispatch?: boolean;

  // Admin Sub-section Settings
  adminTwoFactorRequired?: boolean;
  adminAuditLogRetentionDays?: number;
  adminConcurrentSessionLimit?: number;

  // General Sub-section Settings
  defaultLanguage?: 'rw' | 'en';
  smsGatewayEnabled?: boolean;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  category: string;
  price: number;
  interval: string;
  badge?: string;
  features: string[];
  isActive: boolean;
}

export interface PricingSettings {
  fullTuitionCourse: number;
  theoryOnlyCourse: number;
  practicalLessonPerHour: number;
  examCarRental: number;
  policeMockExamSitting: number;
  certificateVerificationFee: number;
  expressCertProcessing: number;
  corporatePerDriver: number;
  fleetDefensiveWorkshop: number;
  commercialHeavyVehicleCourse: number;
  weekendHolidaySurcharge: number;
  lateCancellationPenalty: number;
}

export interface GuestTrialConfig {
  freeTrialExamsOnSignup: number;
  singleExamPrice: number;
  tier1Threshold: number;
  tier1DiscountPercent: number;
  tier2Threshold: number;
  tier2DiscountPercent: number;
  allowGuestPayAsYouGo: boolean;
  creditsNeverExpire: boolean;
}

export interface OperationalRules {
  maxLessonsPerWeek: number;
  minAdvanceBookingHours: number;
  cancellationCutoffHours: number;
  maxConcurrentBookings: number;
  lessonDurationMinutes: number;
  openingTime: string;
  closingTime: string;
  maxInstructorHoursPerDay: number;
  allowTransmissionChoice: boolean;
  openOnSaturdays: boolean;
  openOnSundays: boolean;
}

export interface NotificationSettings {
  smsLessonReminderHoursBefore: number;
  sendPaymentReceiptSms: boolean;
  sendExamScheduleSms: boolean;
  sendCertificateReadySms: boolean;
  dailyInstructorScheduleSms: boolean;
  alertAdminLowAttendance: boolean;
  lowAttendanceThreshold: number;
}

export interface AcademyProfile {
  name: string;
  licenseNumber: string;
  supportPhone: string;
  whatsappPhone: string;
  email: string;
  mainBranch: string;
  secondBranch: string;
  workingDaysLabel: string;
}
