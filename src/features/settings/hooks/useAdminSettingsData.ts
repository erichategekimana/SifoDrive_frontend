import { useState, useEffect, useRef } from 'react';
import { useToast } from '../../../context/ToastContext';
import {
  getPlatformConfigSnapshot,
  persistPlatformConfigToLocal,
  ensurePlatformConfigLoaded,
} from '../../../utils/platformConfigStore';
import type {
  SettingsTab,
  SubscriptionPlan,
  PricingSettings,
  GuestTrialConfig,
  OperationalRules,
  NotificationSettings,
  AcademyProfile,
  PlatformFeatureFlag,
  PlatformEnvironmentConfig,
  PublicBackgroundConfig,
  PublicNavTabConfig,
  PublicAboutUsConfig,
  PublicContactConfig,
  ContactInfoCardItem,
  SocialPlatformItem,
  ContactTeamMember,
  PublicLegalConfig,
  PublicStatsConfig,
  PublicAgentServicesConfig,
  PublicSchoolProgramConfig,
  SchoolProgramHeroSlide,
  SchoolProgramBottomStripConfig,
  SchoolProgramPillar,
  SchoolProgramJourneySection,
  SchoolProgramSponsorsPartnersSection,
  NewsArticle,
  NewsCategoryItem,
  PublicNewsroomConfig,
  AgentServiceStep,
  AgentServicesBookingFormConfig,
  AgentServiceOption,
  BookingFormFieldVisibility,
  BookingFormFieldKey,
  PublicPartnerWithUsConfig,
  PartnerTypeItem,
  AgentApplicationFieldKey,
  InstitutionRegistrationFieldKey,
} from '../types';

export const DEFAULT_PUBLIC_BG_URL = '/default-public-bg.jpg';

export const DEFAULT_PUBLIC_BACKGROUND: PublicBackgroundConfig = {
  enabled: false,
  imageDataUrl: DEFAULT_PUBLIC_BG_URL,
  imageFileName: 'Highway Landscape (Default)',
  lightImageOpacity: 0.20,
  lightGradientOpacity: 0.85,
  darkImageOpacity: 0.15,
  darkGradientOpacity: 0.70,
};

export const DEFAULT_PUBLIC_ABOUT_US: PublicAboutUsConfig = {
  aboutUsTitle: 'About Us',
  aboutUsTitleRw: 'Ibyerekeye Sifo Drive',
  aboutUsSubtitle: 'Dedicated to modernizing driver education in Rwanda through accessible technology, rigorous traffic law training, and a deep commitment to national road safety.',
  aboutUsSubtitleRw: 'Twiyemeje kuvugurura uburezi bwo gutwara ibinyabiziga mu Rwanda binyuze mu ikoranabuhanga ryoroheye bose, inyigisho zizewe z\'amategeko y\'umuhanda, no kubungabunga umutekano wo mu muhanda.',
  whoWeAreTitle: 'Who We Are',
  whoWeAreTitleRw: 'Abo Turi Bo',
  whoWeAreDesc: 'Rwanda\'s premier digital driving academy ecosystem connecting learners, certified instructors, and driving schools. We bring official road safety curriculum, standardized traffic law preparation, and licensing support directly to your fingertips.',
  whoWeAreDescRw: 'Urubuga rw\'ikoranabuhanga mu Rwanda rwunganira abanyeshuri, abarimu babifitiye ububasha, n\'amashuri yo gutwara ibinyabiziga. Duhuza inyigisho zemewe z\'amategeko y\'umuhanda no kwitegura neza ibizamini bya Polisi.',
};

export const DEFAULT_CONTACT_CARDS: ContactInfoCardItem[] = [
  {
    id: 'card-location',
    icon: 'map_pin',
    color: '#0284c7',
    title: 'Kigali Main Campus',
    titleRw: 'Ibiro Bikuru (Headquarters)',
    line1: 'KN 3 Rd, Remera (Near Amahoro Stadium)',
    line1Rw: 'KN 3 Rd, Remera (Hafi ya Sitade Amahoro)',
    line2: 'Gasabo District, Kigali, Rwanda',
    line2Rw: 'Akarere ka Gasabo, Kigali, u Rwanda',
    enabled: true,
  },
  {
    id: 'card-phones',
    icon: 'phone',
    color: '#059669',
    title: 'Direct Phone Lines',
    titleRw: "Telefone z'Ubufasha",
    line1: '+250 788 123 456 (General & Admissions)',
    line1Rw: '+250 788 123 456 (Amakuru & Kwiyandikisha)',
    line2: '+250 788 654 321 (Test Day Hotline)',
    line2Rw: '+250 788 654 321 (Umurongo w\'Ikizamini)',
    enabled: true,
  },
  {
    id: 'card-emails',
    icon: 'mail',
    color: '#d97706',
    title: 'Official Email',
    titleRw: 'Imeri Zizewe',
    line1: 'support@sifodrive.rw',
    line1Rw: 'support@sifodrive.rw',
    line2: 'partnerships@sifodrive.rw',
    line2Rw: 'partnerships@sifodrive.rw',
    enabled: true,
  },
  {
    id: 'card-hours',
    icon: 'clock',
    color: '#7c3aed',
    title: 'Operating Hours',
    titleRw: "Amasaha y'Akazi",
    line1: 'Monday - Saturday: 07:00 AM - 08:00 PM',
    line1Rw: 'Kuwa Mbere - Kuwa Gatandatu: 07:00 - 20:00',
    line2: 'Sunday: 09:00 AM - 05:00 PM',
    line2Rw: 'Ku Cyumweru: 09:00 - 17:00',
    enabled: true,
  },
];

export const DEFAULT_SOCIAL_LINKS: SocialPlatformItem[] = [
  { id: 'soc-wa', platform: 'whatsapp', label: 'WhatsApp', handle: '+250 788 123 456', url: 'https://wa.me/250788123456', enabled: true },
  { id: 'soc-fb', platform: 'facebook', label: 'Facebook', handle: '@sifodrive', url: 'https://facebook.com/sifodrive', enabled: true },
  { id: 'soc-ig', platform: 'instagram', label: 'Instagram', handle: '@sifodrive.rw', url: 'https://instagram.com/sifodrive.rw', enabled: true },
  { id: 'soc-x', platform: 'x', label: 'X (Twitter)', handle: '@sifodrive_rw', url: 'https://x.com/sifodrive_rw', enabled: true },
  { id: 'soc-yt', platform: 'youtube', label: 'YouTube', handle: 'Sifo Drive Rwanda', url: 'https://youtube.com/@sifodrive', enabled: true },
];

export const DEFAULT_TEAM_MEMBERS: ContactTeamMember[] = [
  {
    id: 'team-1',
    name: 'Jean Paul Habimana',
    role: 'Head of Training & Compliance',
    roleRw: 'Umuyobozi w\'Amasomo n\'Amategeko',
    bio: 'Leads curriculum quality, traffic law updates, and driving academy partnerships.',
    bioRw: 'Ayobora ireme ry\'amasomo, ivugurura ry\'amategeko y\'umuhanda, n\'ubufatanye n\'amashuri.',
    photoUrl: '',
    email: 'training@sifodrive.rw',
  },
  {
    id: 'team-2',
    name: 'Marie Claire Mukamana',
    role: 'Client Support & Concierge Lead',
    roleRw: 'Umuyobozi w\'Ubufasha n\'Abakiriya',
    bio: 'Coordinates candidate exam bookings, Irembo concierge requests, and student support.',
    bioRw: 'Ahagarariye kwandikisha abakandida kuri Irembo n\'ubufasha bw\'abanyeshuri.',
    photoUrl: '',
    email: 'support@sifodrive.rw',
  },
  {
    id: 'team-3',
    name: 'Eric Ndayisenga',
    role: 'Partnerships & Field Agents',
    roleRw: 'Umuyobozi w\'Abahuzabikorwa',
    bio: 'Supports field agents, institutional onboarding, and regional testing centers.',
    bioRw: 'Afasha abahuzabikorwa (Agents) n\'ibigo bishya byinjira muri sisitemu.',
    photoUrl: '',
    email: 'partnerships@sifodrive.rw',
  },
];

export const DEFAULT_PUBLIC_CONTACT: PublicContactConfig = {
  address: 'Kigali, Rwanda',
  addressRw: 'Kigali, u Rwanda',
  phone: '+250 788 123 456',
  email: 'support@sifodrive.rw',
  brandDescription: "Rwanda's leading digital driving academy. Preparing future drivers with high-standard theory, live tutoring, and seamless Irembo driving test booking concierge.",
  brandDescriptionRw: "Ishuri Rikuru ry'Ikoranabuhanga ryo Gutwara Ibinyabiziga mu Rwanda. Ritegura abanyeshuri kwiga amategeko y'umuhanda, amasomo y'imbonankubone, no kwiyandikisha ku kizamini kuri Irembo.",
  heroTitle: 'We Are Here For You:',
  heroTitleRw: 'Duhari Ku bwawe:',
  heroHighlight: 'Connect with our Team',
  heroHighlightRw: 'Twandikire Uyu Munsi',
  heroSubtitle: 'Whether you have inquiries regarding the provisional traffic theory tests, package activations, concierge bookings, or institutional partnerships — our dedicated support desk is available.',
  heroSubtitleRw: "Waba ufite ikibazo ku kizamini cy'agateganyo, ukeneye kumenya ibiciro by'amasomo, wifuza serivisi ya Concierge, cyangwa ushaka gusura ibiro byacu i Remera — twiteguye kugufasha.",
  whatsappNumber: '250788123456',
  whatsappBtnText: 'Chat on WhatsApp',
  whatsappBtnTextRw: 'Vugana Natwe kuri WhatsApp',
  contactCards: DEFAULT_CONTACT_CARDS,
  socialLinksEnabled: true,
  socialLinksTitle: 'Follow Us',
  socialLinksTitleRw: 'Dukurikire ku Mbuga Nkoranyambaga',
  socialLinksSubtitle: 'Stay connected for daily traffic law tips, exam schedules, and announcements.',
  socialLinksSubtitleRw: 'Kurikira amakuru ya buri munsi ku mategeko y\'umuhanda n\'amatariki y\'ibizamini.',
  socialLinks: DEFAULT_SOCIAL_LINKS,
  teamEnabled: true,
  teamTitle: 'Meet the Team',
  teamTitleRw: 'Menya Itsinda Ryacu',
  teamSubtitle: 'Dedicated specialists ready to guide your licensing and training journey.',
  teamSubtitleRw: 'Abahanga biteguye kugufasha mu rugendo rwo kwiga no kubona uruhushya.',
  teamMembers: DEFAULT_TEAM_MEMBERS,
  directMessageEnabled: true,
  directMessageTitle: 'Send Direct Message',
  directMessageTitleRw: 'Tumenyeshe Icyo Tugufasha',
  directMessageSubtitle: 'Leave us a note below and our client happiness team will respond via phone or email.',
  directMessageSubtitleRw: 'Uzuza ubutumwa bwawe hano munsi, itsinda rishinzwe abakiriya riragusubiza mu mwanya muto.',
  directMessageBtnText: 'Submit',
  directMessageBtnTextRw: 'Ohereza',
  directMessageSuccessTitle: 'Message Sent Successfully!',
  directMessageSuccessTitleRw: 'Ubutumwa bwawe bwakiriwe!',
};

export const DEFAULT_PUBLIC_STATS: PublicStatsConfig = {
  passRate: '98.4%',
  activeLearners: '15,000+',
  totalExams: '100+',
  serviceConcierge: '24/7',
};

export const DEFAULT_AGENT_SERVICE_STEPS: AgentServiceStep[] = [
  {
    id: 'step-1',
    stepNumber: 1,
    title: 'Available Services',
    titleRw: 'Serivisi Ubona',
    description: 'Irembo practical & provisional exam bookings and slot tracking.',
    descriptionRw: "Kwandikisha ibizamini by'agateganyo na ngiro kuri Irembo.",
  },
  {
    id: 'step-2',
    stepNumber: 2,
    title: 'How to Book',
    titleRw: 'Uko Bisabwa',
    description: 'Fill your details below; an agent completes everything remotely.',
    descriptionRw: 'Uzuza fomu iri hasi, umu-ajenti ahita agukorera byose.',
  },
  {
    id: 'step-3',
    stepNumber: 3,
    title: 'Why Book',
    titleRw: 'Impamvu yo Gukoresha',
    description: 'Zero travel, immediate slot reservation, and instant SMS confirmation.',
    descriptionRw: 'Nta rugendo, kubona amatariki vuba, no kwakira SMS.',
  },
];

export const ALL_BOOKING_FIELD_KEYS: BookingFormFieldKey[] = [
  'fullName',
  'phoneNumber',
  'nationalId',
  'dateOfBirth',
  'licenseCategory',
  'provisionalLicenseNumber',
  'preferredDistrict',
  'testingCenter',
  'workingSite',
  'teacher',
  'preferredDate',
  'notes',
];

export const DEFAULT_SERVICE_FIELDS: Record<string, BookingFormFieldKey[]> = {
  irembo_provisional: [
    'fullName',
    'phoneNumber',
    'nationalId',
    'dateOfBirth',
    'preferredDistrict',
    'preferredDate',
    'notes',
  ],
  irembo_practical: [
    'fullName',
    'phoneNumber',
    'nationalId',
    'licenseCategory',
    'provisionalLicenseNumber',
    'preferredDistrict',
    'testingCenter',
    'workingSite',
    'teacher',
    'preferredDate',
    'notes',
  ],
  slot_reservation: [
    'fullName',
    'phoneNumber',
    'nationalId',
    'licenseCategory',
    'preferredDistrict',
    'testingCenter',
    'preferredDate',
    'notes',
  ],
  license_renewal: [
    'fullName',
    'phoneNumber',
    'nationalId',
    'licenseCategory',
    'notes',
  ],
};

export const DEFAULT_AGENT_SERVICE_OPTIONS: AgentServiceOption[] = [
  {
    id: 'opt-provisional',
    key: 'irembo_provisional',
    label: 'Irembo Provisional Exam Booking',
    labelRw: 'Kwandikisha Ikizamini cy\'Agateganyo',
    enabled: true,
    fields: DEFAULT_SERVICE_FIELDS.irembo_provisional,
  },
  {
    id: 'opt-practical',
    key: 'irembo_practical',
    label: 'Irembo Practical Exam Booking',
    labelRw: 'Kwandikisha Ikizamini Ngiro',
    enabled: true,
    fields: DEFAULT_SERVICE_FIELDS.irembo_practical,
  },
  {
    id: 'opt-slot',
    key: 'slot_reservation',
    label: 'Fast-Track Exam Slot Booking',
    labelRw: 'Gushaka Itariki Yihuse (Slot Tracking)',
    enabled: true,
    fields: DEFAULT_SERVICE_FIELDS.slot_reservation,
  },
  {
    id: 'opt-renewal',
    key: 'license_renewal',
    label: 'Driving License Renewal / Duplicate',
    labelRw: 'Kongera Igihe cy\'Uruhushya / Karita Nshya',
    enabled: true,
    fields: DEFAULT_SERVICE_FIELDS.license_renewal,
  },
];

export const DEFAULT_DISTRICT_OPTIONS: AgentServiceOption[] = [
  { id: 'dist-1', key: 'GASABO', label: 'Gasabo', labelRw: 'Gasabo', enabled: true },
  { id: 'dist-2', key: 'KICUKIRO', label: 'Kicukiro', labelRw: 'Kicukiro', enabled: true },
  { id: 'dist-3', key: 'NYARUGENGE', label: 'Nyarugenge', labelRw: 'Nyarugenge', enabled: true },
  { id: 'dist-4', key: 'MUSANZE', label: 'Musanze', labelRw: 'Musanze', enabled: true },
  { id: 'dist-5', key: 'HUYE', label: 'Huye', labelRw: 'Huye', enabled: true },
  { id: 'dist-6', key: 'RUBAVU', label: 'Rubavu', labelRw: 'Rubavu', enabled: true },
  { id: 'dist-7', key: 'RWAMAGANA', label: 'Rwamagana', labelRw: 'Rwamagana', enabled: true },
];

export const DEFAULT_TESTING_CENTER_OPTIONS: AgentServiceOption[] = [
  { id: 'tc-1', key: 'REMERA', label: 'Remera - Amahoro Police Test Center', labelRw: 'Remera - Amahoro Police Test Center', enabled: true },
  { id: 'tc-2', key: 'BUSANZA', label: 'Busanza Automated Test Center', labelRw: 'Busanza Automated Test Center', enabled: true },
  { id: 'tc-3', key: 'NYAMIRAMBO', label: 'Nyamirambo Testing Center', labelRw: 'Nyamirambo Testing Center', enabled: true },
  { id: 'tc-4', key: 'MUSANZE_TC', label: 'Musanze Regional Police Center', labelRw: 'Musanze Regional Police Center', enabled: true },
  { id: 'tc-5', key: 'HUYE_TC', label: 'Huye Driving Exam Center', labelRw: 'Huye Driving Exam Center', enabled: true },
];

export const DEFAULT_WORKING_SITE_OPTIONS: AgentServiceOption[] = [
  { id: 'ws-1', key: 'BUSANZA AUTOMATED CENTER', label: 'BUSANZA AUTOMATED CENTER', labelRw: 'BUSANZA AUTOMATED CENTER', enabled: true },
  { id: 'ws-2', key: 'BUSANZA SITE (KIC)', label: 'BUSANZA SITE (KIC)', labelRw: 'BUSANZA SITE (KIC)', enabled: true },
  { id: 'ws-3', key: 'REMERA POLICE GROUNDS', label: 'Remera Police Grounds', labelRw: 'Remera Police Grounds', enabled: true },
  { id: 'ws-4', key: 'NYAMIRAMBO REGIONAL SITE', label: 'Nyamirambo Regional Site', labelRw: 'Nyamirambo Regional Site', enabled: true },
];

export const DEFAULT_TEACHER_OPTIONS: AgentServiceOption[] = [
  { id: 't-1', key: 'Jean Damascene Habimana', label: 'Jean Damascene Habimana', labelRw: 'Jean Damascene Habimana', enabled: true },
  { id: 't-2', key: 'Emmanuel Mugisha', label: 'Emmanuel Mugisha', labelRw: 'Emmanuel Mugisha', enabled: true },
  { id: 't-3', key: 'Clarisse Mukamana', label: 'Clarisse Mukamana', labelRw: 'Clarisse Mukamana', enabled: true },
  { id: 't-4', key: 'Patrick Nshimiyimana', label: 'Patrick Nshimiyimana', labelRw: 'Patrick Nshimiyimana', enabled: true },
];

export const DEFAULT_BOOKING_FIELD_VISIBILITY: BookingFormFieldVisibility = {
  fullName: true,
  phoneNumber: true,
  nationalId: true,
  dateOfBirth: true,
  serviceType: true,
  licenseCategory: true,
  provisionalLicenseNumber: true,
  preferredDistrict: true,
  testingCenter: true,
  workingSite: true,
  teacher: true,
  preferredDate: true,
  notes: true,
};

export const DEFAULT_AGENT_SERVICES_BOOKING_FORM: AgentServicesBookingFormConfig = {
  isEnabled: true,
  formTitle: 'Book Agent Service',
  formTitleRw: 'Kora Gahunda ya Agent',
  formSubtitle: 'Fill in your details below. A Sifo Drive agent will process your request remotely.',
  formSubtitleRw: 'Uzuza iyi myirondoro, umu-ajenti wa Sifo Drive aragufasha mu kanya gato.',
  fieldVisibility: DEFAULT_BOOKING_FIELD_VISIBILITY,
  serviceOptions: DEFAULT_AGENT_SERVICE_OPTIONS,
  districtOptions: DEFAULT_DISTRICT_OPTIONS,
  testingCenterOptions: DEFAULT_TESTING_CENTER_OPTIONS,
  workingSiteOptions: DEFAULT_WORKING_SITE_OPTIONS,
  teacherOptions: DEFAULT_TEACHER_OPTIONS,
  allowProvisionalExam: true,
  allowPracticalExam: true,
  allowSlotReservation: true,
  allowLicenseRenewal: true,
  requirePreferredDate: false,
  requireTestingCenter: false,
  showNotesField: true,
  defaultLocation: 'Remera - Amahoro Police Test Center',
  submitButtonText: 'Submit Agent Service Request',
  submitButtonTextRw: 'Ohereza Ubusabe bwa Agent',
};

export const DEFAULT_PUBLIC_AGENT_SERVICES: PublicAgentServicesConfig = {
  enableBooking: true,
  autoAssignAgent: true,
  iremboSyncEnabled: true,
  hotlinePhone: '+250 788 123 456',
  hotlineWhatsapp: '+250 788 123 456',
  noticeEn: 'Our verified field agents assist candidates with Irembo test bookings, documentation, and queue management without physical travel.',
  noticeRw: 'Abakozi bacu babifitiye ububasha bafasha abakandida kwiyandikisha ku bizamini bya Irembo no gukemura ibibazo bitabaye ngombwa ko uhasanga umuntu imbonankubone.',
  howItWorksTitle: 'How It Works & Booking Steps',
  howItWorksTitleRw: 'Uko Bikora & Ibyiza',
  steps: DEFAULT_AGENT_SERVICE_STEPS,
  bookingForm: DEFAULT_AGENT_SERVICES_BOOKING_FORM,
};

export const DEFAULT_SCHOOL_PROGRAM_SLIDES: SchoolProgramHeroSlide[] = [
  {
    id: 'slide-1',
    mediaType: 'image',
    mediaUrl: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=1920&q=80',
    posterUrl: '/default-public-bg.jpg',
    badge: 'GERAYO AMAHORO & POLICE EXAM ALIGNED',
    badgeRw: 'BYEMEWE NA POLISI Y\'U RWANDA & GERAYO AMAHORO',
    title: 'One of a kind education for those who want to lead change.',
    titleRw: 'Uburezi bw\'indashyikirwa ku bifuza impinduka nziza mu muhanda.',
    description: 'Experience the power of accredited digital theory training, simulated national police mock exams, and collaborative driving education. Sifo Drive empowers driving academies and institutions to unlock their true potential from day one.',
    descriptionRw: 'Integanyanyigisho yuzuye y\'amategeko y\'umuhanda, ibizamini bya Polisi bikorwa ku ikoranabuhanga, no guhuza amashuri yo gutwara ibinyabiziga na za kaminuza mu gihugu hose.',
    primaryBtnText: 'Register Your School',
    primaryBtnTextRw: 'Iyandikishe nk\'Ishuri',
    primaryBtnLink: '#enroll-institution',
    secondaryBtnText: 'Explore Academic Pillars',
    secondaryBtnTextRw: 'Reba Gahunda z\'Amasomo',
    secondaryBtnLink: '#pillars',
  },
  {
    id: 'slide-2',
    mediaType: 'image',
    mediaUrl: 'https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?auto=format&fit=crop&w=1920&q=80',
    badge: 'TOP ACCREDITED DRIVING ACADEMY NETWORK 2026',
    badgeRw: 'URUSOBE RW\'AMASHURI YO GUTWARA YA MBERE MU RWANDA 2026',
    title: 'Connecting 40+ Licensed Auto-Schools Across Rwanda.',
    titleRw: 'Guhuza Amashuri Yemewe 40+ yo Gutwara mu Turere 30 Twose.',
    description: 'Sifo Drive provides turnkey digital LMS, standardized police mock tests, real-time student tracking, and automated progress reports under Presidential Order No. 85/01.',
    descriptionRw: 'Sisitemu igezweho ifasha amashuri yo gutwara ibinyabiziga gukurikirana imyigire y\'abanyeshuri no kubategurira gukorera impushya zo gutwara z\'agateganyo n\'iza burundu.',
    primaryBtnText: 'Partner Your Academy',
    primaryBtnTextRw: 'Injiza Ishuri ryawe muri Sisitemu',
    primaryBtnLink: '#enroll-institution',
    secondaryBtnText: 'View Institutional Pricing',
    secondaryBtnTextRw: 'Ibiciro by\'Amashuri',
    secondaryBtnLink: '/pricing',
  },
  {
    id: 'slide-3',
    mediaType: 'image',
    mediaUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1920&q=80',
    badge: 'YOUTH ROAD LITERACY & UNIVERSITIES',
    badgeRw: 'UBUREZI BW\'URUBYIRUKO MU MASHURI YISUMBUYE NA KAMINUZA',
    title: 'Equipping the Next Generation with Essential Road Literacy.',
    titleRw: 'Guha Urubyiruko Ubumenyi n\'Uruhushya rwo Gutwara mbere y\'Akazi.',
    description: 'Flexible holiday bootcamps, university weekend crash courses, and subsidized licensing cohorts aligned with the national Gerayo Amahoro road safety campaign.',
    descriptionRw: 'Amahugurwa yoroheje mu biruhuko no muri wikendi ategura abanyeshuri barangije amashuri yisumbuye na za kaminuza kwinjira ku isoko ry\'umurimo bafite uruhushya.',
    primaryBtnText: 'Enroll Student Cohort',
    primaryBtnTextRw: 'Iyandikishe nk\'Itsinda',
    primaryBtnLink: '#enroll-institution',
    secondaryBtnText: 'Corporate Fleet Audits',
    secondaryBtnTextRw: 'Amahugurwa y\'Ibigo',
    secondaryBtnLink: '#pillars',
  },
];

export const DEFAULT_SCHOOL_PROGRAM_PILLARS: SchoolProgramPillar[] = [
  {
    id: 'pillar-auto-schools',
    badge: 'Auto-Schools',
    badgeRw: 'Amashuri yo Gutwara',
    title: 'Driving School Digital Partner Hub',
    titleRw: 'Guhuza Ishuri n\'Ikoranabuhanga rya Sifo',
    desc: 'Empower your driving academy with our turnkey digital LMS, standardized police mock tests, real-time student tracking, and automated progress reports.',
    descRw: 'Amashuri yo gutwara ibinyabiziga yemewe akoresha sisitemu ya Sifo Drive mu kwigisha amategeko, gutanga ibizamini bya Polisi, no gukurikirana intambwe ya buri munyeshuri.',
    highlights: [
      'Official 161 Presidential Order articles & 64 standardized road signs',
      '400+ simulated police exam questions with visual diagrams',
      'Tamper-proof verifiable digital academy certificates',
      'Institutional bulk credit pricing for enrolled student cohorts',
    ],
    highlightsRw: [
      'Integanyanyigisho yuzuye y\'amategeko 161 n\'ibyapa 64',
      'Ibizamini 400+ bya Polisi bikorwa kuri telefone cyangwa mudasobwa',
      'Icyemezo (Certificate) cy\'ishuri kigenzurwa ku ikoranabuhanga',
      'Kugabanyirizwa ibiciro ku munyeshuri (Bulk Student Discount)',
    ],
  },
  {
    id: 'pillar-youth-literacy',
    badge: 'Youth Literacy',
    badgeRw: 'Urubyiruko mu Mashuri',
    title: 'High School & University Youth Program',
    titleRw: 'Gahunda y\'Amashuri Yisumbuye na Kaminuza',
    desc: 'Equipping secondary school graduates and university students across Rwanda with essential road safety knowledge and provisional driver licenses before employment.',
    descRw: 'Gufasha abanyeshuri barangije amashuri yisumbuye na za Kaminuza kubona uruhushya rw\'agateganyo (Provisional) mbere yo kwinjira ku isoko ry\'umurimo.',
    highlights: [
      'Flexible holiday bootcamps & weekend theory crash courses',
      'Direct partnership with secondary schools and higher learning institutes',
      'Full alignment with the national Gerayo Amahoro safety curriculum',
      'Subsidized installment tuition for student associations',
    ],
    highlightsRw: [
      'Amasomo yoroheje ateganyijwe mu biruhuko cyangwa muri wikendi',
      'Ubufatanye n\'inzego z\'uburezi n\'amashuri akomeye mu Rwanda',
      'Gushyigikira ubukangurambaga bwa Gerayo Amahoro',
      'Uburyo bwihariye bwo kwishyura buhoro buhoro',
    ],
  },
  {
    id: 'pillar-corporate-fleet',
    badge: 'Corporate Fleet',
    badgeRw: 'Ibigo n\'Inganda',
    title: 'Corporate Fleet & Defensive Safety',
    titleRw: 'Amahugurwa y\'Abashoferi b\'Ibigo n\'Imishinga',
    desc: 'Custom enterprise programs for transport fleets, NGOs, and corporate teams focused on defensive driving, hazard prevention, fuel economics, and risk audits.',
    descRw: 'Gutoza no gusuzuma abashoferi b\'ibigo by\'ubucuruzi, imiryango itegamiye kuri Leta (NGOs), na za Minisiteri mu kwirinda impanuka no kubungabunga ibinyabiziga.',
    highlights: [
      'Pre-employment driving competency and reaction assessments',
      'Defensive road safety, extreme weather, and night driving drills',
      'Eco-driving techniques to optimize fuel efficiency & maintenance',
      'Comprehensive corporate driver safety and compliance audit report',
    ],
    highlightsRw: [
      'Isuzumabushobozi ry\'abashoferi mbere yo kubaha akazi',
      'Amasomo yo kwirinda impanuka no gutwara mu bihe bitoroshye',
      'Uburyo bwo kuzigama lisanzi no kubungabunga moteri',
      'Raporo irambuye y\'imyitwarire y\'umushoferi (Driver Risk Audit)',
    ],
  },
  {
    id: 'pillar-master-instructors',
    badge: 'Master Instructors',
    badgeRw: 'Abarimu b\'Umwuga',
    title: 'Instructor Pedagogy & Certification',
    titleRw: 'Kunoza Ubushobozi bw\'Abarimu (Instructor Academy)',
    desc: 'Continuing professional education for driving tutors covering modern pedagogical methods, road psychology, candidate stress management, and first aid.',
    descRw: 'Amahugurwa ku barimu basanzwe bigisha gutwara ibinyabiziga ku buryo bwo kwigisha bugezweho, imyitwarire n\'ubutabazi bw\'ibanze.',
    highlights: [
      'Inclusive teaching strategies for non-literate candidates',
      'Emergency road first-aid and trauma response certification',
      'Digital teaching tool mastery: simulators, tablet logs, video analysis',
      'Listing in the official Sifo Drive Verified Master Instructor directory',
    ],
    highlightsRw: [
      'Uburyo bwo gusobanurira amategeko abanyeshuri bafite ingorane zo gusoma',
      'Ubutabazi bw\'ibanze mu gihe cy\'impanuka (First Aid Certification)',
      'Imikoreshereze y\'ibikoresho bigezweho by\'ikoranabuhanga',
      'Kwandikwa mu gitabo cy\'abarimu bemewe na Sifo Drive',
    ],
  },
];

export const DEFAULT_SCHOOL_PROGRAM_JOURNEY: SchoolProgramJourneySection = {
  enabled: true,
  bgImageUrl: '',
  portraitImageUrl: '/images/school-graduates-journey.jpg',
  gradientColor1: '#5c141e',
  gradientColor2: '#17183b',
  gradientColor3: '#080d1a',
  headline: 'Begin your driving certification journey with Sifo Drive',
  headlineRw: 'Tangira urugendo rwo kwiga no kubona uruhushya rwo gutwara na Sifo Drive',
  description: 'Sifo Drive Rwanda is a premier driver education and examination preparation platform based in Kigali, Rwanda. Our standardized testing curriculum and institutional partner programs are accredited and built in full compliance with Presidential Order No. 85/01 and official Rwanda National Police testing standards.',
  descriptionRw: 'Sifo Drive Rwanda ni ikigo cy\'ikoranabuhanga kinyuranye cyigisha gutwara ibinyabiziga giherereye i Kigali mu Rwanda. Gahunda zacu z\'amasomo n\'ubufatanye n\'amashuri byubahiriza 100% Iteka rya Perezida No 85/01 n\'amabwiriza ya Polisi y\'Igihugu.',
  subLead: 'Start your registration with Sifo Drive through any of the following intakes.',
  subLeadRw: 'Tangira kwiyandikisha muri gahunda ya Sifo Drive binyuze mu matsinda akurikira.',
  intakeMonth: 'January',
  intakeMonthRw: 'Mutarama',
  intakeYear: '2027 Intake',
  intakeStatus: 'Applications open and ongoing.',
  intakeStatusRw: 'Kwiyandikisha birafunguye kandi birakomeje.',
  intakeDeadline: 'Applications close: 30th November, 2026',
  intakeDeadlineRw: 'Kwiyandikisha bizarangira: 30 Ugushyingo 2026',
  importantNotice: 'IMPORTANT: Sifo Drive does not ask for money through unofficial agents or work with intermediaries that ask for recruitment fees. All official applications are processed directly through this verified portal.',
  importantNoticeRw: 'ICYITONDERWA: Sifo Drive ntisaba amafaranga binyuze mu bamamyi cyangwa abantu batemewe. Kwiyandikisha kwose k\'umunyeshuri cyangwa ikigo gukorwa mu buryo bweruye binyuze kuri iyi paji.',
  actionText: 'REGISTER NOW',
  actionTextRw: 'IYANDIKISHE NONAHA',
  actionLink: '/register',
};

export const DEFAULT_SCHOOL_PROGRAM_SPONSORS_PARTNERS: SchoolProgramSponsorsPartnersSection = {
  enabled: true,
  items: [
    {
      id: 'sp-1',
      name: 'Rwanda National Police (RNP)',
      logoUrl: '',
    },
    {
      id: 'sp-2',
      name: 'Ministry of Infrastructure (MININFRA)',
      logoUrl: '',
    },
    {
      id: 'sp-3',
      name: 'BK Group Plc',
      logoUrl: '',
    },
    {
      id: 'sp-4',
      name: 'Radiant Insurance Rwanda',
      logoUrl: '',
    },
    {
      id: 'sp-5',
      name: 'Association of Driving Schools (ANPER)',
      logoUrl: '',
    },
    {
      id: 'sp-6',
      name: 'African Leadership University (ALU)',
      logoUrl: '',
    },
    {
      id: 'sp-7',
      name: 'University of Rwanda (UR)',
      logoUrl: '',
    },
    {
      id: 'sp-8',
      name: 'IremboGov Digital Services',
      logoUrl: '',
    },
  ],
};

export const DEFAULT_SCHOOL_PROGRAM_BOTTOM_STRIP: SchoolProgramBottomStripConfig = {
  enabled: true,
  academiesCountText: '40+ Accredited Driving Academies',
  academiesCountTextRw: 'Amashuri 40+ Yemewe mu Gihugu',
  candidatesCountText: '15,000+ Candidates Enrolled',
  candidatesCountTextRw: 'Abanyeshuri 15,000+ Biyandikishije',
  actionText: 'Register Now',
  actionTextRw: 'Iyandikishe Ubu',
  actionLink: '/register',
};

export const DEFAULT_PUBLIC_SCHOOL_PROGRAM: PublicSchoolProgramConfig = {
  useCustomBackground: true,
  backgroundType: 'slideshow',
  videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-car-traveling-on-the-asphalt-road-in-the-countryside-41581-large.mp4',
  videoPosterUrl: '/default-public-bg.jpg',
  imageBgUrl: '/default-public-bg.jpg',
  overlayOpacity: 0.60,
  overlayGradient: true,
  slideshowInterval: 8,
  slides: DEFAULT_SCHOOL_PROGRAM_SLIDES,
  bottomStrip: DEFAULT_SCHOOL_PROGRAM_BOTTOM_STRIP,
  pillars: DEFAULT_SCHOOL_PROGRAM_PILLARS,
  journeySection: DEFAULT_SCHOOL_PROGRAM_JOURNEY,
  sponsorsPartners: DEFAULT_SCHOOL_PROGRAM_SPONSORS_PARTNERS,
};

export const DEFAULT_PUBLIC_LEGAL: PublicLegalConfig = {
  privacyPolicy: 'Privacy Policy',
  privacyPolicyRw: 'Politiki yo Kurinda Amakuru Bwite',
  termsAndConditions: 'Terms & Conditions',
  termsAndConditionsRw: 'Amabwiriza n\'Ibisabwa',
  cookies: 'Cookies',
  cookiesRw: 'Amakuru y\'Inyandiko (Cookies)',
  privacyPolicyContent: `1. Introduction & Overview
Sifo Drive is committed to protecting your personal data in full compliance with Rwandan Data Protection Laws (Law Nº 058/2021). This Privacy Policy explains how we collect, process, and safeguard your information when you access our driver education platform, mobile services, and examination practice systems.

2. Information We Collect
We collect personal identification data (including your national identification number, legal name, telephone number, and email address), driving license test booking references, learning progress records, quiz score history, and payment transaction metadata processed via licensed payment service providers in Rwanda (such as MTN MoMo, Airtel Money, or approved banking gateways).

3. How We Use Your Data
Your personal data is strictly utilized to:
- Deliver personalized driving education curricula, mock tests, and road safety modules.
- Facilitate official driving school scheduling and Irembo examination coordination.
- Maintain transparent academic logs and issue verified completion certificates.
- Prevent fraudulent activity, automated abuse, and maintain overall platform security.

4. Data Sharing & Third Parties
We do not sell, rent, or trade your personal information. Data may only be shared with authorized Rwandan regulatory authorities (such as Rwanda National Police and RTDA) when required for driving test validation, or with certified technological partners under strict confidentiality agreements.

5. Data Security & Storage
All student records and examination logs are encrypted in transit and at rest using modern encryption protocols. Access is restricted to authorized administrative personnel on a least-privilege basis.

6. Your Rights
Under Rwandan law, you have the right to request access to your personal records, rectify inaccuracies, request deletion subject to statutory retention obligations, and revoke consent at any time by contacting our privacy officer at support@sifodrive.rw.`,
  privacyPolicyContentRw: `1. Intangiriro
Sifo Drive yiyemeje gucunga no kurinda amakuru yawe bwite hakurikijwe amategeko y'u Rwanda agenga kurinda amakuru n'ubuzima bwite (Itegeko Nº 058/2021). Iyi politiki isobanura uburyo dukusanya, dukoresha, kandi turinda amakuru yawe iyo ukoresha imbuga n'amasomo yacu yo kwiga gutwara ibinyabiziga.

2. Amakuru Dukusanya
Dukusanya imyirondoro y'umunyeshuri (izina ryose, nimero y'indangamuntu, nomero ya telefoni, na imeli), amakuru ajyanye no kwiyandikisha ku bizamini, imitsindire y'ibizamini by'igerageza, hamwe n'amakuru y'ubwishyu anyura ku buryo bwemewe mu Rwanda (MTN MoMo, Airtel Money, cyangwa amabanki).

3. Uburyo Dukoreshamo Amakuru
Amakuru yawe akoreshwa gusa mu:
- Gushyikiriza abanyeshuri amasomo y'amategeko y'umuhanda n'ibizamini by'imyitozo.
- Korohereza iyandikishwa ku bizamini by'uruhushya rwo gutwara ibinyabiziga binyuze kuri Irembo na Polisi y'u Rwanda.
- Kubika no kumenyekanisha intambwe umunyeshuri agezeho n'impamyabumenyi z'amasomo.
- Gukumira uburiganya no gucunga umutekano w'urubuga.

4. Isaranganya ry'Amakuru
Ntiducuruza cyangwa ngo dusangize abandi amakuru yawe bwite ku mpamvu z'ubucuruzi. Amakuru ashobora gusangizwa inzego za Leta zibifitiye ububasha (nk'Ishami rya Polisi y'u Rwanda rishinzwe Umutekano wo mu Muhanda cyangwa RTDA) gusa iyo bikenewe mu kwemeza ibizamini by'uruhushya rwo gutwara ibinyabiziga.

5. Umutekano w'Amakuru
Amakuru yose acungirwa umutekano ukomeye hakoreshejwe tekinoloji zigezweho zo gukingira amakuru (encryption). Abakozi babifitiye uburenganzira gusa nibo bemerewe kuyageraho.

6. Uburenganzira Bwawe
Ufite uburenganzira bwo gusaba kureba amakuru yawe, kuyakosora, cyangwa gusaba ko akurwaho hakurikijwe amategeko y'u Rwanda, unyuze kuri imeli support@sifodrive.rw.`,
  termsAndConditionsContent: `1. Acceptance of Terms
By creating an account, accessing learning modules, or taking mock driving tests on Sifo Drive, you agree to be bound by these Terms & Conditions. If you do not accept these terms in full, you must discontinue using our services immediately.

2. Eligibility & Account Security
Users must provide accurate, current, and complete identification details during registration. You are solely responsible for maintaining the confidentiality of your account credentials and for all activities conducted under your registered account. Sharing accounts or test access credentials is strictly prohibited.

3. Educational Content & Intellectual Property
All pedagogical materials, including traffic code explanations, illustrated road signs, animated scenario questions, and audio explanations, are the exclusive intellectual property of Sifo Drive Ltd. You may not reproduce, redistribute, record, or scrape content without prior written authorization.

4. Mock Exams & Official License Testing
Sifo Drive provides high-fidelity training simulations designed to reflect the standards of Rwanda National Police (RNP) and RTDA examinations. While our platform is engineered to maximize pass rates, official driving licenses and test verdicts are issued exclusively by national authorities.

5. Subscriptions, Payments & Refunds
Access fees for practice exams, premium courses, or private tutoring concierge services must be settled in Rwandan Francs (RWF) via supported mobile money or banking channels. Fees for activated digital services are non-refundable once content has been accessed, except where mandated by applicable consumer protection laws.

6. User Conduct & Code of Ethics
Users must not attempt to circumvent platform security, employ automated bots, reverse engineer assessment algorithms, or post defamatory content within community discussion forums. Violations will result in immediate account termination.

7. Governing Law & Dispute Resolution
These Terms & Conditions are governed by and construed in accordance with the laws of the Republic of Rwanda. Any dispute arising out of or in connection with these terms shall be subject to the exclusive jurisdiction of the competent courts of Kigali, Rwanda.`,
  termsAndConditionsContentRw: `1. Kwemera Amabwiriza
Mu gihe ufunguye konti, winjiye mu masomo, cyangwa witoza ibizamini by'amategeko y'umuhanda kuri Sifo Drive, uba wemeye kubahiriza aya mabwiriza n'ibisabwa. Niba utemera aya mabwiriza yose, urasabwa guhagarika gukoresha iyi serivisi ako kanya.

2. Uburenganzira bwo Gukoresha Konti
Buri mukoresha asabwa gutanga imyirondoro yukuri igihe yiyandikisha. Ni inshingano zawe gucunga umutekano w'ijambobanga ryawe. Birabujijwe gusangiza abandi konti yawe cyangwa kugurisha uburenganzira bwo gukora ibizamini.

3. Umutungo mu By'ubwenge
Amasomo yose, ibimenyetso by'umuhanda bibarizwaho, amashusho yigisha, n'ibibazo by'ibizamini byateguwe na Sifo Drive ni umutungo witegeko w'urubuga. Ntibyemewe kubikoporora, kubikwirakwiza, cyangwa kubikoresha mu zindi nyungu z'ubucuruzi utabiherewe uburenganzira mu nyandiko.

4. Imyitozo y'Ibizamini n'Ibyangombwa bya Leta
Sifo Drive itanga ubumenyi n'imyitozo byo ku rwego rwo hejuru bifasha gutsinda ibizamini bya Polisi y'u Rwanda (RNP) na RTDA. Icyakora, inzego za Leta zibifitiye ububasha nizo zonyine zitanga uruhushya rwo gutwara ibinyabiziga.

5. Amafaranga y'Amasomo no Kwishyura
Ubwishyu bwose bw'amasomo, ibizamini byo kwitoza, cyangwa serivisi zihariye bukorwa mu mafaranga y'u Rwanda (RWF) binyuze kuri MTN MoMo, Airtel Money, cyangwa amakarita ya banki. Amafaranga yishyuwe kuri serivisi zamaze gutangira ntasubizwa, uretse aho amategeko abiteganya.

6. Imyitwarire Myiza n'Ibisabwa
Birabujijwe gushaka gucengera umutekano w'urubuga, gukoresha porogaramu zitemewe (bots), cyangwa gukwirakwiza ubutumwa butajyanye n'amasomo. Uwishe aya mabwiriza ahagarikirwa konti ako kanya.

7. Amategeko Agenga Amasezerano
Aya mabwiriza agengwa kandi agasobanurwa hakurikijwe amategeko ya Repubulika y'u Rwanda. Amakimbirane yose yaturuka kuri aya masezerano azakemurirwa mu nkiko zibifitiye ububasha mu mujyi wa Kigali, u Rwanda.`,
};

export const DEFAULT_PUBLIC_NAV_TABS: PublicNavTabConfig[] = [
  {
    id: 'home',
    label: 'Home',
    labelKinyarwanda: 'Ahabanza',
    path: '/',
    isEnabled: true,
    order: 1,
    description: 'Main public landing portal',
  },
  {
    id: 'service_concierge',
    label: 'Agent Services',
    labelKinyarwanda: 'Serivisi za agent',
    path: '/services',
    isEnabled: true,
    order: 2,
    description: 'VIP test car rental, private tutoring & Irembo registration',
  },
  {
    id: 'school_program',
    label: 'School Program',
    labelKinyarwanda: 'Gahunda y\'Ishuri',
    path: '/school-program',
    isEnabled: true,
    order: 3,
    description: 'Auto-school partnerships, youth driving literacy & fleet training',
  },
  {
    id: 'newsroom',
    label: 'Newsroom',
    labelKinyarwanda: 'Amakuru & Amatangazo',
    path: '/newsroom',
    isEnabled: true,
    order: 4,
    description: 'Rwanda traffic updates, road safety campaigns & police news',
  },
  {
    id: 'partner',
    label: 'Partner with us',
    labelKinyarwanda: 'Fatanya Natwe',
    path: '/partner',
    isEnabled: true,
    order: 5,
    description: 'Driving schools, certified instructors & corporate fleet partners',
  },
  {
    id: 'contact',
    label: 'Contact',
    labelKinyarwanda: 'Twandikire',
    path: '/contact',
    isEnabled: true,
    order: 6,
    description: 'Kigali headquarters, direct phone hotline & live inquiry',
  },
];

export const DEFAULT_NEWSROOM_CATEGORIES: NewsCategoryItem[] = [
  { id: 'press_release', label: { en: 'Press Release', rw: 'Itangazo rya Press' } },
  { id: 'gallery', label: { en: 'Gallery', rw: 'Amafoto' } },
  { id: 'notices', label: { en: 'Notices', rw: 'Amatangazo' } },
  { id: 'publications', label: { en: 'Publications', rw: 'Inyandiko' } },
];

export const DEFAULT_NEWSROOM_ARTICLES: NewsArticle[] = [
  {
    id: 'news-1',
    category: 'publications',
    badge: { en: 'Statutory Decree', rw: 'Iteka rya Perezida' },
    title: {
      en: 'Presidential Order No. 85/01: Key Provisions for Commercial Heavy Vehicles and Overtaking Protocols',
      rw: 'Iteka rya Perezida No 85/01: Ingingo z\'ingenzi zireba amakamyo manini no kunyuranaho mu muhanda',
    },
    summary: {
      en: 'A deep-dive regulatory analysis into Article 56 bis and speed limits on Kigali expressways, highlighting candidate compliance for provisional exam questions.',
      rw: 'Isesengura ry\'ingingo ya 56 bis n\'umuvuduko wemewe ku mihanda migari ya Kigali, n\'uburyo abakandida bakwiye kuyitwaramo mu bizamini bya Polisi.',
    },
    content: {
      en: `Presidential Order No. 85/01 of 02/09/2002 remains the cornerstone of Rwanda's road traffic jurisprudence. Recent administrative enforcement directives issued by the traffic department have sharpened focus on commercial transportation corridors across the City of Kigali and inter-provincial arteries.

Key Highlights of the Regulatory Clarification:
1. Speed Modulation on Dual Carriageways: Under Article 56 bis, commercial heavy goods vehicles exceeding 3.5 tonnes must maintain a calibrated governor restriction not exceeding 60 km/h in urban districts and 70 km/h on national trunk roads.
2. Mandatory Minimum Following Intervals: Drivers of heavy utility convoys are obligated to maintain a minimum separation distance of at least 50 meters outside agglomerations to allow lighter vehicles safe overtaking refuge.
3. Express Prohibitions on Overtaking in Blind Bends: Overtaking maneuvers on bridges, crests, and within 50 meters of railway crossings remain classified as critical category infractions.

Candidates preparing for the provisional driver's license examination must note that diagrammatic questions concerning right-of-way and vehicle mass limits are weighted heavily in current computer-based testing sessions.`,
      rw: `Iteka rya Perezida N° 85/01 ryo kuwa 02/09/2002 rishyiraho amategeko rusange agenga porisi y’umuhanda n’uburyo bwo kuwugendamo ryakomeje kuba umusingi ukomeye mu mutekano wo mu muhanda mu Rwanda.

Ingingo z'ingenzi zibandwaho:
1. Kugenzura Umuvuduko ku Mihanda Migari: Dukurikije ingingo ya 56 bis, ibinyabiziga bitwara imizigo irenga toni 3.5 bigomba gukoresha uburyo bwo kugabanya umuvuduko (speed governor) butarenza 60 km/h mu mijyi na 70 km/h ku mihanda y'igihugu.
2. Intera Nyamukuru Hagati y'Ibinyabiziga: Abashoferi b'amakamyo n'imodoka nini bategetswe gusiga intera ya metero nibura 50 hagati yabo hanze y'imijyi kugira ngo boroheze ibinyabiziga bito bibanyuraho.
3. Kubuzwa Kunyuranaho ahari Ibyago: Birabujijwe rwose kunyuranaho ku materanyirizo y'imihanda y'ibitaka n'iyariyo yose, ku biraro, mu makorosi abuza kureba imbere, no muri metero 50 mbere y'inzira ya gari ya moshi.

Abanyeshuri bitegura ikizamini cy'agateganyo basabwa kwitondera ibi bibazo kuko biri mu by'ibanze bibazwa cyane muri iyi minsi ku ikoranabuhanga.`
    },
    date: '2026-10-20',
    readTime: '5 min read',
    isFeatured: true,
    isPublished: true,
    author: 'Legal & Regulatory Training Unit',
  },
  {
    id: 'news-2',
    category: 'notices',
    badge: { en: 'Police Dispatch', rw: 'Amatangazo ya Polisi' },
    title: {
      en: 'Rwanda National Police Modernizes Practical Test Sessions with Real-Time Electronic Telemetry',
      rw: 'Polisi y\'u Rwanda itangije ikoranabuhanga rishya ryo gukurikirana ibizamini ngiro byo gutwara',
    },
    summary: {
      en: 'New sensorized dual-control vehicles and automated slot booking through IremboGov streamline testing day at Amahoro and Busanza grounds.',
      rw: 'Imodoka zifite uburyo bwa kijyambere n\'ikoranabuhanga rya IremboGov byoroheje imitangire y\'ibizamini ku bibuga bya Remera na Busanza.',
    },
    content: {
      en: `The Traffic and Road Safety Department of the Rwanda National Police (RNP) has operationalized its modernized digital examination testing infrastructure across Kigali testing grounds, beginning with Amahoro National Stadium and Busanza test centers.

Technological Innovations in Testing:
- Dual-Sensor Trajectory Logging: Testing vehicles have been retrofitted with precision LiDAR sensors and angle monitors that objectively measure hill-start rollback distance, parallel parking clearance, and slalom turning accuracy.
- Seamless IremboGov Telemetry: Candidate biometric check-in eliminates administrative queue delays, automatically synchronizing provisional license verification with the testing roster.
- Instant Digital Scorecards: Candidates receive SMS and portal notification of their test results within minutes of completing their circuit, with an itemized evaluation report highlighting performance indicators.`,
      rw: `Ishami rya Polisi y'u Rwanda rishinzwe Umutekano wo mu Muhanda ryatangiye gukoresha uburyo bugezweho bw'ikoranabuhanga mu gupima ubushobozi bw'abakora ibizamini ngiro byo gutwara ibinyabiziga.

Ibyiza by'Iri Koranabuhanga:
- Utwuma dupima imyitwarire y'ikinyabiziga (Sensors): Imodoka zikoreshwa mu kizamini zashyizwemo utwuma dupima niba umunyeshuri yasubiye inyuma ubwo yahagurukaga ku musozi (demarrage en côte), uko yaparitse neza mu nkingi, no kumenya gukata amakorosi.
- Guhuza na IremboGov: Umukandida yiyandikisha ku buryo bworoshye kandi imyirondoro ye igahita igaragara kuri mudasobwa y'umupolisi umusuzuma bitabaye ngombwa gutonda imirongo miremire.
- Raporo y'Amanota Ako Kanya: Nyuma y'iminota mike usoje ikizamini, uhita ubona ubutumwa bugufi (SMS) bukumvisha amanota wagize n'aho wagize amakosa yo gukosora.`
    },
    date: '2026-10-18',
    readTime: '4 min read',
    isFeatured: false,
    isPublished: true,
    author: 'Police Coordination Desk',
  },
  {
    id: 'news-3',
    category: 'press_release',
    badge: { en: 'Gerayo Amahoro', rw: 'Gerayo Amahoro' },
    title: {
      en: 'National Road Safety Campaign Expands to Secondary School Campuses Across All Provinces',
      rw: 'Ubukangurambaga bwa Gerayo Amahoro bwegerejwe amashuri yisumbuye mu Turere twose',
    },
    summary: {
      en: 'Collaborative curriculum trains over 45,000 youths on pedestrian rights, helmet usage, and provisional driver licensing before high school graduation.',
      rw: 'Amasomo yo kumenya amategeko y\'umuhanda yagejejwe ku banyeshuri barenga 45,000 mu gihugu cyose mu rwego rwo kugabanya impanuka.',
    },
    content: {
      en: `The Gerayo Amahoro initiative, spearheading road safety culture across Rwanda, has officially extended its structured secondary education campaign into 30 districts across the Northern, Southern, Eastern, Western Provinces, and the City of Kigali.

Campaign Focus Areas:
- Youth Road Literacy: Equipping students in Senior 4, 5, and 6 with foundational highway code competencies to prepare them for official provisional driving tests before university entry.
- Helmet and Restraint Safety: Practical drills emphasizing standard-certified motorcycle helmets, high-visibility reflective gear, and zero tolerance for pedestrian distractions like smartphone use while crossing roadways.
- Sifo Drive Partner Integration: High schools partnered with Sifo Drive receive complimentary digital computer lab access, allowing students to practice simulated police exams directly on school tablets and desktop computers.`,
      rw: `Ubukangurambaga bwa Gerayo Amahoro bugamije gukundisha abaturarwanda umuco wo kubahiriza amategeko y'umuhanda bwageze mu mashuri yisumbuye yose yo mu Rwanda.

Intego z'Ubu Bukangurambaga:
- Gusobanurira Urubyiruko Amategeko: Abanyeshuri biga mu mwaka wa 4, uwa 5 n'uwa 6 bafashwa kwiga amategeko y'umuhanda ku buryo bazakora ikizamini cy'uruhushya rw'agateganyo (Provisional) mbere yo kwinjira muri kaminuza cyangwa ku isoko ry'umurimo.
- Kwambara Ingofero Zujuje Ubuziranenge: Gutoza urubyiruko akamaro ko kwambara neza kasike y'abamotari, kwirinda gukoresha telefone igihe wambuka umuhanda, no kubahiriza amabwiriza y'abanyamaguru.
- Ubufatanye na Sifo Drive: Amashuri afitanye amasezerano na Sifo Drive ahabwa uburyo bwo gukoresha mudasobwa z'ishuri zifite ibizamini bya Polisi byose kugira ngo abana bigire ku buntu.`
    },
    date: '2026-10-14',
    readTime: '3 min read',
    isFeatured: false,
    isPublished: true,
    author: 'Community Outreach Unit',
  },
  {
    id: 'news-4',
    category: 'gallery',
    badge: { en: 'Sifo Platform Release', rw: 'Ikoranabuhanga rishya' },
    title: {
      en: 'Sifo Drive Launches Full Trilingual Traffic Law Database with 400+ Interactive Police Exam Questions',
      rw: 'Sifo Drive itangije ububiko bwuzuye bw\'amategeko 161 n\'ibibazo 400+ bya Polisi mu ndimi 3',
    },
    summary: {
      en: 'Complete digital transcription of the official 105-page statutory gazette, featuring audio narration, visual sign diagrams, and instant diagnostic scoring.',
      rw: 'Ububiko bwa mbere bw\'amategeko y\'umuhanda buhuza inyandiko y\'igazeti, amajwi y\'ikinyarwanda, n\'ibibazo by\'ikitegererezo byose byakusanyijwe.',
    },
    content: {
      en: `Sifo Drive is proud to announce the public release of its end-to-end digital corpus for Rwandan Traffic Law, bringing Presidential Order No. 85/01 directly to learners' smartphones, tablets, and desktop browsers.

New Capabilities Included in this Release:
- Complete Verbatim Statutory Coverage: All 161 articles and 43 legal definitions transcribed with utmost legal fidelity, mapped with French legal equivalents and Kinyarwanda statutory vocabulary.
- Interactive Examination Engine: Over 400 multiple choice questions with accompanying high-resolution intersection diagrams, road marking illustrations, and police hand-signal demonstrations.
- Native Audio Narration: Candidates can listen to crystal-clear Kinyarwanda audio explanations of difficult rules, ideal for audio learners and candidate accessibility.`,
      rw: `Sifo Drive irabamenyesha ko yamuritse ku mugaragaro urubuga n'ikoranabuhanga rishyashya ry'amategeko y'umuhanda mu Rwanda, ririmo ingingo 161 zose z'Iteka rya Perezida N° 85/01 n'ibibazo byose bibazwa.

Ibyo Uzasangamo:
- Ingingo Zose z'Iteka rya Perezida: Ingingo 161 n'ibisobanuro by'amagambo 43 byakusanyirijwe hamwe mu rurimi rw'Ikinyarwanda, n'Igifaransa cy'amategeko.
- Ibizamini Birenze 400: Ibibazo 400+ birimo amashusho y'ibyapa, ibishushanyo by'imihanda n'amasangano, n'ibimenyetso by'abapolisi berekana uko bayobora ibinyabiziga.
- Amajwi Asoma Amategeko (Audio): Ushobora gutega amatwi amajwi meza asobanura ingingo zikomeye mu Kinyarwanda igihe utekereza cyangwa uri mu nzira.`
    },
    date: '2026-10-10',
    readTime: '4 min read',
    isFeatured: false,
    isPublished: true,
    author: 'Sifo Engineering Team',
  },
  {
    id: 'news-5',
    category: 'publications',
    badge: { en: 'Road Signs Update', rw: 'Ibyapa bishya' },
    title: {
      en: 'Standardized Classification of 64 Rwanda Road Signs: Priority, Danger & Prohibitory Markings',
      rw: 'Gushyira mu byiciro ibyapa 64 by\'umuhanda mu Rwanda: Iby\'integuza, iby\'ubutware n\'ibibuzwa',
    },
    summary: {
      en: 'Comprehensive visual guide explaining triangular danger signs, octagonal stop signs, and continuous white line markings according to current traffic statutes.',
      rw: 'Igitabo cy\'amashusho gisobanura ibyapa by\'amapembe atatu, ibyapa byo guhagarara (STOP) n\'umurongo umwe wera udacagaguye.',
    },
    content: {
      en: `A proper understanding of road signage is one of the highest-yield sections of the driving theory examination. Sifo Drive has published a standardized taxonomy covering all 64 official traffic signs referenced in Part 4 of Presidential Order No. 85/01.

Sign Categories & Exam Rules:
1. Danger Warning Signs (A Series): Equilateral triangles with a red border and white or yellow ground. Placed 150m-200m before the hazard outside built-up areas, and 50m within towns.
2. Priority Signs (B Series): Inverted triangles (Give Way), Octagonal STOP signs, and Yellow Diamond Priority Road indicators that mandate right-of-way hierarchies.
3. Prohibitory Signs (C Series): Circular with red borders, forbidding specific vehicle types, turns, or U-turns.
4. Mandatory Directional Signs (D Series): Circular blue signs instructing drivers on compulsory routes.`,
      rw: `Gusobanukirwa ibyapa by'umuhanda n'amashusho yabyo ni ingenzi cyane mu gutsinda ikizamini cy'amategeko. Sifo Drive yateguye ibisobanuro birambuye by'ibyapa 64 byose biteganywa n'Iteka rya Perezida No 85/01.

Ibyiciro by'Ibyapa:
1. Ibyapa by'Integuza y'Ibyago (A): Bifite ishusho ya mpandeshatu ifite urubavu rutukura. Bishyirwa muri metero 150 kugeza kuri 200 mbere y'ahateje ibyago hanze y'imijyi, no muri metero 50 mu mijyi.
2. Ibyapa by'Ubutware (B): Birimo icyapa cya STOP (mpande-umunani gitukura) n'icyapa cyo guha inzira abandi (Give Way).
3. Ibyapa Bibuza (C): Bifite ishusho y'uruziga ruriho umurongo utukura, bibuza umuvuduko, gukata, cyangwa ibinyabiziga bimwe kwinjira.
4. Ibyapa Bitegeka (D): Bifite ishusho y'uruziga rw'ubururu, bitegeka icyerekezo ubutegamiye ku mahitamo.`
    },
    date: '2026-10-05',
    readTime: '6 min read',
    isFeatured: false,
    isPublished: true,
    author: 'Curriculum & Pedagogy Committee',
  },
  {
    id: 'news-6',
    category: 'notices',
    badge: { en: 'Exam Advisory', rw: 'Inama ku bizamini' },
    title: {
      en: 'Top 5 Most Common Mistakes Made by Provisional Exam Candidates and How to Avoid Them',
      rw: 'Amakosa 5 akunze gukorwa cyane mu kizamini cy\'agateganyo n\'uburyo bwo kuyirinda',
    },
    summary: {
      en: 'Detailed statistical review of the trickiest questions: right-of-way at roundabouts, tramway tracks, towing regulations, and vehicle illumination.',
      rw: 'Ubushakashatsi ku bibazo bikunze kuremereza abakora ikizamini: ubutware mu ma-rond-point, gukurura ibinyabiziga, n\'amatara y\'ikinyabiziga mu ijoro.',
    },
    content: {
      en: `Analysis of over 20,000 simulated mock tests conducted on the Sifo Drive examination runner reveals persistent errors among candidates. Here are the top 5 areas requiring rigorous review:

1. Roundabout Right-of-Way (Article 14): Vehicles already circulating within a roundabout always maintain absolute priority over vehicles entering, unless specific signals indicate otherwise.
2. Towing Broken-Down Vehicles (Article 47): Tow bars must not exceed 5 meters, and towed vehicles must display hazard illumination or an emergency warning triangle in low visibility.
3. Light Signalling Requirements: Confusing position lamps (amatara yo kubisikana) with dipped headlights (amatara y'urugendo) remains the single most common error.
4. Pedestrian Crossing Zones: Drivers must yield to pedestrians who have stepped onto the zebra crossing or who have clearly indicated an intention to cross.
5. Permissible Tire Tread Depths: The minimum statutory tread depth across the entire circumference of passenger vehicle tires is 1.6 millimeters.`,
      rw: `Isesengura ryakozwe ku bizamini birenze 20,000 byakorewe kuri Sifo Drive ryagaragaje amakosa 5 akunze gukorwa kenshi:

1. Ubutware muri Rond-point (Ingingo ya 14): Ikinyabiziga kigeze muri rond-point gifite ubutware bwo gukomeza mbere y'ikinjiye, keretse iyo hari ikimenyetso kibitegeka ukundi.
2. Gukurura Ibinyabiziga byagize Impanuka (Ingingo ya 47): Umurunga cyangwa igiti gikurura ntibigomba kurenga metero 5, kandi ikinyabiziga gikuruwe kigomba kugaragaza amatara y'integuza.
3. Gutandukanya Amatara: Kwitiranya amatara yo kubisikana (codes) n'amatara yo kumurika kure (phares) biracyari ikosa rikomeye ku bakora ikizamini.
4. Ahambukira Abanyamaguru (Zebra Crossing): Umushoferi agomba guhagarara akareka umunyamaguru wamaze gukandagira mu muhanda agambiriye kwambuka akabanza akagenda.
5. Imiterere y'Ipine (Tire Depth): Ubujyakuzimu bw'imisaraba y'ipine ntibugomba kuba munsi ya milimetero 1.6 ku binyabiziga bitwara abagenzi.`
    },
    date: '2026-09-28',
    readTime: '5 min read',
    isFeatured: false,
    isPublished: true,
    author: 'Senior Training Master & Exam Specialist',
  },
];

export const DEFAULT_PUBLIC_NEWSROOM: PublicNewsroomConfig = {
  heroBadge: { en: 'NEWSROOM', rw: 'AMAKURU' },
  heroTitle: { en: 'Traffic Law & Official Updates', rw: "Amakuru n'Amatangazo" },
  heroSubtitle: {
    en: 'Official updates on traffic regulations, police exams, and road safety.',
    rw: "Amakuru mashya ku mategeko y'umuhanda, ibizamini bya Polisi n'umutekano.",
  },
  newsletterEnabled: true,
  newsletterTitle: {
    en: 'Get Exam & Traffic Law Alerts',
    rw: 'Akira Amatangazo ku Imeri Yawe',
  },
  newsletterSubtitle: {
    en: 'Instant email updates when new exam dates or regulations are published.',
    rw: "Menya ako kanya igihe hatangajwe amatariki mashya y'ibizamini cyangwa amategeko.",
  },
  newsletterPlaceholder: {
    en: 'Enter your email...',
    rw: 'Injiza imeri yawe...',
  },
  newsletterButtonText: {
    en: 'Subscribe',
    rw: 'Iyandikishe',
  },
  newsletterSuccessText: {
    en: 'Subscribed successfully.',
    rw: 'Imeri yawe yanditswe neza.',
  },
  categories: DEFAULT_NEWSROOM_CATEGORIES,
  articles: DEFAULT_NEWSROOM_ARTICLES,
};

export const ALL_AGENT_FORM_FIELD_KEYS: AgentApplicationFieldKey[] = [
  'fullName',
  'phone',
  'email',
  'nationalId',
  'businessName',
  'district',
  'sector',
  'notes',
];

export const ALL_INSTITUTION_FORM_FIELD_KEYS: InstitutionRegistrationFieldKey[] = [
  'institutionName',
  'contactPerson',
  'phone',
  'email',
  'institutionType',
  'studentVolume',
  'notes',
];

export const DEFAULT_PARTNER_TYPES: PartnerTypeItem[] = [
  {
    id: 'driving_schools',
    icon: 'building',
    color: '#0284c7',
    badge: 'Driving Schools',
    badgeRw: 'Amashuri yo Gutwara',
    title: 'Licensed Driving Academies',
    titleRw: 'Amashuri yo Gutwara Ibinyabiziga (Auto-Écoles)',
    desc: 'Elevate your school’s pass rate to 98% with turnkey digital LMS, standardized police mock tests, real-time student tracking, and automated progress reports.',
    descRw: 'Guhuza ishuri ryawe n\'ikoranabuhanga rya Sifo Drive rigufasha kwigisha abanyeshuri amategeko 161, gukoresha ibizamini bya Polisi, no kongera umubare w\'abatsinda kugera kuri 98%.',
    benefits: [
      'Dedicated School Admin Dashboard with multi-branch management',
      '400+ police mock exam bank with visual road diagrams',
      'Wholesale volume credit pricing for student cohorts',
      'Featured placement on Sifo Drive public academy directory',
    ],
    benefitsRw: [
      'Uburyo bw\'ishuri (School Admin Dashboard) bwo gukurikirana abanyeshuri bose',
      'Ibizamini 400+ bya Polisi bikorwa mu Kinyarwanda no mu Gifaransa',
      'Kugabanyirizwa ibiciro bya sisitemu ku banyeshuri benshi (Bulk rates)',
      'Kwamamazwa ku rubuga rwa Sifo Drive rukoreshwa n\'ibihumbi by\'abanyarwanda',
    ],
  },
  {
    id: 'certified_instructors',
    icon: 'users',
    color: '#059669',
    badge: 'Certified Instructors',
    badgeRw: 'Abarimu b\'Umwuga',
    title: 'Independent Driving Instructors',
    titleRw: 'Abarimu Bigenga b\'Umwuga (Instructors)',
    desc: 'Monetize your instructional expertise by receiving direct student referrals, private VIP lesson bookings, and test-day candidate dispatch.',
    descRw: 'Kwinjiza amafaranga menshi no guhabwa abanyeshuri bakeneye kwigishwa gutwara imodoka aho batuye (VIP Tutor Dispatch) no kubaherekeza ku kibuga cy\'ikizamini.',
    benefits: [
      'Guaranteed candidate dispatch across Kigali districts',
      'Digital session logging with GPS route verification',
      'Regular pedagogy bootcamps and first-aid certification',
      'Instructor liability protection and operational support',
    ],
    benefitsRw: [
      'Guhabwa abanyeshuri biteguye kwishyura mu gace utuyemo muri Kigali',
      'Gukoresha porogaramu yacu mu gupima intambwe y\'umunyeshuri (GPS log)',
      'Amahugurwa ahoraho ku myigishirize igezweho n\'ubutabazi bw\'ibanze',
      'Ubwishingizi n\'ubufasha bwa tekiniki mu mikorere ya buri munsi',
    ],
  },
  {
    id: 'corporate_fleets',
    icon: 'car',
    color: '#d97706',
    badge: 'Corporate Fleets',
    badgeRw: 'Ibigo n\'Imodoka z\'Akazi',
    title: 'Corporate Fleets & Transport Operators',
    titleRw: 'Ibigo By\'Ubucuruzi & Imishinga (Corporate Fleets)',
    desc: 'Protect your enterprise assets and brand reputation with rigorous driver safety screening, defensive driving workshops, and periodic risk audits.',
    descRw: 'Gutoza abashoferi b\'ikigo cyawe kugira imyitwarire itekanye mu muhanda, kugabanya impanuka, no kubungabunga ibinyabiziga (Eco-driving).',
    benefits: [
      'Pre-hire driver skills auditing and reaction profiling',
      'Tailored defensive driving and heavy downpour safety workshops',
      'Eco-driving protocols to minimize fuel consumption & vehicle wear',
      'Official institutional Safety Compliance Certificate for insurers',
    ],
    benefitsRw: [
      'Gupima ubumenyi n\'imyitwarire y\'abashoferi mbere yo kubaha akazi',
      'Amahugurwa yo kwirinda impanuka no gutwara mu muhanda mugari nijoro',
      'Kugabanya ikoreshwa rya peteroli n\'amavuta binyuze muri Eco-driving',
      'Raporo y\'umutekano (Safety Audit Certificate) yemewe n\'ibigo by\'ubwishingizi',
    ],
  },
  {
    id: 'fintech_insurance',
    icon: 'credit_card',
    color: '#7c3aed',
    badge: 'FinTech & Insurance',
    badgeRw: 'Banki & Ubwishingizi',
    title: 'Financial, Banking & Insurance Partners',
    titleRw: 'Ibigo by\'Imari & Ubwishingizi (FinTech & Insurers)',
    desc: 'Integrate seamless tuition installment micro-financing, digital MoMo/Card payments, and specialized test-day driver insurance products.',
    descRw: 'Gufasha abanyeshuri kubona inguzanyo zo kwiga gutwara, kwishyura byoroshye na MoMo/Airtel Money, no gutanga ubwishingizi bw\'ikizamini.',
    benefits: [
      'Native checkout integration for mobile money and banking apps',
      'Driver education installment micro-loans tailored for youth',
      'Direct access to over 15,000+ new license seekers annually',
      'Actuarially proven lower claim ratios among Sifo-certified drivers',
    ],
    benefitsRw: [
      'Kwinjiza serivisi zanyu z\'imari mu buryo bwo kwishyura bwa Sifo Drive',
      'Gutanga inguzanyo ntoya zo kwiga gutwara (Student Tuition Financing)',
      'Gukorana n\'isoko ry\'abanyeshuri bashya barenga 15,000 buri mwaka',
      'Kugabanya ingaruka z\'impanuka ku banyamuryango banyu bahawe perimi',
    ],
  },
];

export const DEFAULT_PUBLIC_PARTNER_WITH_US: PublicPartnerWithUsConfig = {
  heroBadge: 'STRATEGIC PARTNERSHIP ECOSYSTEM',
  heroBadgeRw: 'UBUFATANYE BURAMBYE',
  heroTitle: 'Partner with Sifo Drive to Modernize',
  heroTitleRw: 'Fatanya na Sifo Drive Kwagura',
  heroHighlight: 'Road Safety in Rwanda',
  heroHighlightRw: 'Umutekano wo mu Muhanda',
  heroSubtitle: 'Whether you represent a driving school, an accredited tutor, an enterprise fleet director, or a financial institution — collaborate with Rwanda’s premier road safety technology platform.',
  heroSubtitleRw: 'Waba uhagarariye ishuri ryo gutwara ibinyabiziga, uri umwarimu w\'umwuga, ukuriye imodoka z\'akazi mu kigo, cyangwa uhagarariye ikigo cy\'imari — dufatanye kubaka u Rwanda rufite abashoferi bazi amategeko kandi batekanye.',
  heroBtnText: 'Apply for Partnership',
  heroBtnTextRw: 'Tanga Ubusabe bwo Gufatanya',
  typesTitle: 'Types of Partnership',
  typesTitleRw: 'Ubwoko bw\'Ubufatanye Dutanga',
  typesSubtitle: 'Explore the different partnership pathways that fit your institutional or professional profile.',
  typesSubtitleRw: 'Twakira amashuri yo gutwara ibinyabiziga, abarimu bigenga, ibigo bifite imodoka n\'inzego z\'imari.',
  partnershipTypes: DEFAULT_PARTNER_TYPES,
  agentFormEnabled: true,
  agentFormFields: ALL_AGENT_FORM_FIELD_KEYS,
  institutionFormEnabled: true,
  institutionFormFields: ALL_INSTITUTION_FORM_FIELD_KEYS,
};

export const DEFAULT_PLATFORM_CONFIG: PlatformEnvironmentConfig = {
  maintenanceMode: false,
  maintenanceMessage: 'Sifo Drive is currently performing scheduled system upgrades. Regular services will resume shortly.',
  maintenanceMessageKinyarwanda: 'Sifo Drive iri gukora ivugurura rya sisitemu ryo kwagura serivisi. Serivisi zisanzwe zirasubukurwa mu mwanya muto.',
  readOnlyMode: false,
  sandboxSimulation: false,
  debugTelemetry: true,
  strictDeviceLockdown: true,
  aiProctoringStrictness: 'MODERATE',
  rateLimitingTier: 'STANDARD',
  betaTestingCohortPercentage: 25,

  // Public Sub-section Settings
  allowPublicGuestCheckout: true,
  publicCatalogVisible: true,
  publicSelfRegistration: true,
  publicSignsFreeAccess: true,
  guestTrialExamCount: 2,
  captchaOnGuestCheckout: false,
  publicBackground: DEFAULT_PUBLIC_BACKGROUND,
  publicNavTabs: DEFAULT_PUBLIC_NAV_TABS,
  publicAboutUs: DEFAULT_PUBLIC_ABOUT_US,
  publicContact: DEFAULT_PUBLIC_CONTACT,
  publicLegal: DEFAULT_PUBLIC_LEGAL,
  publicStats: DEFAULT_PUBLIC_STATS,
  publicAgentServices: DEFAULT_PUBLIC_AGENT_SERVICES,
  publicSchoolProgram: DEFAULT_PUBLIC_SCHOOL_PROGRAM,
  publicNewsroom: DEFAULT_PUBLIC_NEWSROOM,
  publicPartnerWithUs: DEFAULT_PUBLIC_PARTNER_WITH_US,

  // Student Sub-section Settings
  studentAudioNarration: true,
  studentInstantFeedback: false,
  studentOfflinePwaMode: true,
  studentRetakeCooldownMinutes: 15,
  studentPassingScorePercent: 80,

  // Tutor Sub-section Settings
  tutorLiveClassWebRtc: true,
  tutorQrAttendanceScan: true,
  tutorGpsRouteTracking: true,
  tutorDirectMessaging: true,
  tutorAutoDispatch: true,

  // Admin Sub-section Settings
  adminTwoFactorRequired: false,
  adminAuditLogRetentionDays: 90,
  adminConcurrentSessionLimit: 2,

  // General Sub-section Settings
  defaultLanguage: 'rw',
  smsGatewayEnabled: true,
};

export const DEFAULT_FEATURE_FLAGS: PlatformFeatureFlag[] = [
  {
    id: 'exam_fullscreen_lockdown',
    name: 'Fullscreen & Anti-Cheating Exam Lockdown',
    nameKinyarwanda: 'Gufunga ikizamini muri Ecran Yuzuye no kubuza gushukana',
    category: 'examinations',
    scope: 'student',
    description: 'Enforces fullscreen browser mode during practice and official exams. Automatically flags and limits tab switches.',
    descriptionKinyarwanda: 'Gutegeka gukorera ikizamini muri ecran yuzuye no kubuza gufungura andi mafishi mu gihe cyo gukora ikizamini.',
    isEnabled: true,
    status: 'STABLE',
    targetAudience: 'ALL',
    riskLevel: 'LOW',
    version: 'v2.4.0',
    lastToggledAt: '2026-10-23T08:00:00Z',
    toggledBy: 'System Administrator',
  },
  {
    id: 'ai_automated_proctoring',
    name: 'AI Automated Proctoring & Face Liveness',
    nameKinyarwanda: 'Ikoranabuhanga rya AI rigenzura isura n’umwirondoro w’ukora ikizamini',
    category: 'examinations',
    scope: 'student',
    description: 'Runs real-time webcam face tracking and periodic snapshot telemetry to guarantee the identity of the examination candidate.',
    descriptionKinyarwanda: 'Kugenzura isura y’umukandida mu gihe akora ikizamini hifashishijwe kamera ya mudasobwa.',
    isEnabled: true,
    status: 'BETA',
    targetAudience: 'ALL',
    riskLevel: 'MEDIUM',
    version: 'v2.6.0-beta',
    lastToggledAt: '2026-10-23T08:00:00Z',
    toggledBy: 'System Administrator',
  },
  {
    id: 'exam_audio_readout',
    name: 'Multilingual Audio Question Readout (Accessibility)',
    nameKinyarwanda: 'Gusoma ibibazo mu majwi mu Kinyarwanda no mu Gifaransa',
    category: 'examinations',
    scope: 'student',
    description: 'Provides native voice narration of questions and answers in Kinyarwanda and French for non-literate candidates.',
    descriptionKinyarwanda: 'Gutega amatwi ibibazo n’ibisubizo bisomwa mu majwi meza ku batabasha gusoma neza.',
    isEnabled: true,
    status: 'BETA',
    targetAudience: 'BETA_TESTERS',
    riskLevel: 'LOW',
    version: 'v2.5.2',
    lastToggledAt: '2026-10-22T19:00:00Z',
    toggledBy: 'System Administrator',
  },
  {
    id: 'exam_adaptive_irt',
    name: 'Adaptive Exam Question Difficulty (IRT Scoring Engine)',
    nameKinyarwanda: 'Kugena ubukana bw’ibibazo hagendewe ku bushobozi bw’umunyeshuri (IRT)',
    category: 'experimental',
    scope: 'student',
    description: 'Dynamically selects next questions based on candidate response patterns using Item Response Theory psychometrics.',
    descriptionKinyarwanda: 'Guhindura urwego rw’ibibazo bikurikira hagendewe ku buryo umukandida asubiza ibibazo bibanza.',
    isEnabled: false,
    status: 'ALPHA',
    targetAudience: 'STAFF_ONLY',
    riskLevel: 'HIGH',
    version: 'v3.0.0-alpha',
    lastToggledAt: '2026-10-20T12:00:00Z',
    toggledBy: 'Lead Architect',
  },
  {
    id: 'momo_automated_webhooks',
    name: 'Instant MTN MoMo & Airtel Money Webhooks',
    nameKinyarwanda: 'Kwakira no kwemeza ubwishyu bwa MoMo ako kanya',
    category: 'payments',
    scope: 'public',
    description: 'Instant auto-credit reconciliation when candidates pay for exam packages via Mobile Money USSD push.',
    descriptionKinyarwanda: 'Kongera ibizamini ako kanya mu gihe umunyeshuri amaze kwishyura akoresheje MTN MoMo cyangwa Airtel.',
    isEnabled: true,
    status: 'STABLE',
    targetAudience: 'ALL',
    riskLevel: 'LOW',
    version: 'v2.1.0',
    lastToggledAt: '2026-10-21T10:00:00Z',
    toggledBy: 'System Administrator',
  },
  {
    id: 'guest_one_click_checkout',
    name: 'Guest Pay-As-You-Go Public Checkout',
    nameKinyarwanda: 'Kugura ibizamini byihuse ku bashyitsi badafite konti',
    category: 'payments',
    scope: 'public',
    description: 'Allows unregistered candidates to purchase practice exam bundles with just their Rwandan phone number.',
    descriptionKinyarwanda: 'Kwemerera abantu bose kugura no gukora ibizamini batiriwe bafungura konti yuzuye.',
    isEnabled: true,
    status: 'STABLE',
    targetAudience: 'ALL',
    riskLevel: 'LOW',
    version: 'v2.2.0',
    lastToggledAt: '2026-10-22T14:00:00Z',
    toggledBy: 'System Administrator',
  },
  {
    id: 'webrtc_virtual_classroom',
    name: 'Live Interactive Virtual Classrooms (WebRTC)',
    nameKinyarwanda: 'Ibyumba by’amashuri imbona-nkubone ku murongo (WebRTC)',
    category: 'lms',
    scope: 'tutors',
    description: 'Interactive high-definition live video lectures, whiteboard sharing, and attendance tracking for driving theory classes.',
    descriptionKinyarwanda: 'Gukurikira amasomo y’amategeko y’umuhanda muri videwo imbona-nkubone n’abigisha.',
    isEnabled: true,
    status: 'STABLE',
    targetAudience: 'ALL',
    riskLevel: 'MEDIUM',
    version: 'v2.3.1',
    lastToggledAt: '2026-10-21T16:00:00Z',
    toggledBy: 'System Administrator',
  },
  {
    id: 'ai_traffic_sign_vision',
    name: 'AI Traffic Sign Camera Scanner (Vision Model)',
    nameKinyarwanda: 'Gufata ifoto y’icyapa cyo ku muhanda AI ikagisobanura',
    category: 'experimental',
    scope: 'student',
    description: 'Pre-release feature enabling students to photograph any road sign with their phone camera for instant AI explanation and quiz questions.',
    descriptionKinyarwanda: 'Gufotora icyapa cyo ku muhanda telefone igahita isobanura icyo gisobanura n’amategeko akigenga.',
    isEnabled: true,
    status: 'BETA',
    targetAudience: 'BETA_TESTERS',
    riskLevel: 'LOW',
    version: 'v2.7.0-beta',
    lastToggledAt: '2026-10-23T06:00:00Z',
    toggledBy: 'System Administrator',
  },
  {
    id: 'biometric_nida_verification',
    name: 'Rwanda National ID (NIDA) Digital Verification',
    nameKinyarwanda: 'Guhuza n’ikigo cy’indangamuntu NIDA mu kwemeza umwirondoro',
    category: 'security',
    scope: 'admins',
    description: 'Validates candidate national ID numbers against official identity records before issuing completion certificates.',
    descriptionKinyarwanda: 'Kugenzura nimero y’indangamuntu mbere yo gutanga icyemezo cyo gusoza amasomo.',
    isEnabled: false,
    status: 'ALPHA',
    targetAudience: 'STAFF_ONLY',
    riskLevel: 'HIGH',
    version: 'v1.0.0-rc1',
    lastToggledAt: '2026-10-18T09:00:00Z',
    toggledBy: 'Security Lead',
  },
  {
    id: 'anti_ddos_rate_limiting',
    name: 'Dynamic IP & Phone Rate Limiter Shield',
    nameKinyarwanda: 'Kwirinda ibitero no guhagarika ubutumwa bwinshi budasanzwe',
    category: 'security',
    scope: 'public',
    description: 'Protects MoMo payment requests and SMS OTP endpoints against spamming and brute-force abuse.',
    descriptionKinyarwanda: 'Gukumira abashobora kohereza ubutumwa bwinshi kuri seriveri mu buryo butemewe.',
    isEnabled: true,
    status: 'STABLE',
    targetAudience: 'ALL',
    riskLevel: 'LOW',
    version: 'v2.4.2',
    lastToggledAt: '2026-10-22T08:00:00Z',
    toggledBy: 'System Administrator',
  },
  {
    id: 'fleet_gps_telemetry',
    name: 'Live Training Fleet GPS & OBD-II Telematics',
    nameKinyarwanda: 'Gukurikirana imodoka z’ishuri ziri mu muhanda kuri GPS',
    category: 'core',
    scope: 'tutors',
    description: 'Real-time vehicle location and speed monitoring during practical in-car driving lessons in Kigali.',
    descriptionKinyarwanda: 'Kureba aho imodoka z’ishuri ziherereye mu gihe abanyeshuri bari kwiga gutwara.',
    isEnabled: true,
    status: 'STABLE',
    targetAudience: 'ALL',
    riskLevel: 'LOW',
    version: 'v1.8.0',
    lastToggledAt: '2026-10-19T11:00:00Z',
    toggledBy: 'Operations Lead',
  },
  {
    id: 'crypto_usdt_checkout',
    name: 'Web3 USDT Micro-Payments for Regional Candidates',
    nameKinyarwanda: 'Kwishyura ukoresheje amadolari ya Crypto (USDT)',
    category: 'experimental',
    scope: 'admins',
    description: 'Pre-release checkout adapter allowing regional candidates outside Rwanda to pay with stablecoins.',
    descriptionKinyarwanda: 'Kwemerera abantu baturutse mu bindi bihugu kwishyura ibizamini bakoresheje Crypto.',
    isEnabled: false,
    status: 'EXPERIMENTAL',
    targetAudience: 'DISABLED',
    riskLevel: 'HIGH',
    version: 'v0.9.0-dev',
    lastToggledAt: '2026-10-15T15:00:00Z',
    toggledBy: 'Fintech Specialist',
  },
];

export const useAdminSettingsData = () => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<SettingsTab>('platform');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const isFirstRenderRef = useRef<boolean>(true);
  const isServerSyncingRef = useRef<boolean>(false);

  // 0. Platform Settings & Feature Flags (with shared memory + sanitized localStorage hydration)
  const [platformConfig, setPlatformConfig] = useState<PlatformEnvironmentConfig>(() => {
    const parsed = getPlatformConfigSnapshot();
    const rawTabs = parsed.publicNavTabs;
    const navTabs = Array.isArray(rawTabs)
      ? DEFAULT_PUBLIC_NAV_TABS.map((def) => {
          const existing = rawTabs.find((t) => t.id === def.id);
          return existing ? { ...def, ...existing } : def;
        })
      : DEFAULT_PUBLIC_NAV_TABS;

    return {
      ...DEFAULT_PLATFORM_CONFIG,
      ...parsed,
      publicNavTabs: navTabs,
      publicBackground: {
        ...DEFAULT_PUBLIC_BACKGROUND,
        ...(parsed.publicBackground || {}),
        imageDataUrl: (parsed.publicBackground?.imageDataUrl && parsed.publicBackground.imageDataUrl.trim() !== '')
          ? parsed.publicBackground.imageDataUrl
          : DEFAULT_PUBLIC_BG_URL,
        imageFileName: parsed.publicBackground?.imageFileName || 'Highway Landscape (Default)',
      },
      publicAboutUs: {
        ...DEFAULT_PUBLIC_ABOUT_US,
        ...(parsed.publicAboutUs || {}),
      },
      publicContact: {
        ...DEFAULT_PUBLIC_CONTACT,
        ...(parsed.publicContact || {}),
      },
      publicLegal: {
        ...DEFAULT_PUBLIC_LEGAL,
        ...(parsed.publicLegal || {}),
      },
      publicNewsroom: {
        ...DEFAULT_PUBLIC_NEWSROOM,
        ...(parsed.publicNewsroom || {}),
        articles: (parsed.publicNewsroom?.articles && Array.isArray(parsed.publicNewsroom.articles) && parsed.publicNewsroom.articles.length > 0)
          ? parsed.publicNewsroom.articles
          : DEFAULT_NEWSROOM_ARTICLES,
      },
    };
  });

  const [featureFlags, setFeatureFlags] = useState<PlatformFeatureFlag[]>(() => {
    try {
      const stored = localStorage.getItem('sifo_admin_settings_feature_flags');
      if (stored) return JSON.parse(stored);
    } catch {}
    return DEFAULT_FEATURE_FLAGS;
  });

  // Fetch shared platform configuration from server on mount so changes are unified
  useEffect(() => {
    let mounted = true;
    ensurePlatformConfigLoaded().then((serverData) => {
      if (!mounted || !serverData) return;
      isServerSyncingRef.current = true;
      setPlatformConfig((prev) => {
        const resolvedNavTabs = Array.isArray(serverData.publicNavTabs) && serverData.publicNavTabs.length > 0
          ? serverData.publicNavTabs
          : (prev.publicNavTabs || DEFAULT_PUBLIC_NAV_TABS);

        return {
          ...prev,
          ...serverData,
          publicNavTabs: resolvedNavTabs,
          publicBackground: {
            ...DEFAULT_PUBLIC_BACKGROUND,
            ...(serverData.publicBackground || {}),
          },
          publicAboutUs: {
            ...DEFAULT_PUBLIC_ABOUT_US,
            ...(serverData.publicAboutUs || {}),
          },
          publicContact: {
            ...DEFAULT_PUBLIC_CONTACT,
            ...(serverData.publicContact || {}),
          },
          publicLegal: {
            ...DEFAULT_PUBLIC_LEGAL,
            ...(serverData.publicLegal || {}),
          },
          publicNewsroom: {
            ...DEFAULT_PUBLIC_NEWSROOM,
            ...(serverData.publicNewsroom || {}),
            articles: (serverData.publicNewsroom?.articles && Array.isArray(serverData.publicNewsroom.articles) && serverData.publicNewsroom.articles.length > 0)
              ? serverData.publicNewsroom.articles
              : (prev.publicNewsroom?.articles || DEFAULT_NEWSROOM_ARTICLES),
          },
        };
      });
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Auto-save & real-time broadcast platform configuration changes when modified by Admin
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    if (isServerSyncingRef.current) {
      isServerSyncingRef.current = false;
      return;
    }
    try {
      persistPlatformConfigToLocal(platformConfig);
      window.dispatchEvent(new CustomEvent('sifo_platform_config_updated', { detail: platformConfig }));
      fetch('/platform-settings-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(platformConfig),
      }).catch(() => {});
    } catch (e) {
      console.warn('Failed to auto-save platformConfig', e);
    }
  }, [platformConfig]);

  useEffect(() => {
    try {
      localStorage.setItem('sifo_admin_settings_feature_flags', JSON.stringify(featureFlags));
      window.dispatchEvent(new CustomEvent('sifo_feature_flags_updated', { detail: featureFlags }));
    } catch (e) {
      console.warn('Failed to auto-save featureFlags', e);
    }
  }, [featureFlags]);

  const handleResetPlatformDefaults = () => {
    setPlatformConfig(DEFAULT_PLATFORM_CONFIG);
    setFeatureFlags(DEFAULT_FEATURE_FLAGS);
    localStorage.removeItem('sifo_admin_settings_platform_config');
    localStorage.removeItem('sifo_admin_settings_feature_flags');
    window.dispatchEvent(new CustomEvent('sifo_platform_config_updated', { detail: DEFAULT_PLATFORM_CONFIG }));
    showToast('Platform settings reset to default state', 'info');
  };

  // 1. Pricing & Fee Schedule (with localStorage hydration fallback)
  const [pricing, setPricing] = useState<PricingSettings>(() => {
    try {
      const stored = localStorage.getItem('sifo_admin_settings_pricing');
      if (stored) return JSON.parse(stored);
    } catch {}
    return {
      fullTuitionCourse: 120000,
      theoryOnlyCourse: 45000,
      practicalLessonPerHour: 12000,
      examCarRental: 25000,
      policeMockExamSitting: 2000,
      certificateVerificationFee: 10000,
      expressCertProcessing: 5000,
      corporatePerDriver: 250000,
      fleetDefensiveWorkshop: 650000,
      commercialHeavyVehicleCourse: 180000,
      weekendHolidaySurcharge: 3000,
      lateCancellationPenalty: 5000,
    };
  });

  // Guest & Free Trial Settings with Automatic Bundle Discounts
  const [guestTrialConfig, setGuestTrialConfig] = useState<GuestTrialConfig>(() => {
    try {
      const stored = localStorage.getItem('sifo_admin_settings_guest_trials');
      if (stored) return JSON.parse(stored);
    } catch {}
    return {
      freeTrialExamsOnSignup: 1,
      singleExamPrice: 500,
      tier1Threshold: 5,
      tier1DiscountPercent: 5,
      tier2Threshold: 10,
      tier2DiscountPercent: 10,
      allowGuestPayAsYouGo: true,
      creditsNeverExpire: true,
    };
  });

  // Interactive bundle stepper state
  const [bundleCount, setBundleCount] = useState<number>(6);

  // Dynamic automatic calculation for Single & Multi-Exam bundles
  const calculateBundlePrice = (count: number, unitPrice: number = guestTrialConfig.singleExamPrice) => {
    const safeCount = Math.max(1, count);
    const rawTotal = safeCount * unitPrice;
    let discountPercent = 0;
    if (safeCount > guestTrialConfig.tier2Threshold) {
      discountPercent = guestTrialConfig.tier2DiscountPercent;
    } else if (safeCount > guestTrialConfig.tier1Threshold) {
      discountPercent = guestTrialConfig.tier1DiscountPercent;
    }
    const discountAmount = Math.round((rawTotal * discountPercent) / 100);
    const finalTotal = rawTotal - discountAmount;
    const unitEffective = Math.round(finalTotal / safeCount);
    return { count: safeCount, rawTotal, discountPercent, discountAmount, finalTotal, unitEffective };
  };

  // 2. Subscription Plans
  const [plans, setPlans] = useState<SubscriptionPlan[]>(() => {
    try {
      const stored = localStorage.getItem('sifo_admin_settings_plans');
      if (stored) return JSON.parse(stored);
    } catch {}
    return [
      {
        id: 'plan_single_exam',
        name: 'Single & Multi-Exam Pass',
        category: 'Guest / Pay-As-You-Go',
        price: 500,
        interval: 'Per Exam Sitting',
        badge: '1 Free Trial Included',
        features: [
          '1 Free Trial Exam automatically granted upon registration',
          'Flexible bundle: use + and - to select any number of exams',
          'Buy > 5 exams: 5% automatic volume discount applied',
          'Buy > 10 exams: 10% automatic volume discount applied',
          'Official 20-question Rwanda Police timed simulation',
          'Exam credits never expire — practice at your own pace',
        ],
        isActive: true,
      },
      {
        id: 'plan_express_24h',
        name: '24-Hour Express Pass',
        category: 'Practice Quiz Bank',
        price: 1000,
        interval: '24 Hours',
        badge: 'Quick Prep',
        features: [
          'Unlimited access to all 400+ Kinyarwanda questions',
          'Official Police mock test simulation timer',
          'Instant answers with official law explanations',
          'Mobile-friendly practice anywhere',
        ],
        isActive: true,
      },
      {
        id: 'plan_weekly_pass',
        name: 'Weekly Student Pass',
        category: 'Practice & Flashcards',
        price: 4000,
        interval: '7 Days',
        badge: 'Popular',
        features: [
          'Full question bank with road sign recognition',
          'Category-by-category weak spots breakdown',
          'Pass readiness predictor score',
          'Priority mobile support in Kinyarwanda',
        ],
        isActive: true,
      },
      {
        id: 'plan_monthly_mastery',
        name: 'Full Course Theory Pass',
        category: 'Curriculum & Live Replays',
        price: 15000,
        interval: '30 Days',
        badge: 'Best Value',
        features: [
          'Complete multimedia video lesson catalog',
          'Live virtual theory classroom replays',
          'Unlimited practice exam sittings',
          'Official certificate eligibility upon completion',
        ],
        isActive: true,
      },
      {
        id: 'plan_enterprise_fleet',
        name: 'Corporate Fleet Safety Tier',
        category: 'Enterprise Training',
        price: 85000,
        interval: 'Per Month / 10 Drivers',
        badge: 'Enterprise',
        features: [
          'Admin dashboard for fleet training management',
          'Defensive driving & safety audit modules',
          'Driver pass certification tracking',
          'Quarterly compliance reports for RDB/Police',
        ],
        isActive: true,
      },
    ];
  });

  // 3. School Booking & Operational Rules
  const [rules, setRules] = useState<OperationalRules>(() => {
    try {
      const stored = localStorage.getItem('sifo_admin_settings_rules');
      if (stored) return JSON.parse(stored);
    } catch {}
    return {
      maxLessonsPerWeek: 3,
      minAdvanceBookingHours: 12,
      cancellationCutoffHours: 6,
      maxConcurrentBookings: 2,
      lessonDurationMinutes: 60,
      openingTime: '07:30',
      closingTime: '18:30',
      maxInstructorHoursPerDay: 7,
      allowTransmissionChoice: true,
      openOnSaturdays: true,
      openOnSundays: false,
    };
  });

  // 4. Notifications & SMS Alerts
  const [notifications, setNotifications] = useState<NotificationSettings>(() => {
    try {
      const stored = localStorage.getItem('sifo_admin_settings_notifs');
      if (stored) return JSON.parse(stored);
    } catch {}
    return {
      smsLessonReminderHoursBefore: 2,
      sendPaymentReceiptSms: true,
      sendExamScheduleSms: true,
      sendCertificateReadySms: true,
      dailyInstructorScheduleSms: true,
      alertAdminLowAttendance: true,
      lowAttendanceThreshold: 60,
    };
  });

  // 5. Academy Profile
  const [academy, setAcademy] = useState<AcademyProfile>(() => {
    try {
      const stored = localStorage.getItem('sifo_admin_settings_academy');
      if (stored) return JSON.parse(stored);
    } catch {}
    return {
      name: 'Sifo Drive Academy Rwanda',
      licenseNumber: 'RDB-DRV-2023-8842',
      supportPhone: '+250 788 123 456',
      whatsappPhone: '+250 788 123 456',
      email: 'info@sifodrive.rw',
      mainBranch: 'Kigali, Nyarugenge (Camp Kigali Practical Yard)',
      secondBranch: 'Kicukiro, Sonatubes Theory Classroom',
      workingDaysLabel: 'Monday to Saturday, 07:30 - 18:30 CAT',
    };
  });

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => {
      try {
        localStorage.setItem('sifo_admin_settings_platform_config', JSON.stringify(platformConfig));
        localStorage.setItem('sifo_admin_settings_feature_flags', JSON.stringify(featureFlags));
        localStorage.setItem('sifo_admin_settings_pricing', JSON.stringify(pricing));
        localStorage.setItem('sifo_admin_settings_guest_trials', JSON.stringify(guestTrialConfig));
        localStorage.setItem('sifo_admin_settings_plans', JSON.stringify(plans));
        localStorage.setItem('sifo_admin_settings_rules', JSON.stringify(rules));
        localStorage.setItem('sifo_admin_settings_notifs', JSON.stringify(notifications));
        localStorage.setItem('sifo_admin_settings_academy', JSON.stringify(academy));
        window.dispatchEvent(new CustomEvent('sifo_platform_config_updated', { detail: platformConfig }));
        window.dispatchEvent(new CustomEvent('sifo_feature_flags_updated', { detail: featureFlags }));
        fetch('/platform-settings-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(platformConfig),
        }).catch(() => {});
        showToast('Changes saved successfully', 'success');
      } catch (err) {
        console.error('Error saving settings to storage:', err);
        showToast('Storage limit reached. Please use a smaller image file.', 'error');
      } finally {
        setIsSaving(false);
      }
    }, 150);
  };

  const handlePlanPriceChange = (id: string, newPrice: number) => {
    setPlans((prev) =>
      prev.map((p) => (p.id === id ? { ...p, price: newPrice } : p))
    );
  };

  const handleTogglePlan = (id: string) => {
    setPlans((prev) =>
      prev.map((p) => (p.id === id ? { ...p, isActive: !p.isActive } : p))
    );
  };

  const handleUpdateNewsroom = (updates: Partial<PublicNewsroomConfig>) => {
    const currentNewsroom = platformConfig.publicNewsroom || DEFAULT_PUBLIC_NEWSROOM;
    const nextNewsroom: PublicNewsroomConfig = {
      ...currentNewsroom,
      ...updates,
    };
    const nextConfig: PlatformEnvironmentConfig = {
      ...platformConfig,
      publicNewsroom: nextNewsroom,
    };
    setPlatformConfig(nextConfig);
    try {
      localStorage.setItem('sifo_admin_settings_platform_config', JSON.stringify(nextConfig));
      window.dispatchEvent(new CustomEvent('sifo_platform_config_updated', { detail: nextConfig }));
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const ch = new BroadcastChannel('sifo_platform_sync');
        ch.postMessage({ publicNewsroom: nextNewsroom });
        ch.close();
      }
      fetch('/platform-settings-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextConfig),
      }).catch(() => {});
    } catch {}
  };

  const formatRwf = (val: number) => {
    return new Intl.NumberFormat('en-RW').format(val) + ' RWF';
  };

  return {
    activeTab,
    setActiveTab,
    isSaving,
    platformConfig,
    setPlatformConfig,
    featureFlags,
    setFeatureFlags,
    handleResetPlatformDefaults,
    handleUpdateNewsroom,
    pricing,
    setPricing,
    guestTrialConfig,
    setGuestTrialConfig,
    bundleCount,
    setBundleCount,
    calculateBundlePrice,
    plans,
    setPlans,
    rules,
    setRules,
    notifications,
    setNotifications,
    academy,
    setAcademy,
    handleSave,
    handlePlanPriceChange,
    handleTogglePlan,
    formatRwf,
  };
};
