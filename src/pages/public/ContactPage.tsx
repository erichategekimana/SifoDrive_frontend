import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Mail,
  Clock,
  MessageSquare,
  CheckCircle2,
  Send,
  Phone,
  Globe,
} from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { PublicPageBackground } from '../../components/layout/PublicPageBackground';
import { useTranslation } from '../../context/I18nContext';
import { useTheme } from '../../context/ThemeContext';
import type {
  PublicContactConfig,
  ContactInfoCardItem,
  SocialPlatformType,
} from '../../features/settings/types';
import {
  DEFAULT_PUBLIC_CONTACT,
  DEFAULT_CONTACT_CARDS,
  DEFAULT_SOCIAL_LINKS,
  DEFAULT_TEAM_MEMBERS,
} from '../../features/settings/hooks/useAdminSettingsData';
import { getPlatformConfigSnapshot, subscribePlatformConfig } from '../../utils/platformConfigStore';

const renderSocialIcon = (platform: SocialPlatformType, isDark: boolean) => {
  const size = 64;
  switch (platform) {
    case 'whatsapp':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill="#25D366" />
          <path
            d="M24 10.5c-7.45 0-13.5 5.95-13.5 13.3 0 2.65.8 5.2 2.25 7.35L11 37.5l6.55-1.7a13.6 13.6 0 0 0 6.45 1.65c7.45 0 13.5-5.95 13.5-13.3S31.45 10.5 24 10.5Zm0 24.4a11.2 11.2 0 0 1-5.7-1.55l-.4-.25-3.9 1 1.05-3.8-.25-.4a11.05 11.05 0 0 1-1.7-5.9c0-6.1 5-11.05 11.1-11.05 6.15 0 11.1 4.95 11.1 11.05 0 6.1-4.95 10.9-11.3 10.9Z"
            fill="#FFFFFF"
          />
          <path
            d="M30.2 26.8c-.35-.15-2-1-2.3-1.1-.3-.1-.55-.15-.75.15-.25.35-.9 1.1-1.1 1.3-.2.25-.4.25-.75.1-.35-.15-1.45-.55-2.75-1.7-1-.9-1.7-2-1.9-2.35-.2-.35 0-.5.15-.65.15-.15.35-.4.5-.6.15-.2.2-.35.3-.55.1-.25.05-.45 0-.6-.1-.15-.75-1.85-1.05-2.5-.25-.65-.55-.55-.75-.55h-.65c-.25 0-.6.1-.9.45-.3.35-1.2 1.15-1.2 2.8s1.25 3.25 1.4 3.5c.2.2 2.4 3.7 5.85 5.15.8.35 1.45.55 1.95.7.8.25 1.55.2 2.15.15.65-.1 2-.8 2.3-1.6.3-.8.3-1.45.2-1.6-.1-.15-.3-.2-.65-.35Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'facebook':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill="#1877F2" />
          <path
            d="M29.7 30.8 30.6 25h-5.5v-3.8c0-1.6.8-3.1 3.3-3.1h2.5v-4.9s-2.3-.4-4.5-.4c-4.6 0-7.6 2.8-7.6 7.8V25h-5v5.8h5V45a22.1 22.1 0 0 0 6.3 0V30.8h4.6Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'instagram':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="igGrad" x1="6" y1="42" x2="42" y2="6" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FD5949" />
              <stop offset="45%" stopColor="#D6249F" />
              <stop offset="100%" stopColor="#285AEB" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="40" height="40" rx="11" fill="url(#igGrad)" />
          <rect x="11.5" y="11.5" width="25" height="25" rx="7" stroke="#FFFFFF" strokeWidth="2.8" />
          <circle cx="24" cy="24" r="6" stroke="#FFFFFF" strokeWidth="2.8" />
          <circle cx="31.8" cy="16.2" r="1.8" fill="#FFFFFF" />
        </svg>
      );
    case 'x':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="11" fill={isDark ? '#1e293b' : '#0F1419'} stroke={isDark ? '#475569' : 'none'} strokeWidth="1.5" />
          <path
            d="M26.5 22.1 35.6 11.5h-2.15l-7.9 9.15-6.3-9.15H12l9.55 13.85L12 36.5h2.15l8.35-9.7 6.65 9.7H36.4l-9.9-14.4Zm-2.95 3.4-.95-1.35L14.95 13.1h3.3l6.2 8.85.95 1.35 8.1 11.55h-3.3l-6.65-9.35Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'youtube':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <rect x="3" y="9" width="42" height="30" rx="9" fill="#FF0000" />
          <path d="M20 17.5 31.5 24 20 30.5v-13Z" fill="#FFFFFF" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="9" fill="#0A66C2" />
          <path
            d="M15.2 20.5h4.1v13.2h-4.1V20.5Zm2.05-6.6a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8ZM22 20.5h3.9v1.8h.05c.55-1.05 1.9-2.15 3.9-2.15 4.15 0 4.95 2.75 4.95 6.3v7.25h-4.1v-6.4c0-1.55-.05-3.5-2.15-3.5-2.15 0-2.45 1.65-2.45 3.4v6.5H22V20.5Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'tiktok':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="11" fill="#010101" />
          <path
            d="M27.2 12v15.4a5.2 5.2 0 1 1-3.6-4.95v3.7a1.8 1.8 0 1 0 1.3 1.75V12h2.3Zm0 0c.9 3.6 3.5 6.1 7.2 6.5v3.4c-2.7-.2-5.1-1.2-7.2-2.9V12Z"
            fill="#25F4EE"
            transform="translate(-1.2 -0.8)"
          />
          <path
            d="M27.2 12v15.4a5.2 5.2 0 1 1-3.6-4.95v3.7a1.8 1.8 0 1 0 1.3 1.75V12h2.3Zm0 0c.9 3.6 3.5 6.1 7.2 6.5v3.4c-2.7-.2-5.1-1.2-7.2-2.9V12Z"
            fill="#FE2C55"
            transform="translate(1.2 0.8)"
          />
          <path
            d="M27.2 12v15.4a5.2 5.2 0 1 1-3.6-4.95v3.7a1.8 1.8 0 1 0 1.3 1.75V12h2.3Zm0 0c.9 3.6 3.5 6.1 7.2 6.5v3.4c-2.7-.2-5.1-1.2-7.2-2.9V12Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'telegram':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill="#26A5E4" />
          <path
            d="M34.6 15.2 11.8 24c-1.55.6-1.55 1.5-.3 1.9l5.85 1.8 13.55-8.55c.65-.4 1.25-.2.75.25l-10.95 9.9-.4 6c.6 0 .85-.25 1.2-.6l2.85-2.75 5.95 4.4c1.1.6 1.9.3 2.15-1l3.9-18.35c.4-1.6-.6-2.3-1.75-1.8Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    default:
      return <Globe size={size} color="#0284c7" />;
  }
};

export const ContactPage: React.FC = () => {
  const { language } = useTranslation();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const isRw = language === 'rw';

  const [contactConfig, setContactConfig] = useState<PublicContactConfig>(() => {
    const incoming = getPlatformConfigSnapshot().publicContact;
    return {
      ...DEFAULT_PUBLIC_CONTACT,
      ...(incoming || {}),
      contactCards:
        Array.isArray(incoming?.contactCards) && incoming.contactCards.length > 0
          ? incoming.contactCards
          : DEFAULT_CONTACT_CARDS,
      socialLinks: Array.isArray(incoming?.socialLinks) ? incoming.socialLinks : DEFAULT_SOCIAL_LINKS,
      teamMembers: Array.isArray(incoming?.teamMembers) ? incoming.teamMembers : DEFAULT_TEAM_MEMBERS,
    };
  });

  useEffect(() => {
    return subscribePlatformConfig((cfg) => {
      if (cfg.publicContact) {
        const incoming = cfg.publicContact;
        setContactConfig({
          ...DEFAULT_PUBLIC_CONTACT,
          ...incoming,
          contactCards:
            Array.isArray(incoming.contactCards) && incoming.contactCards.length > 0
              ? incoming.contactCards
              : DEFAULT_CONTACT_CARDS,
          socialLinks: Array.isArray(incoming.socialLinks) ? incoming.socialLinks : DEFAULT_SOCIAL_LINKS,
          teamMembers: Array.isArray(incoming.teamMembers) ? incoming.teamMembers : DEFAULT_TEAM_MEMBERS,
        });
      }
    });
  }, []);

  const [formState, setFormState] = useState({
    name: '',
    phone: '',
    email: '',
    subject: 'general',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const renderCardIcon = (icon: ContactInfoCardItem['icon'], color: string) => {
    switch (icon) {
      case 'map_pin':
        return <MapPin size={26} color={color} />;
      case 'phone':
        return <Phone size={26} color={color} />;
      case 'mail':
        return <Mail size={26} color={color} />;
      case 'clock':
        return <Clock size={26} color={color} />;
      case 'message':
        return <MessageSquare size={26} color={color} />;
      default:
        return <Globe size={26} color={color} />;
    }
  };

  const activeContactCards = (contactConfig.contactCards || DEFAULT_CONTACT_CARDS).filter((c) => c.enabled !== false);
  const activeSocialLinks = (contactConfig.socialLinks || DEFAULT_SOCIAL_LINKS).filter((s) => s.enabled !== false);
  const teamMembers = contactConfig.teamMembers || DEFAULT_TEAM_MEMBERS;
  const whatsappClean = (contactConfig.whatsappNumber || '250788123456').replace(/[^0-9]/g, '');

  return (
    <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <PublicPageBackground />
      <Navbar />

      {/* Hero */}
      <section style={{ position: 'relative', zIndex: 1, padding: 'clamp(32px, 6vw, 60px) clamp(14px, 4vw, 24px)', overflow: 'hidden' }}>
        <div
          style={{
            maxWidth: '1120px',
            margin: '0 auto',
            textAlign: 'center',
            padding: 'clamp(28px, 5vw, 48px) clamp(18px, 4vw, 28px)',
            borderRadius: 'clamp(20px, 4vw, 32px)',
            background: isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(255, 255, 255, 0.94)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(226, 232, 240, 0.85)',
            boxShadow: isDark
              ? '0 25px 50px -12px rgba(0, 0, 0, 0.65)'
              : '0 20px 40px -10px rgba(15, 23, 42, 0.08), 0 1px 3px rgba(0, 0, 0, 0.05)',
          }}
        >
          <h1
            style={{
              fontSize: 'clamp(1.75rem, 4.4vw, 3.4rem)',
              fontWeight: 800,
              color: isDark ? '#ffffff' : '#0f172a',
              letterSpacing: '-0.025em',
              lineHeight: 1.2,
              marginBottom: '18px',
            }}
          >
            {isRw ? contactConfig.heroTitleRw || 'Duhari Ku bwawe:' : contactConfig.heroTitle || 'We Are Here For You:'}{' '}
            <span>
              {isRw ? contactConfig.heroHighlightRw || 'Twandikire Uyu Munsi' : contactConfig.heroHighlight || 'Connect with our Team'}
            </span>
          </h1>

          <p
            style={{
              fontSize: 'clamp(0.98rem, 2.2vw, 1.14rem)',
              color: isDark ? '#cbd5e1' : '#334155',
              maxWidth: '760px',
              margin: '0 auto 32px auto',
              lineHeight: 1.7,
            }}
          >
            {isRw
              ? contactConfig.heroSubtitleRw || DEFAULT_PUBLIC_CONTACT.heroSubtitleRw
              : contactConfig.heroSubtitle || DEFAULT_PUBLIC_CONTACT.heroSubtitle}
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <a
              href={`https://wa.me/${whatsappClean}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
              style={{
                padding: 'clamp(12px, 2.5vw, 14px) clamp(20px, 4vw, 32px)',
                fontSize: 'clamp(0.95rem, 2vw, 1.05rem)',
                fontWeight: 700,
                borderRadius: 'var(--radius-xl)',
                maxWidth: '100%',
                whiteSpace: 'normal',
                textAlign: 'center',
              }}
            >
              <MessageSquare size={18} style={{ flexShrink: 0 }} />
              <span>{isRw ? contactConfig.whatsappBtnTextRw || 'Vugana Natwe kuri WhatsApp' : contactConfig.whatsappBtnText || 'Chat on WhatsApp'}</span>
            </a>
            <a
              href={`tel:${(contactConfig.phone || '+250788123456').replace(/\s+/g, '')}`}
              className="btn btn-secondary"
              style={{
                padding: 'clamp(12px, 2.5vw, 14px) clamp(20px, 4vw, 28px)',
                fontSize: 'clamp(0.95rem, 2vw, 1.05rem)',
                fontWeight: 600,
                borderRadius: 'var(--radius-xl)',
                maxWidth: '100%',
                whiteSpace: 'normal',
                textAlign: 'center',
              }}
            >
              <Phone size={18} style={{ flexShrink: 0 }} />
              <span>{contactConfig.phone || '+250 788 123 456'}</span>
            </a>
          </div>
        </div>
      </section>

      {/* Meet the Team */}
      {contactConfig.teamEnabled !== false && teamMembers.length > 0 && (
        <section style={{ position: 'relative', zIndex: 1, padding: 'clamp(16px, 3vw, 24px) clamp(14px, 4vw, 24px) clamp(48px, 7vw, 88px) clamp(14px, 4vw, 24px)', maxWidth: '1240px', margin: '0 auto', width: '100%' }}>
          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <h2 style={{ fontSize: 'clamp(1.45rem, 3.5vw, 1.85rem)', fontWeight: 800, marginBottom: '8px', color: isDark ? '#ffffff' : '#0f172a' }}>
              {isRw ? contactConfig.teamTitleRw || 'Menya Itsinda Ryacu' : contactConfig.teamTitle || 'Meet the Team'}
            </h2>
            <p style={{ color: isDark ? '#94a3b8' : '#64748b', maxWidth: '620px', margin: '0 auto', fontSize: '0.98rem' }}>
              {isRw
                ? contactConfig.teamSubtitleRw || DEFAULT_PUBLIC_CONTACT.teamSubtitleRw
                : contactConfig.teamSubtitle || DEFAULT_PUBLIC_CONTACT.teamSubtitle}
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(270px, 100%), 1fr))', gap: '24px' }}>
            {teamMembers.map((member) => {
              const initials = member.name
                .split(' ')
                .map((p) => p[0])
                .slice(0, 2)
                .join('')
                .toUpperCase();
              return (
                <div
                  key={member.id}
                  style={{
                    borderRadius: '24px',
                    overflow: 'hidden',
                    background: isDark ? 'rgba(30, 41, 59, 0.7)' : 'rgba(255, 255, 255, 0.95)',
                    border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(226, 232, 240, 0.95)',
                    boxShadow: isDark ? '0 10px 25px -5px rgba(0, 0, 0, 0.4)' : '0 10px 25px -5px rgba(0, 0, 0, 0.05)',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  {member.photoUrl ? (
                    <img
                      src={member.photoUrl}
                      alt={member.name}
                      loading="lazy"
                      decoding="async"
                      style={{
                        width: '100%',
                        height: '260px',
                        objectFit: 'cover',
                        objectPosition: 'center top',
                        display: 'block',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        height: '260px',
                        background: 'linear-gradient(135deg, #0284c7 0%, #059669 100%)',
                        color: '#ffffff',
                        fontWeight: 800,
                        fontSize: '3rem',
                        letterSpacing: '0.04em',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {initials || 'SD'}
                    </div>
                  )}

                  <div style={{ padding: '24px 26px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                    <div style={{ minWidth: 0 }}>
                      <h3 style={{ margin: 0, fontSize: '1.16rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
                        {member.name}
                      </h3>
                      <div style={{ fontSize: '0.86rem', fontWeight: 700, color: isDark ? '#38bdf8' : '#0284c7', marginTop: '3px' }}>
                        {isRw ? member.roleRw || member.role : member.role || member.roleRw}
                      </div>
                    </div>

                    <p style={{ margin: 0, fontSize: '0.9rem', color: isDark ? '#94a3b8' : '#475569', lineHeight: 1.6 }}>
                      {isRw ? member.bioRw || member.bio : member.bio || member.bioRw}
                    </p>

                    {member.email && (
                      <a
                        href={`mailto:${member.email}`}
                        style={{
                          fontSize: '0.84rem',
                          color: isDark ? '#38bdf8' : '#0284c7',
                          fontWeight: 600,
                          textDecoration: 'none',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          marginTop: 'auto',
                          paddingTop: '4px',
                        }}
                      >
                        <Mail size={14} style={{ flexShrink: 0 }} />
                        <span style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}>{member.email}</span>
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Contact Info Grid (Open, No Card Containers) */}
      {activeContactCards.length > 0 && (
        <section style={{ position: 'relative', zIndex: 1, padding: 'clamp(16px, 3vw, 24px) clamp(14px, 4vw, 24px) clamp(48px, 7vw, 88px) clamp(14px, 4vw, 24px)', maxWidth: '1240px', margin: '0 auto', width: '100%' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(250px, 100%), 1fr))', gap: 'clamp(24px, 4vw, 36px) clamp(24px, 5vw, 40px)' }}>
            {activeContactCards.map((c) => (
              <div
                key={c.id}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '16px',
                  padding: '8px 4px',
                }}
              >
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '14px',
                    background: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(2, 132, 199, 0.09)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {renderCardIcon(c.icon, c.color || '#0284c7')}
                </div>

                <div style={{ minWidth: 0 }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '6px', color: isDark ? '#ffffff' : '#0f172a' }}>
                    {isRw ? c.titleRw || c.title : c.title || c.titleRw}
                  </h3>
                  <p style={{ fontSize: '0.92rem', color: isDark ? '#cbd5e1' : '#334155', fontWeight: 600, marginBottom: '4px', lineHeight: 1.45 }}>
                    {isRw ? c.line1Rw || c.line1 : c.line1}
                  </p>
                  <p style={{ fontSize: '0.86rem', color: isDark ? '#94a3b8' : '#64748b', lineHeight: 1.45 }}>
                    {isRw ? c.line2Rw || c.line2 : c.line2}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Inquiry Form Section (Send Direct Message) */}
      {contactConfig.directMessageEnabled !== false && (
        <section style={{ position: 'relative', zIndex: 1, padding: 'clamp(16px, 3vw, 24px) clamp(14px, 4vw, 24px) clamp(48px, 7vw, 80px) clamp(14px, 4vw, 24px)', maxWidth: '840px', margin: '0 auto', width: '100%' }}>
          <div
            style={{
              borderRadius: 'clamp(20px, 4vw, 28px)',
              padding: 'clamp(22px, 5vw, 40px)',
              background: isDark ? 'rgba(15, 23, 42, 0.85)' : '#ffffff',
              border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(203, 213, 225, 0.9)',
              boxShadow: isDark ? '0 20px 40px rgba(0, 0, 0, 0.6)' : '0 15px 35px rgba(0, 0, 0, 0.08)',
            }}
          >
            <div style={{ textAlign: 'center', marginBottom: '32px' }}>
              <MessageSquare size={36} color={isDark ? '#38bdf8' : '#0284c7'} style={{ margin: '0 auto 12px auto' }} />
              <h3 style={{ fontSize: 'clamp(1.4rem, 3.5vw, 1.8rem)', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a', marginBottom: '8px' }}>
                {isRw
                  ? contactConfig.directMessageTitleRw || 'Tumenyeshe Icyo Tugufasha'
                  : contactConfig.directMessageTitle || 'Send Direct Message'}
              </h3>
              <p style={{ color: isDark ? '#94a3b8' : '#64748b', fontSize: '0.98rem' }}>
                {isRw
                  ? contactConfig.directMessageSubtitleRw || DEFAULT_PUBLIC_CONTACT.directMessageSubtitleRw
                  : contactConfig.directMessageSubtitle || DEFAULT_PUBLIC_CONTACT.directMessageSubtitle}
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
                <CheckCircle2 size={48} color={isDark ? '#34d399' : '#059669'} style={{ margin: '0 auto 16px auto' }} />
                <h4 style={{ fontSize: '1.4rem', fontWeight: 800, color: isDark ? '#34d399' : '#059669', marginBottom: '8px' }}>
                  {isRw
                    ? contactConfig.directMessageSuccessTitleRw || 'Ubutumwa bwawe bwakiriwe!'
                    : contactConfig.directMessageSuccessTitle || 'Message Sent Successfully!'}
                </h4>
                <p style={{ color: isDark ? '#cbd5e1' : '#334155', maxWidth: '480px', margin: '0 auto 24px auto', lineHeight: 1.6 }}>
                  {isRw
                    ? `Urakoze cyane ${formState.name}. Ubutumwa bwawe bwashyikirijwe itsinda ryacu, turagusubiza vuba kuri ${formState.phone || formState.email}.`
                    : `Thank you ${formState.name}. Your inquiry has been dispatched to our support specialists.`}
                </p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setSubmitted(false)}
                  style={{ borderRadius: 'var(--radius-lg)' }}
                >
                  {isRw ? 'Ohereza ubundi butumwa' : 'Send Another Note'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: '18px' }}>
                  <div style={{ minWidth: 0 }}>
                    <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '6px', color: isDark ? '#f1f5f9' : '#1e293b' }}>
                      {isRw ? 'Amazina Yombi' : 'Full Name'} *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Patrick Kwizera"
                      value={formState.name}
                      onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                      className="input"
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '6px', color: isDark ? '#f1f5f9' : '#1e293b' }}>
                      {isRw ? 'Telefone (MTN / Airtel)' : 'Phone Number'} *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="0788 123 456"
                      value={formState.phone}
                      onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                      className="input"
                      style={{ width: '100%' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: '18px' }}>
                  <div style={{ minWidth: 0 }}>
                    <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '6px', color: isDark ? '#f1f5f9' : '#1e293b' }}>
                      {isRw ? 'Imeri (Email)' : 'Email Address'} *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="patrick@gmail.com"
                      value={formState.email}
                      onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                      className="input"
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '6px', color: isDark ? '#f1f5f9' : '#1e293b' }}>
                      {isRw ? "Impamvu y'Ubutumwa" : 'Inquiry Subject'} *
                    </label>
                    <select
                      value={formState.subject}
                      onChange={(e) => setFormState({ ...formState, subject: e.target.value })}
                      className="input"
                      style={{ width: '100%' }}
                    >
                      <option value="general">{isRw ? 'Ibibazo Bisanzwe (General Question)' : 'General Question'}</option>
                      <option value="exam_credits">{isRw ? 'Kugura cyangwa Gukoresha Ibizamini (Exam Credits)' : 'Exam Passes & MoMo Credits'}</option>
                      <option value="concierge">{isRw ? 'Gukodesha Imodoka cyangwa Umwarimu (Concierge)' : 'Vehicle Rental & VIP Concierge'}</option>
                      <option value="school">{isRw ? "Gahunda y'Ishuri (School Program)" : 'Auto-School / Institution Inquiry'}</option>
                      <option value="partnership">{isRw ? 'Ubufatanye (Partnership Inquiry)' : 'Partnership & Fleet Solutions'}</option>
                    </select>
                  </div>
                </div>

                <div style={{ minWidth: 0 }}>
                  <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, marginBottom: '6px', color: isDark ? '#f1f5f9' : '#1e293b' }}>
                    {isRw ? 'Ubutumwa bwawe' : 'Your Message'} *
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder={
                      isRw
                        ? 'Andika ubutumwa bwawe hano neza...'
                        : 'Please describe how we can assist you...'
                    }
                    value={formState.message}
                    onChange={(e) => setFormState({ ...formState, message: e.target.value })}
                    className="input"
                    style={{ width: '100%', resize: 'vertical' }}
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-lg"
                  style={{ width: '100%', justifyContent: 'center', fontWeight: 700, borderRadius: 'var(--radius-xl)', marginTop: '8px' }}
                >
                  <Send size={18} />
                  <span>
                    {isRw
                      ? contactConfig.directMessageBtnTextRw || 'Ohereza'
                      : contactConfig.directMessageBtnText || 'Submit'}
                  </span>
                </button>
              </form>
            )}
          </div>
        </section>
      )}

      {/* Social Media Platforms (Follow Us) */}
      {contactConfig.socialLinksEnabled !== false && activeSocialLinks.length > 0 && (
        <section style={{ position: 'relative', zIndex: 1, padding: 'clamp(16px, 3vw, 24px) clamp(14px, 4vw, 24px) clamp(48px, 7vw, 80px) clamp(14px, 4vw, 24px)', maxWidth: '1240px', margin: '0 auto', width: '100%' }}>
          <div style={{ textAlign: 'center', marginBottom: '28px' }}>
            <h2 style={{ fontSize: 'clamp(1.45rem, 3.5vw, 1.85rem)', fontWeight: 800, marginBottom: '8px', color: isDark ? '#ffffff' : '#0f172a' }}>
              {isRw ? contactConfig.socialLinksTitleRw || 'Dukurikire' : contactConfig.socialLinksTitle || 'Follow Us'}
            </h2>
            <p style={{ color: isDark ? '#94a3b8' : '#64748b', maxWidth: '600px', margin: '0 auto', fontSize: '0.98rem' }}>
              {isRw
                ? contactConfig.socialLinksSubtitleRw || DEFAULT_PUBLIC_CONTACT.socialLinksSubtitleRw
                : contactConfig.socialLinksSubtitle || DEFAULT_PUBLIC_CONTACT.socialLinksSubtitle}
            </p>
          </div>

          <div
            style={{
              maxWidth: '960px',
              margin: '0 auto',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(250px, 100%), 1fr))',
              gap: 'clamp(24px, 5vw, 44px) clamp(24px, 6vw, 64px)',
              justifyItems: 'center',
            }}
          >
            {activeSocialLinks.map((soc) => (
                <a
                  key={soc.id}
                  href={soc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '14px',
                    textDecoration: 'none',
                    padding: '8px 6px',
                    transition: 'transform 0.15s ease',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {renderSocialIcon(soc.platform, isDark)}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '1.08rem', fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
                      {soc.label}
                    </div>
                    <div style={{ fontSize: '0.88rem', color: isDark ? '#94a3b8' : '#475569', marginTop: '1px' }}>
                      {soc.handle}
                    </div>
                  </div>
                </a>
            ))}
          </div>
        </section>
      )}

      <Footer />
    </div>
  );
};
