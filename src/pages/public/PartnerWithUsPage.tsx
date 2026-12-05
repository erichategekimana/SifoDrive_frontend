import React, { useState, useEffect } from 'react';
import {
  Handshake,
  Building2,
  Users,
  Car,
  CreditCard,
  CheckCircle2,
  ArrowRight,
  Send,
  Award,
} from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { PublicPageBackground } from '../../components/layout/PublicPageBackground';
import { useTranslation } from '../../context/I18nContext';
import { useTheme } from '../../context/ThemeContext';
import { usePublicStats } from '../../hooks/usePublicStats';
import type {
  PublicPartnerWithUsConfig,
  AgentApplicationFieldKey,
  InstitutionRegistrationFieldKey,
  PartnerAgentSubmission,
  PartnerInstitutionSubmission,
} from '../../features/settings/types';
import { DEFAULT_PUBLIC_PARTNER_WITH_US } from '../../features/settings/hooks/useAdminSettingsData';
import {
  getPlatformConfigSnapshot,
  persistPlatformConfigToLocal,
  subscribePlatformConfig,
} from '../../utils/platformConfigStore';

export const PartnerWithUsPage: React.FC = () => {
  const { language } = useTranslation();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const isRw = language === 'rw';
  const stats = usePublicStats();

  const [partnerConfig, setPartnerConfig] = useState<PublicPartnerWithUsConfig>(() => {
    const incoming = getPlatformConfigSnapshot().publicPartnerWithUs;
    return {
      agentFormEnabled: incoming?.agentFormEnabled ?? DEFAULT_PUBLIC_PARTNER_WITH_US.agentFormEnabled ?? true,
      agentFormFields: Array.isArray(incoming?.agentFormFields)
        ? incoming.agentFormFields
        : DEFAULT_PUBLIC_PARTNER_WITH_US.agentFormFields!,
      institutionFormEnabled:
        incoming?.institutionFormEnabled ?? DEFAULT_PUBLIC_PARTNER_WITH_US.institutionFormEnabled ?? true,
      institutionFormFields: Array.isArray(incoming?.institutionFormFields)
        ? incoming.institutionFormFields
        : DEFAULT_PUBLIC_PARTNER_WITH_US.institutionFormFields!,
    };
  });

  useEffect(() => {
    return subscribePlatformConfig((cfg) => {
      if (cfg.publicPartnerWithUs) {
        const incoming = cfg.publicPartnerWithUs;
        setPartnerConfig({
          agentFormEnabled: incoming.agentFormEnabled ?? DEFAULT_PUBLIC_PARTNER_WITH_US.agentFormEnabled ?? true,
          agentFormFields: Array.isArray(incoming.agentFormFields)
            ? incoming.agentFormFields
            : DEFAULT_PUBLIC_PARTNER_WITH_US.agentFormFields!,
          institutionFormEnabled:
            incoming.institutionFormEnabled ?? DEFAULT_PUBLIC_PARTNER_WITH_US.institutionFormEnabled ?? true,
          institutionFormFields: Array.isArray(incoming.institutionFormFields)
            ? incoming.institutionFormFields
            : DEFAULT_PUBLIC_PARTNER_WITH_US.institutionFormFields!,
        });
      }
    });
  }, []);

  const [agentFormState, setAgentFormState] = useState({
    fullName: '',
    phone: '',
    email: '',
    businessName: '',
    nationalId: '',
    district: '',
    sector: '',
    notes: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const persistPartnerSubmission = (patch: Partial<PublicPartnerWithUsConfig>) => {
    try {
      const snapshot = getPlatformConfigSnapshot();
      const existing = snapshot.publicPartnerWithUs || DEFAULT_PUBLIC_PARTNER_WITH_US;
      const nextPartner: PublicPartnerWithUsConfig = {
        ...existing,
        ...patch,
      };
      const nextConfig = {
        ...snapshot,
        publicPartnerWithUs: nextPartner,
      };
      persistPlatformConfigToLocal(nextConfig);
      window.dispatchEvent(new CustomEvent('sifo_platform_config_updated', { detail: nextConfig }));
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const ch = new BroadcastChannel('sifo_platform_sync');
        ch.postMessage({ publicPartnerWithUs: nextPartner });
        ch.close();
      }
      fetch('/platform-settings-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextConfig),
      }).catch(() => {});
    } catch (err) {
      console.warn('Failed to persist partner submission', err);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const snapshot = getPlatformConfigSnapshot();
    const existingList = Array.isArray(snapshot.publicPartnerWithUs?.agentSubmissions)
      ? snapshot.publicPartnerWithUs.agentSubmissions
      : [];
    const newSubmission: PartnerAgentSubmission = {
      id: `agent-sub-${Date.now()}`,
      fullName: agentFormState.fullName.trim(),
      phone: agentFormState.phone.trim(),
      email: agentFormState.email.trim(),
      nationalId: agentFormState.nationalId.trim(),
      businessName: agentFormState.businessName.trim(),
      district: agentFormState.district.trim(),
      sector: agentFormState.sector.trim(),
      notes: agentFormState.notes.trim() || undefined,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    persistPartnerSubmission({ agentSubmissions: [newSubmission, ...existingList] });
    setSubmitted(true);
  };

  const [institutionFormState, setInstitutionFormState] = useState({
    institutionName: '',
    contactPerson: '',
    email: '',
    phone: '',
    institutionType: 'auto_school',
    studentVolume: '50-200',
    notes: '',
  });
  const [institutionSubmitted, setInstitutionSubmitted] = useState(false);

  const handleInstitutionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const snapshot = getPlatformConfigSnapshot();
    const existingList = Array.isArray(snapshot.publicPartnerWithUs?.institutionSubmissions)
      ? snapshot.publicPartnerWithUs.institutionSubmissions
      : [];
    const newSubmission: PartnerInstitutionSubmission = {
      id: `inst-sub-${Date.now()}`,
      institutionName: institutionFormState.institutionName.trim(),
      contactPerson: institutionFormState.contactPerson.trim(),
      phone: institutionFormState.phone.trim(),
      email: institutionFormState.email.trim(),
      institutionType: institutionFormState.institutionType,
      studentVolume: institutionFormState.studentVolume,
      notes: institutionFormState.notes.trim() || undefined,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    persistPartnerSubmission({ institutionSubmissions: [newSubmission, ...existingList] });
    setInstitutionSubmitted(true);
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '0.86rem',
    fontWeight: 700,
    marginBottom: '6px',
    color: isDark ? '#f1f5f9' : '#1e293b',
  };

  const renderAgentField = (fieldKey: AgentApplicationFieldKey) => {
    switch (fieldKey) {
      case 'fullName':
        return (
          <div key={fieldKey}>
            <label style={labelStyle}>{isRw ? 'Amazina Yuzuye' : 'Full Name'} *</label>
            <input
              type="text"
              required
              placeholder="e.g. Jean Claude Mugabo"
              value={agentFormState.fullName}
              onChange={(e) => setAgentFormState({ ...agentFormState, fullName: e.target.value })}
              className="input"
              style={{ width: '100%' }}
            />
          </div>
        );
      case 'phone':
        return (
          <div key={fieldKey}>
            <label style={labelStyle}>{isRw ? 'Telefone yo Kuvuganiraho' : 'Phone Number'} *</label>
            <input
              type="tel"
              required
              placeholder="0788 000 000"
              value={agentFormState.phone}
              onChange={(e) => setAgentFormState({ ...agentFormState, phone: e.target.value })}
              className="input"
              style={{ width: '100%' }}
            />
          </div>
        );
      case 'email':
        return (
          <div key={fieldKey}>
            <label style={labelStyle}>{isRw ? 'Imeri (Email)' : 'Email Address'} *</label>
            <input
              type="email"
              required
              placeholder="agent@example.com"
              value={agentFormState.email}
              onChange={(e) => setAgentFormState({ ...agentFormState, email: e.target.value })}
              className="input"
              style={{ width: '100%' }}
            />
          </div>
        );
      case 'nationalId':
        return (
          <div key={fieldKey}>
            <label style={labelStyle}>{isRw ? 'Nomero y\'Indangamuntu (16)' : 'National ID (16 Digits)'} *</label>
            <input
              type="text"
              required
              maxLength={16}
              placeholder="1199..."
              value={agentFormState.nationalId}
              onChange={(e) => setAgentFormState({ ...agentFormState, nationalId: e.target.value })}
              className="input"
              style={{ width: '100%' }}
            />
          </div>
        );
      case 'businessName':
        return (
          <div key={fieldKey} style={{ gridColumn: '1 / -1' }}>
            <label style={labelStyle}>{isRw ? 'Izina ry\'Ibiro / Kiosk (Business / Agency Name)' : 'Business / Agency Name'} *</label>
            <input
              type="text"
              required
              placeholder="e.g. Remera Kiosk Services"
              value={agentFormState.businessName}
              onChange={(e) => setAgentFormState({ ...agentFormState, businessName: e.target.value })}
              className="input"
              style={{ width: '100%' }}
            />
          </div>
        );
      case 'district':
        return (
          <div key={fieldKey}>
            <label style={labelStyle}>{isRw ? 'Akarere (District)' : 'District'} *</label>
            <input
              type="text"
              required
              placeholder="e.g. Gasabo"
              value={agentFormState.district}
              onChange={(e) => setAgentFormState({ ...agentFormState, district: e.target.value })}
              className="input"
              style={{ width: '100%' }}
            />
          </div>
        );
      case 'sector':
        return (
          <div key={fieldKey}>
            <label style={labelStyle}>{isRw ? 'Umurenge (Sector)' : 'Sector'} *</label>
            <input
              type="text"
              required
              placeholder="e.g. Remera"
              value={agentFormState.sector}
              onChange={(e) => setAgentFormState({ ...agentFormState, sector: e.target.value })}
              className="input"
              style={{ width: '100%' }}
            />
          </div>
        );
      case 'notes':
        return (
          <div key={fieldKey} style={{ gridColumn: '1 / -1' }}>
            <label style={labelStyle}>{isRw ? 'Ibindi Bisobanuro (Uburambe cyangwa Aho Ukorera)' : 'Additional Notes (Location / Experience)'}</label>
            <textarea
              rows={3}
              placeholder={
                isRw
                  ? 'e.g. Nkorera hafi ya Gare ya Remera, mfite uburambe mu gufasha abakiliya muri serivisi za Irembo...'
                  : 'e.g. Operating near Remera Taxi Park with experience assisting candidates with digital services...'
              }
              value={agentFormState.notes}
              onChange={(e) => setAgentFormState({ ...agentFormState, notes: e.target.value })}
              className="input"
              style={{ width: '100%', resize: 'vertical' }}
            />
          </div>
        );
      default:
        return null;
    }
  };

  const renderInstitutionField = (fieldKey: InstitutionRegistrationFieldKey) => {
    switch (fieldKey) {
      case 'institutionName':
        return (
          <div key={fieldKey}>
            <label style={labelStyle}>{isRw ? 'Izina ry\'Ishuri cyangwa Ikigo' : 'Institution / Academy Name'} *</label>
            <input
              type="text"
              required
              placeholder="e.g. Sifo Auto-Ecole Kigali"
              value={institutionFormState.institutionName}
              onChange={(e) => setInstitutionFormState({ ...institutionFormState, institutionName: e.target.value })}
              className="input"
              style={{ width: '100%' }}
            />
          </div>
        );
      case 'contactPerson':
        return (
          <div key={fieldKey}>
            <label style={labelStyle}>{isRw ? 'Amazina y\'Uhagarariye Ikigo' : 'Contact Person & Title'} *</label>
            <input
              type="text"
              required
              placeholder="e.g. Jean Paul Habimana (Director)"
              value={institutionFormState.contactPerson}
              onChange={(e) => setInstitutionFormState({ ...institutionFormState, contactPerson: e.target.value })}
              className="input"
              style={{ width: '100%' }}
            />
          </div>
        );
      case 'phone':
        return (
          <div key={fieldKey}>
            <label style={labelStyle}>{isRw ? 'Telefone y\'Akazi' : 'Phone Number'} *</label>
            <input
              type="tel"
              required
              placeholder="0788 000 000"
              value={institutionFormState.phone}
              onChange={(e) => setInstitutionFormState({ ...institutionFormState, phone: e.target.value })}
              className="input"
              style={{ width: '100%' }}
            />
          </div>
        );
      case 'email':
        return (
          <div key={fieldKey}>
            <label style={labelStyle}>{isRw ? 'Imeri (Email)' : 'Official Email'} *</label>
            <input
              type="email"
              required
              placeholder="director@school.rw"
              value={institutionFormState.email}
              onChange={(e) => setInstitutionFormState({ ...institutionFormState, email: e.target.value })}
              className="input"
              style={{ width: '100%' }}
            />
          </div>
        );
      case 'institutionType':
        return (
          <div key={fieldKey}>
            <label style={labelStyle}>{isRw ? 'Ubwoko bw\'Ikigo' : 'Institution Type'} *</label>
            <select
              value={institutionFormState.institutionType}
              onChange={(e) => setInstitutionFormState({ ...institutionFormState, institutionType: e.target.value })}
              className="input"
              style={{ width: '100%' }}
            >
              <option value="auto_school">{isRw ? 'Ishuri ryigisha gutwara (Driving Academy)' : 'Licensed Driving School'}</option>
              <option value="high_school">{isRw ? 'Ishuri ryisumbuye (High School / TVET)' : 'Secondary / TVET School'}</option>
              <option value="university">{isRw ? 'Kaminuza cyangwa Ishuri Rikuru' : 'University / Higher Institute'}</option>
              <option value="corporate">{isRw ? 'Ikigo cy\'Ubucuruzi cyangwa NGO (Corporate Fleet)' : 'Corporate Company or NGO'}</option>
            </select>
          </div>
        );
      case 'studentVolume':
        return (
          <div key={fieldKey}>
            <label style={labelStyle}>{isRw ? 'Umubare w\'Abanyeshuri ku Kwezi' : 'Estimated Monthly Students'} *</label>
            <select
              value={institutionFormState.studentVolume}
              onChange={(e) => setInstitutionFormState({ ...institutionFormState, studentVolume: e.target.value })}
              className="input"
              style={{ width: '100%' }}
            >
              <option value="10-50">10 - 50 {isRw ? 'banyeshuri' : 'students'}</option>
              <option value="50-200">50 - 200 {isRw ? 'banyeshuri' : 'students'}</option>
              <option value="200-500">200 - 500 {isRw ? 'banyeshuri' : 'students'}</option>
              <option value="500+">500+ {isRw ? 'banyeshuri (Large Network)' : 'students'}</option>
            </select>
          </div>
        );
      case 'notes':
        return (
          <div key={fieldKey} style={{ gridColumn: '1 / -1' }}>
            <label style={labelStyle}>{isRw ? 'Icyo Wifuza By\'umwihariko' : 'Specific Needs or Integration Inquiries'}</label>
            <textarea
              rows={3}
              placeholder={
                isRw
                  ? 'e.g. Twifuza guhuza amashami yacu 3 y\'i Kigali n\'i Musanze...'
                  : 'e.g. We have 3 branch campuses across Kigali and Musanze and wish to deploy digital theory classrooms...'
              }
              value={institutionFormState.notes}
              onChange={(e) => setInstitutionFormState({ ...institutionFormState, notes: e.target.value })}
              className="input"
              style={{ width: '100%', resize: 'vertical' }}
            />
          </div>
        );
      default:
        return null;
    }
  };

  const partnerTiers = [
    {
      icon: <Building2 size={28} color="#0284c7" />,
      badge: isRw ? 'Amashuri yo Gutwara' : 'Driving Schools',
      title: isRw ? 'Amashuri yo Gutwara Ibinyabiziga (Auto-Écoles)' : 'Licensed Driving Academies',
      desc: isRw
        ? 'Guhuza ishuri ryawe n\'ikoranabuhanga rya Sifo Drive rigufasha kwigisha abanyeshuri amategeko 161, gukoresha ibizamini bya Polisi, no kongera umubare w\'abatsinda kugera kuri 98%.'
        : 'Elevate your school’s pass rate to 98% with turnkey digital LMS, standardized police mock tests, real-time student tracking, and automated progress reports.',
      benefits: isRw
        ? [
            'Uburyo bw\'ishuri (School Admin Dashboard) bwo gukurikirana abanyeshuri bose',
            'Ibizamini 400+ bya Polisi bikorwa mu Kinyarwanda no mu Gifaransa',
            'Kugabanyirizwa ibiciro bya sisitemu ku banyeshuri benshi (Bulk rates)',
            'Kwamamazwa ku rubuga rwa Sifo Drive rukoreshwa n\'ibihumbi by\'abanyarwanda',
          ]
        : [
            'Dedicated School Admin Dashboard with multi-branch management',
            '400+ police mock exam bank with visual road diagrams',
            'Wholesale volume credit pricing for student cohorts',
            'Featured placement on Sifo Drive public academy directory',
          ],
    },
    {
      icon: <Users size={28} color="#059669" />,
      badge: isRw ? 'Abarimu b\'Umwuga' : 'Certified Instructors',
      title: isRw ? 'Abarimu Bigenga b\'Umwuga (Instructors)' : 'Independent Driving Instructors',
      desc: isRw
        ? 'Kwinjiza amafaranga menshi no guhabwa abanyeshuri bakeneye kwigishwa gutwara imodoka aho batuye (VIP Tutor Dispatch) no kubaherekeza ku kibuga cy\'ikizamini.'
        : 'Monetize your instructional expertise by receiving direct student referrals, private VIP lesson bookings, and test-day candidate dispatch.',
      benefits: isRw
        ? [
            'Guhabwa abanyeshuri biteguye kwishyura mu gace utuyemo muri Kigali',
            'Gukoresha porogaramu yacu mu gupima intambwe y\'umunyeshuri (GPS log)',
            'Amahugurwa ahoraho ku myigishirize igezweho n\'ubutabazi bw\'ibanze',
            'Ubwishingizi n\'ubufasha bwa tekiniki mu mikorere ya buri munsi',
          ]
        : [
            'Guaranteed candidate dispatch across Kigali districts',
            'Digital session logging with GPS route verification',
            'Regular pedagogy bootcamps and first-aid certification',
            'Instructor liability protection and operational support',
          ],
    },
    {
      icon: <Car size={28} color="#d97706" />,
      badge: isRw ? 'Ibigo n\'Imodoka z\'Akazi' : 'Corporate Fleets',
      title: isRw ? 'Ibigo By\'Ubucuruzi & Imishinga (Corporate Fleets)' : 'Corporate Fleets & Transport Operators',
      desc: isRw
        ? 'Gutoza abashoferi b\'ikigo cyawe kugira imyitwarire itekanye mu muhanda, kugabanya impanuka, no kubungabunga ibinyabiziga (Eco-driving).'
        : 'Protect your enterprise assets and brand reputation with rigorous driver safety screening, defensive driving workshops, and periodic risk audits.',
      benefits: isRw
        ? [
            'Gupima ubumenyi n\'imyitwarire y\'abashoferi mbere yo kubaha akazi',
            'Amahugurwa yo kwirinda impanuka no gutwara mu muhanda mugari nijoro',
            'Kugabanya ikoreshwa rya peteroli n\'amavuta binyuze muri Eco-driving',
            'Raporo y\'umutekano (Safety Audit Certificate) yemewe n\'ibigo by\'ubwishingizi',
          ]
        : [
            'Pre-hire driver skills auditing and reaction profiling',
            'Tailored defensive driving and heavy downpour safety workshops',
            'Eco-driving protocols to minimize fuel consumption & vehicle wear',
            'Official institutional Safety Compliance Certificate for insurers',
          ],
    },
    {
      icon: <CreditCard size={28} color="#7c3aed" />,
      badge: isRw ? 'Banki & Ubwishingizi' : 'FinTech & Insurance',
      title: isRw ? 'Ibigo by\'Imari & Ubwishingizi (FinTech & Insurers)' : 'Financial, Banking & Insurance Partners',
      desc: isRw
        ? 'Gufasha abanyeshuri kubona inguzanyo zo kwiga gutwara, kwishyura byoroshye na MoMo/Airtel Money, no gutanga ubwishingizi bw\'ikizamini.'
        : 'Integrate seamless tuition installment micro-financing, digital MoMo/Card payments, and specialized test-day driver insurance products.',
      benefits: isRw
        ? [
            'Kwinjiza serivisi zanyu z\'imari mu buryo bwo kwishyura bwa Sifo Drive',
            'Gutanga inguzanyo ntoya zo kwiga gutwara (Student Tuition Financing)',
            'Gukorana n\'isoko ry\'abanyeshuri bashya barenga 15,000 buri mwaka',
            'Kugabanya ingaruka z\'impanuka ku banyamuryango banyu bahawe perimi',
          ]
        : [
            'Native checkout integration for mobile money and banking apps',
            'Driver education installment micro-loans tailored for youth',
            'Direct access to over 15,000+ new license seekers annually',
            'Actuarially proven lower claim ratios among Sifo-certified drivers',
          ],
    },
  ];

  return (
    <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <PublicPageBackground />
      <Navbar />

      {/* Hero */}
      <section style={{ position: 'relative', padding: '60px 24px 70px 24px', overflow: 'hidden' }}>
        <div
          style={{
            maxWidth: '1120px',
            margin: '0 auto',
            textAlign: 'center',
            padding: '48px 28px',
            borderRadius: '32px',
            background: isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(255, 255, 255, 0.94)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(226, 232, 240, 0.85)',
            boxShadow: isDark
              ? '0 25px 50px -12px rgba(0, 0, 0, 0.65)'
              : '0 20px 40px -10px rgba(15, 23, 42, 0.08), 0 1px 3px rgba(0, 0, 0, 0.05)',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 16px',
              borderRadius: '999px',
              background: 'rgba(2, 132, 199, 0.1)',
              border: '1px solid rgba(2, 132, 199, 0.25)',
              color: '#0284c7',
              fontSize: '0.84rem',
              fontWeight: 700,
              marginBottom: '20px',
            }}
          >
            <Handshake size={16} />
            <span>{isRw ? 'UBUFATANYE BURAMBYE' : 'STRATEGIC PARTNERSHIP ECOSYSTEM'}</span>
          </div>

          <h1
            style={{
              fontSize: 'clamp(2.2rem, 4.4vw, 3.4rem)',
              fontWeight: 800,
              color: isDark ? '#ffffff' : '#0f172a',
              letterSpacing: '-0.025em',
              lineHeight: 1.2,
              marginBottom: '18px',
            }}
          >
            {isRw ? 'Fatanya na Sifo Drive Kwagura' : 'Partner with Sifo Drive to Modernize'}{' '}
            <span
              style={{
                display: 'inline-block',
                background: isDark
                  ? 'linear-gradient(135deg, #38bdf8 0%, #34d399 100%)'
                  : 'linear-gradient(135deg, #0284c7 0%, #059669 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                fontWeight: 900,
              }}
            >
              {isRw ? 'Umutekano wo mu Muhanda' : 'Road Safety in Rwanda'}
            </span>
          </h1>

          <p
            style={{
              fontSize: '1.14rem',
              color: isDark ? '#cbd5e1' : '#334155',
              maxWidth: '760px',
              margin: '0 auto 32px auto',
              lineHeight: 1.7,
            }}
          >
            {isRw
              ? 'Waba uhagarariye ishuri ryo gutwara ibinyabiziga, uri umwarimu w\'umwuga, ukuriye imodoka z\'akazi mu kigo, cyangwa uhagarariye ikigo cy\'imari — dufatanye kubaka u Rwanda rufite abashoferi bazi amategeko kandi batekanye.'
              : 'Whether you represent a driving school, an accredited tutor, an enterprise fleet director, or a financial institution — collaborate with Rwanda’s premier road safety technology platform.'}
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <a
              href="#apply-partner"
              className="btn btn-primary"
              style={{ padding: '14px 32px', fontSize: '1.05rem', fontWeight: 700, borderRadius: 'var(--radius-xl)' }}
            >
              <span>{isRw ? 'Tanga Ubusabe bwo Gufatanya' : 'Apply for Partnership'}</span>
              <ArrowRight size={18} />
            </a>
            <a
              href="#partner-tiers"
              className="btn btn-secondary"
              style={{ padding: '14px 28px', fontSize: '1.05rem', fontWeight: 600, borderRadius: 'var(--radius-xl)' }}
            >
              <span>{isRw ? 'Reba Ibyiciro by\'Ubufatanye' : 'Explore Partner Tiers'}</span>
            </a>
          </div>
        </div>
      </section>

      {/* Impact Stats */}
      <section
        style={{
          borderTop: '1px solid var(--border-subtle)',
          borderBottom: '1px solid var(--border-subtle)',
          background: isDark ? 'rgba(15, 23, 42, 0.4)' : '#f8fafc',
          padding: '36px 24px',
        }}
      >
        <div
          style={{
            maxWidth: '1100px',
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '24px',
            textAlign: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '2.4rem', fontWeight: 800, color: '#0284c7' }}>{stats.activeLearners}</div>
            <div style={{ fontSize: '0.85rem', color: isDark ? '#94a3b8' : '#64748b' }}>
              {isRw ? 'Abanyeshuri bamaze gutozwa' : 'Candidates Trained'}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '2.4rem', fontWeight: 800, color: '#059669' }}>{stats.passRate}</div>
            <div style={{ fontSize: '0.85rem', color: isDark ? '#94a3b8' : '#64748b' }}>
              {isRw ? 'Igipimo cy\'Abatsinda Ikizamini' : 'Provisional Pass Rate'}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '2.4rem', fontWeight: 800, color: '#d97706' }}>35+</div>
            <div style={{ fontSize: '0.85rem', color: isDark ? '#94a3b8' : '#64748b' }}>
              {isRw ? 'Amashuri n\'Abarimu b\'Abafatanyabikorwa' : 'Partner Driving Schools'}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '2.4rem', fontWeight: 800, color: '#7c3aed' }}>100%</div>
            <div style={{ fontSize: '0.85rem', color: isDark ? '#94a3b8' : '#64748b' }}>
              {isRw ? 'Ubwubahirize bw\'Iteka rya Perezida' : 'Statutory Law Compliance'}
            </div>
          </div>
        </div>
      </section>

      {/* Partner Tiers */}
      <section id="partner-tiers" style={{ padding: '60px 24px 80px 24px', maxWidth: '1240px', margin: '0 auto', width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <h2 style={{ fontSize: '2.1rem', fontWeight: 800, marginBottom: '12px', color: isDark ? '#ffffff' : '#0f172a' }}>
            {isRw ? 'Ibyiciro by\'Ubufatanye Dutanga' : 'Partnership Opportunities'}
          </h2>
          <p style={{ color: isDark ? '#94a3b8' : '#64748b', maxWidth: '620px', margin: '0 auto', fontSize: '1.05rem' }}>
            {isRw
              ? 'Twakira amashuri yo gutwara ibinyabiziga, abarimu bigenga, ibigo bifite imodoka n\'inzego z\'imari.'
              : 'Choose the partnership pathway that fits your institutional or professional profile.'}
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '28px' }}>
          {partnerTiers.map((tier, idx) => (
            <div
              key={idx}
              style={{
                borderRadius: '24px',
                padding: '32px',
                background: isDark ? 'rgba(30, 41, 59, 0.7)' : 'rgba(255, 255, 255, 0.95)',
                border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(226, 232, 240, 0.95)',
                boxShadow: isDark ? '0 10px 25px -5px rgba(0, 0, 0, 0.4)' : '0 10px 25px -5px rgba(0, 0, 0, 0.05)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <div
                    style={{
                      width: '54px',
                      height: '54px',
                      borderRadius: '16px',
                      background: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(2, 132, 199, 0.08)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {tier.icon}
                  </div>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: '999px',
                      background: 'rgba(2, 132, 199, 0.1)',
                      color: '#0284c7',
                      border: '1px solid rgba(2, 132, 199, 0.2)',
                    }}
                  >
                    {tier.badge}
                  </span>
                </div>

                <h3 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '10px', color: isDark ? '#ffffff' : '#0f172a' }}>
                  {tier.title}
                </h3>
                <p style={{ fontSize: '0.94rem', color: isDark ? '#94a3b8' : '#475569', lineHeight: 1.6, marginBottom: '20px' }}>
                  {tier.desc}
                </p>

                <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24px 0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {tier.benefits.map((b, bIdx) => (
                    <li key={bIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '0.88rem', color: isDark ? '#cbd5e1' : '#334155' }}>
                      <CheckCircle2 size={16} color="#059669" style={{ flexShrink: 0, marginTop: '2px' }} />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <a
                href="#apply-partner"
                className="btn btn-secondary"
                style={{ width: '100%', justifyContent: 'center', fontWeight: 700, borderRadius: 'var(--radius-lg)' }}
              >
                <span>{isRw ? 'Injira muri iki Cyiciro' : 'Apply for this Tier'}</span>
                <ArrowRight size={16} />
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Agent Registration Form */}
      {partnerConfig.agentFormEnabled !== false && (
      <section id="apply-partner" style={{ padding: '60px 24px 90px 24px', maxWidth: '840px', margin: '0 auto', width: '100%' }}>
        <div
          style={{
            borderRadius: '28px',
            padding: '40px',
            background: isDark ? 'rgba(15, 23, 42, 0.85)' : '#ffffff',
            border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(203, 213, 225, 0.9)',
            boxShadow: isDark ? '0 20px 40px rgba(0, 0, 0, 0.6)' : '0 15px 35px rgba(0, 0, 0, 0.08)',
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <Award size={36} color="#0284c7" style={{ margin: '0 auto 12px auto' }} />
            <h3 style={{ fontSize: '1.8rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a', marginBottom: '8px' }}>
              {isRw ? 'Iyandikishe nk\'Umufatanyabikorwa (Agent)' : 'Agent Registration Application'}
            </h3>
            <p style={{ color: isDark ? '#94a3b8' : '#64748b', fontSize: '0.98rem' }}>
              {isRw
                ? 'Uzuza amakuru yawe kugira ngo wemererwe gukora nk\'umuhuzabikorwa wa Sifo Drive (Field Agent) mu gace kawe.'
                : 'Complete the form below to apply for an approved Sifo Drive Agent account (Field Kiosk & Service Concierge).'}
            </p>
          </div>

          {submitted ? (
            <div
              style={{
                textAlign: 'center',
                padding: '40px 20px',
                borderRadius: '20px',
                background: 'rgba(5, 150, 105, 0.1)',
                border: '1px solid rgba(5, 150, 105, 0.3)',
              }}
            >
              <CheckCircle2 size={48} color="#059669" style={{ margin: '0 auto 16px auto' }} />
              <h4 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#059669', marginBottom: '8px' }}>
                {isRw ? 'Ubusabe bwo Kuba Agent Bwakiriwe!' : 'Agent Registration Received!'}
              </h4>
              <p style={{ color: isDark ? '#cbd5e1' : '#334155', maxWidth: '480px', margin: '0 auto 24px auto', lineHeight: 1.6 }}>
                {isRw
                  ? `Urakoze ${agentFormState.fullName || 'mufatanyabikorwa'}. Ubusabe bwawe bwo kuba Agent bwakiriwe, ubuyobozi buzagusuzumira bukuvugishe kuri ${agentFormState.phone}.`
                  : `Thank you ${agentFormState.fullName || 'Applicant'}. Your Agent registration request has been submitted for approval. Our team will contact you at ${agentFormState.phone}.`}
              </p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSubmitted(false)}
                style={{ borderRadius: 'var(--radius-lg)' }}
              >
                {isRw ? 'Ohereza ubundi busabe' : 'Submit Another Application'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '18px' }}>
                {(partnerConfig.agentFormFields || []).map((fieldKey) => renderAgentField(fieldKey))}
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-lg"
                style={{ width: '100%', justifyContent: 'center', fontWeight: 700, borderRadius: 'var(--radius-xl)', marginTop: '8px' }}
              >
                <Send size={18} />
                <span>{isRw ? 'Ohereza Ubusabe bwo Kuba Agent' : 'Submit Agent Registration'}</span>
              </button>
            </form>
          )}
        </div>
      </section>
      )}

      {/* Institutional Partnership Registration Form */}
      {partnerConfig.institutionFormEnabled !== false && (
      <section id="enroll-institution" style={{ padding: '0 24px 90px 24px', maxWidth: '840px', margin: '0 auto', width: '100%' }}>
        <div
          style={{
            borderRadius: '28px',
            padding: '40px',
            background: isDark ? 'rgba(15, 23, 42, 0.85)' : '#ffffff',
            border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(203, 213, 225, 0.9)',
            boxShadow: isDark ? '0 20px 40px rgba(0, 0, 0, 0.6)' : '0 15px 35px rgba(0, 0, 0, 0.08)',
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <Building2 size={36} color="#059669" style={{ margin: '0 auto 12px auto' }} />
            <h3 style={{ fontSize: '1.8rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a', marginBottom: '8px' }}>
              {isRw ? 'Injiza Ishuri cyangwa Ikigo cyawe' : 'Register Your Institution or School'}
            </h3>
            <p style={{ color: isDark ? '#94a3b8' : '#64748b', fontSize: '0.98rem' }}>
              {isRw
                ? 'Tuzaguha konti y\'ishuri (School Admin Dashboard), aho uzajya winjiza abanyeshuri bawe bakanakora ibizamini bya Polisi.'
                : 'Connect your driving academy or organization to receive dedicated admin credentials, student seats, and official reporting.'}
            </p>
          </div>

          {institutionSubmitted ? (
            <div
              style={{
                textAlign: 'center',
                padding: '40px 20px',
                borderRadius: '20px',
                background: 'rgba(5, 150, 105, 0.1)',
                border: '1px solid rgba(5, 150, 105, 0.3)',
              }}
            >
              <CheckCircle2 size={48} color="#059669" style={{ margin: '0 auto 16px auto' }} />
              <h4 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#059669', marginBottom: '8px' }}>
                {isRw ? 'Kwiyandikisha kwakiriwe neza!' : 'Registration Successfully Received!'}
              </h4>
              <p style={{ color: isDark ? '#cbd5e1' : '#334155', maxWidth: '480px', margin: '0 auto 24px auto', lineHeight: 1.6 }}>
                {isRw
                  ? `Urakoze cyane. Umuyobozi ushinzwe amashuri n'ibigo azakuvugisha kuri telefone ${institutionFormState.phone} aguhe uburyo bwo gutangira.`
                  : `Thank you for choosing Sifo Drive. Our institutional partnership director will contact you via ${institutionFormState.phone} to finalize onboarding.`}
              </p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setInstitutionSubmitted(false)}
                style={{ borderRadius: 'var(--radius-lg)' }}
              >
                {isRw ? 'Ohereza ukundi kwiyandikisha' : 'Submit Another Registration'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleInstitutionSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '18px' }}>
                {(partnerConfig.institutionFormFields || []).map((fieldKey) => renderInstitutionField(fieldKey))}
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-lg"
                style={{ width: '100%', justifyContent: 'center', fontWeight: 700, borderRadius: 'var(--radius-xl)', marginTop: '8px' }}
              >
                <Send size={18} />
                <span>{isRw ? 'Ohereza Dosiye y\'Ikigo' : 'Submit Institutional Registration'}</span>
              </button>
            </form>
          )}
        </div>
      </section>
      )}

      <Footer />
    </div>
  );
};
