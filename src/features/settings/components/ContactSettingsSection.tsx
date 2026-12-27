import React, { useMemo, useState } from 'react';
import {
  PhoneCall,
  Layout,
  MapPin,
  Share2,
  Users,
  MessageSquare,
  ChevronUp,
  ChevronDown,
  Plus,
  Trash2,
  RotateCcw,
  Upload,
  Pencil,
  X,
} from 'lucide-react';
import type {
  PlatformEnvironmentConfig,
  PublicContactConfig,
  ContactInfoCardItem,
  SocialPlatformItem,
  SocialPlatformType,
  ContactTeamMember,
} from '../types';
import {
  DEFAULT_PUBLIC_CONTACT,
  DEFAULT_CONTACT_CARDS,
  DEFAULT_SOCIAL_LINKS,
  DEFAULT_TEAM_MEMBERS,
} from '../hooks/useAdminSettingsData';
import { persistPlatformConfigToLocal, savePlatformConfigSection } from '../../../utils/platformConfigStore';
import { validateAndConvertImage, uploadSchoolMedia } from '../utils/schoolProgramMediaHelper';
import { useTranslation } from '../../../context/I18nContext';
import { useTheme } from '../../../context/ThemeContext';

interface ContactSettingsSectionProps {
  platformConfig: PlatformEnvironmentConfig;
  setPlatformConfig: React.Dispatch<React.SetStateAction<PlatformEnvironmentConfig>>;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export const ContactSettingsSection: React.FC<ContactSettingsSectionProps> = ({
  platformConfig,
  setPlatformConfig,
  showToast,
}) => {
  const { language } = useTranslation();
  const { theme } = useTheme();
  const isRw = language === 'rw';
  const isDark = theme === 'dark';

  const [sectionTab, setSectionTab] = useState<'hero' | 'info' | 'social' | 'team' | 'form'>('hero');
  const [contentLang, setContentLang] = useState<'en' | 'rw'>('en');
  const [editingPhotoMemberId, setEditingPhotoMemberId] = useState<string | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<{ url: string; name: string } | null>(null);

  const currentContact: PublicContactConfig = useMemo(() => {
    const incoming = platformConfig.publicContact;
    return {
      ...DEFAULT_PUBLIC_CONTACT,
      ...(incoming || {}),
      contactCards:
        Array.isArray(incoming?.contactCards) && incoming.contactCards.length > 0
          ? incoming.contactCards
          : DEFAULT_CONTACT_CARDS,
      socialLinks:
        Array.isArray(incoming?.socialLinks)
          ? incoming.socialLinks
          : DEFAULT_SOCIAL_LINKS,
      teamMembers:
        Array.isArray(incoming?.teamMembers)
          ? incoming.teamMembers
          : DEFAULT_TEAM_MEMBERS,
    };
  }, [platformConfig.publicContact]);

  const persistContactPatch = (patch: Partial<PublicContactConfig>, toastMsg?: string) => {
    const nextContact: PublicContactConfig = {
      ...currentContact,
      ...patch,
    };
    const nextConfig: PlatformEnvironmentConfig = {
      ...platformConfig,
      publicContact: nextContact,
    };
    setPlatformConfig(nextConfig);
    try {
      persistPlatformConfigToLocal(nextConfig);
      window.dispatchEvent(new CustomEvent('sifo_platform_config_updated', { detail: nextConfig }));
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const ch = new BroadcastChannel('sifo_platform_sync');
        ch.postMessage({ publicContact: nextContact });
        ch.close();
      }
      savePlatformConfigSection('publicContact', nextContact).catch(() => {});
      if (import.meta.env.DEV) {
        fetch('/platform-settings-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(nextConfig),
        }).catch(() => {});
      }
    } catch (e) {
      console.warn('Failed to persist contact settings', e);
    }
    if (toastMsg) showToast(toastMsg, 'success');
  };

  const contactCards = currentContact.contactCards || DEFAULT_CONTACT_CARDS;
  const socialLinks = currentContact.socialLinks || DEFAULT_SOCIAL_LINKS;
  const teamMembers = currentContact.teamMembers || DEFAULT_TEAM_MEMBERS;

  const moveItem = <T,>(list: T[], idx: number, dir: 'up' | 'down'): T[] => {
    const target = dir === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= list.length) return list;
    const next = [...list];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    return next;
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '0.75rem',
    fontWeight: 700,
    marginBottom: '4px',
    color: isDark ? '#94a3b8' : '#64748b',
  };

  const itemCardStyle: React.CSSProperties = {
    padding: '16px',
    borderRadius: '12px',
    border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0',
    background: isDark ? 'rgba(15, 23, 42, 0.5)' : '#f8fafc',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  };

  return (
    <div
      className="glass-panel"
      style={{
        width: '100%',
        padding: '24px',
        borderRadius: '16px',
        border: isDark ? '1px solid var(--border-subtle)' : '1px solid #e2e8f0',
        background: isDark ? 'rgba(255, 255, 255, 0.02)' : '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
      }}
    >
      {/* Header & Language Switcher */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'rgba(56, 189, 248, 0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid rgba(56, 189, 248, 0.25)',
            }}
          >
            <PhoneCall size={20} color="#38bdf8" />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
              {isRw ? 'Twandikire' : 'Contact Us'}
            </h3>
            <div style={{ fontSize: '0.78rem', color: isDark ? '#94a3b8' : '#64748b', marginTop: '2px' }}>
              {isRw
                ? 'Hindura amakuru yo kutwandikira, imbuga nkoranyambaga, itsinda, na fomu.'
                : 'Manage Contact info, social media platforms, Meet the Team, and direct message form.'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '4px', padding: '3px', borderRadius: '8px', background: isDark ? 'rgba(0,0,0,0.3)' : '#e2e8f0' }}>
            {(['en', 'rw'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setContentLang(lang)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '6px',
                  border: 'none',
                  background: contentLang === lang ? (isDark ? 'rgba(56, 189, 248, 0.25)' : '#ffffff') : 'transparent',
                  color: contentLang === lang ? (isDark ? '#38bdf8' : '#0284c7') : isDark ? '#94a3b8' : '#64748b',
                  fontWeight: contentLang === lang ? 700 : 500,
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                }}
              >
                {lang === 'en' ? 'English' : 'Kinyarwanda'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => persistContactPatch(DEFAULT_PUBLIC_CONTACT, isRw ? 'Byasubijwe ku ibanze' : 'Contact settings reset')}
            className="btn btn-secondary btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <RotateCcw size={13} />
            <span>{isRw ? 'Subiza ku Ibanze' : 'Reset'}</span>
          </button>
        </div>
      </div>

      {/* Sub-Section Tabs */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {(
          [
            { id: 'hero' as const, label: isRw ? 'Umutwe' : 'Hero', icon: <Layout size={14} /> },
            { id: 'info' as const, label: isRw ? 'Amakuru' : 'Contact Info', icon: <MapPin size={14} /> },
            { id: 'social' as const, label: isRw ? 'Imbuga' : 'Social Media', icon: <Share2 size={14} /> },
            { id: 'team' as const, label: isRw ? 'Itsinda' : 'Meet the Team', icon: <Users size={14} /> },
            { id: 'form' as const, label: isRw ? 'Fomu' : 'Message Form', icon: <MessageSquare size={14} /> },
          ]
        ).map((tab) => {
          const active = sectionTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSectionTab(tab.id)}
              className="btn btn-secondary btn-sm"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                borderColor: active ? '#0284c7' : undefined,
                color: active ? (isDark ? '#38bdf8' : '#0284c7') : undefined,
                fontWeight: active ? 700 : 600,
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. HERO */}
      {sectionTab === 'hero' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
            <div>
              <label style={labelStyle}>Hero Title ({contentLang.toUpperCase()})</label>
              <input
                type="text"
                className="input"
                value={contentLang === 'en' ? currentContact.heroTitle || '' : currentContact.heroTitleRw || ''}
                onChange={(e) =>
                  persistContactPatch(contentLang === 'en' ? { heroTitle: e.target.value } : { heroTitleRw: e.target.value })
                }
                style={{ width: '100%', fontSize: '0.84rem' }}
              />
            </div>
            <div>
              <label style={labelStyle}>Hero Highlight ({contentLang.toUpperCase()})</label>
              <input
                type="text"
                className="input"
                value={contentLang === 'en' ? currentContact.heroHighlight || '' : currentContact.heroHighlightRw || ''}
                onChange={(e) =>
                  persistContactPatch(
                    contentLang === 'en' ? { heroHighlight: e.target.value } : { heroHighlightRw: e.target.value }
                  )
                }
                style={{ width: '100%', fontSize: '0.84rem' }}
              />
            </div>
          </div>

          <div>
            <label style={labelStyle}>Hero Subtitle ({contentLang.toUpperCase()})</label>
            <textarea
              rows={3}
              className="input"
              value={contentLang === 'en' ? currentContact.heroSubtitle || '' : currentContact.heroSubtitleRw || ''}
              onChange={(e) =>
                persistContactPatch(
                  contentLang === 'en' ? { heroSubtitle: e.target.value } : { heroSubtitleRw: e.target.value }
                )
              }
              style={{ width: '100%', fontSize: '0.84rem', resize: 'vertical' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
            <div>
              <label style={labelStyle}>WhatsApp Number (digits only, e.g. 250788123456)</label>
              <input
                type="text"
                className="input"
                value={currentContact.whatsappNumber || ''}
                onChange={(e) => persistContactPatch({ whatsappNumber: e.target.value })}
                style={{ width: '100%', fontSize: '0.84rem' }}
              />
            </div>
            <div>
              <label style={labelStyle}>WhatsApp Button ({contentLang.toUpperCase()})</label>
              <input
                type="text"
                className="input"
                value={contentLang === 'en' ? currentContact.whatsappBtnText || '' : currentContact.whatsappBtnTextRw || ''}
                onChange={(e) =>
                  persistContactPatch(
                    contentLang === 'en' ? { whatsappBtnText: e.target.value } : { whatsappBtnTextRw: e.target.value }
                  )
                }
                style={{ width: '100%', fontSize: '0.84rem' }}
              />
            </div>
          </div>
        </div>
      )}

      {/* 2. CONTACT INFO */}
      {sectionTab === 'info' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Primary / Footer Contact Details */}
          <div style={itemCardStyle}>
            <div style={{ fontSize: '0.86rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
              {isRw ? 'Amakuru y\'Ibanze & Footer' : 'Primary & Footer Details'}
            </div>

            <div>
              <label style={labelStyle}>Footer Summary ({contentLang.toUpperCase()})</label>
              <textarea
                rows={2}
                className="input"
                value={contentLang === 'en' ? currentContact.brandDescription || '' : currentContact.brandDescriptionRw || ''}
                onChange={(e) =>
                  persistContactPatch(
                    contentLang === 'en' ? { brandDescription: e.target.value } : { brandDescriptionRw: e.target.value }
                  )
                }
                style={{ width: '100%', fontSize: '0.84rem', resize: 'vertical' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
              <div>
                <label style={labelStyle}>Address ({contentLang.toUpperCase()})</label>
                <input
                  type="text"
                  className="input"
                  value={contentLang === 'en' ? currentContact.address || '' : currentContact.addressRw || ''}
                  onChange={(e) =>
                    persistContactPatch(contentLang === 'en' ? { address: e.target.value } : { addressRw: e.target.value })
                  }
                  style={{ width: '100%', fontSize: '0.84rem' }}
                />
              </div>
              <div>
                <label style={labelStyle}>Primary Phone</label>
                <input
                  type="text"
                  className="input"
                  value={currentContact.phone || ''}
                  onChange={(e) => persistContactPatch({ phone: e.target.value })}
                  style={{ width: '100%', fontSize: '0.84rem' }}
                />
              </div>
              <div>
                <label style={labelStyle}>Primary Email</label>
                <input
                  type="email"
                  className="input"
                  value={currentContact.email || ''}
                  onChange={(e) => persistContactPatch({ email: e.target.value })}
                  style={{ width: '100%', fontSize: '0.84rem' }}
                />
              </div>
            </div>
          </div>

          {/* Contact Info Cards */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <span style={{ fontSize: '0.86rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
              {isRw ? 'Amakarita y\'Amakuru' : 'Contact Info Cards'}
            </span>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                const newCard: ContactInfoCardItem = {
                  id: `card-${Date.now()}`,
                  icon: 'globe',
                  color: '#0284c7',
                  title: 'New Contact Channel',
                  titleRw: 'Uburyo Bushya',
                  line1: 'Detail line 1',
                  line1Rw: 'Umurongo wa 1',
                  line2: 'Detail line 2',
                  line2Rw: 'Umurongo wa 2',
                  enabled: true,
                };
                persistContactPatch(
                  { contactCards: [...contactCards, newCard] },
                  isRw ? 'Ikarita yongeweho' : 'Contact card added'
                );
              }}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Plus size={14} />
              <span>{isRw ? 'Ongeraho' : 'Add Card'}</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {contactCards.map((card, idx) => (
              <div key={card.id} style={itemCardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.86rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
                    <input
                      type="checkbox"
                      checked={card.enabled !== false}
                      onChange={(e) =>
                        persistContactPatch({
                          contactCards: contactCards.map((c) => (c.id === card.id ? { ...c, enabled: e.target.checked } : c)),
                        })
                      }
                      style={{ accentColor: '#0284c7' }}
                    />
                    <span>#{idx + 1} — {contentLang === 'en' ? card.title : card.titleRw}</span>
                  </label>

                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => persistContactPatch({ contactCards: moveItem(contactCards, idx, 'up') })}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 6px' }}
                    >
                      <ChevronUp size={14} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === contactCards.length - 1}
                      onClick={() => persistContactPatch({ contactCards: moveItem(contactCards, idx, 'down') })}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 6px' }}
                    >
                      <ChevronDown size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        persistContactPatch(
                          { contactCards: contactCards.filter((c) => c.id !== card.id) },
                          isRw ? 'Byasibwe' : 'Card removed'
                        )
                      }
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 6px', color: '#ef4444' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                  <div>
                    <label style={labelStyle}>Title ({contentLang.toUpperCase()})</label>
                    <input
                      type="text"
                      className="input"
                      value={contentLang === 'en' ? card.title : card.titleRw}
                      onChange={(e) =>
                        persistContactPatch({
                          contactCards: contactCards.map((c) =>
                            c.id === card.id
                              ? contentLang === 'en'
                                ? { ...c, title: e.target.value }
                                : { ...c, titleRw: e.target.value }
                              : c
                          ),
                        })
                      }
                      style={{ width: '100%', fontSize: '0.82rem' }}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Icon</label>
                    <select
                      className="input"
                      value={card.icon}
                      onChange={(e) =>
                        persistContactPatch({
                          contactCards: contactCards.map((c) =>
                            c.id === card.id ? { ...c, icon: e.target.value as ContactInfoCardItem['icon'] } : c
                          ),
                        })
                      }
                      style={{ width: '100%', fontSize: '0.82rem' }}
                    >
                      <option value="map_pin">Location Pin</option>
                      <option value="phone">Phone</option>
                      <option value="mail">Email</option>
                      <option value="clock">Clock / Hours</option>
                      <option value="globe">Website / Globe</option>
                      <option value="message">Message</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                  <div>
                    <label style={labelStyle}>Line 1 ({contentLang.toUpperCase()})</label>
                    <input
                      type="text"
                      className="input"
                      value={contentLang === 'en' ? card.line1 : card.line1Rw ?? card.line1}
                      onChange={(e) =>
                        persistContactPatch({
                          contactCards: contactCards.map((c) =>
                            c.id === card.id
                              ? contentLang === 'en'
                                ? { ...c, line1: e.target.value }
                                : { ...c, line1Rw: e.target.value }
                              : c
                          ),
                        })
                      }
                      style={{ width: '100%', fontSize: '0.82rem' }}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Line 2 ({contentLang.toUpperCase()})</label>
                    <input
                      type="text"
                      className="input"
                      value={contentLang === 'en' ? card.line2 : card.line2Rw ?? card.line2}
                      onChange={(e) =>
                        persistContactPatch({
                          contactCards: contactCards.map((c) =>
                            c.id === card.id
                              ? contentLang === 'en'
                                ? { ...c, line2: e.target.value }
                                : { ...c, line2Rw: e.target.value }
                              : c
                          ),
                        })
                      }
                      style={{ width: '100%', fontSize: '0.82rem' }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. SOCIAL MEDIA */}
      {sectionTab === 'social' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.86rem', fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
              <input
                type="checkbox"
                checked={currentContact.socialLinksEnabled !== false}
                onChange={(e) => persistContactPatch({ socialLinksEnabled: e.target.checked })}
                style={{ width: '16px', height: '16px', accentColor: '#0284c7' }}
              />
              <span>{isRw ? 'Erekana Imbuga Nkoranyambaga' : 'Show Social Media Section'}</span>
            </label>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                const newSoc: SocialPlatformItem = {
                  id: `soc-${Date.now()}`,
                  platform: 'linkedin',
                  label: 'LinkedIn',
                  handle: '@sifodrive',
                  url: 'https://linkedin.com',
                  enabled: true,
                };
                persistContactPatch(
                  { socialLinks: [...socialLinks, newSoc] },
                  isRw ? 'Urubuga rwongeweho' : 'Social platform added'
                );
              }}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Plus size={14} />
              <span>{isRw ? 'Ongeraho' : 'Add Platform'}</span>
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
            <div>
              <label style={labelStyle}>Section Title ({contentLang.toUpperCase()})</label>
              <input
                type="text"
                className="input"
                value={contentLang === 'en' ? currentContact.socialLinksTitle || '' : currentContact.socialLinksTitleRw || ''}
                onChange={(e) =>
                  persistContactPatch(
                    contentLang === 'en' ? { socialLinksTitle: e.target.value } : { socialLinksTitleRw: e.target.value }
                  )
                }
                style={{ width: '100%', fontSize: '0.84rem' }}
              />
            </div>
            <div>
              <label style={labelStyle}>Section Subtitle ({contentLang.toUpperCase()})</label>
              <input
                type="text"
                className="input"
                value={
                  contentLang === 'en' ? currentContact.socialLinksSubtitle || '' : currentContact.socialLinksSubtitleRw || ''
                }
                onChange={(e) =>
                  persistContactPatch(
                    contentLang === 'en'
                      ? { socialLinksSubtitle: e.target.value }
                      : { socialLinksSubtitleRw: e.target.value }
                  )
                }
                style={{ width: '100%', fontSize: '0.84rem' }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {socialLinks.map((soc, idx) => (
              <div key={soc.id} style={itemCardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.84rem', fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
                    <input
                      type="checkbox"
                      checked={soc.enabled !== false}
                      onChange={(e) =>
                        persistContactPatch({
                          socialLinks: socialLinks.map((s) => (s.id === soc.id ? { ...s, enabled: e.target.checked } : s)),
                        })
                      }
                      style={{ accentColor: '#0284c7' }}
                    />
                    <span>#{idx + 1} — {soc.label}</span>
                  </label>

                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => persistContactPatch({ socialLinks: moveItem(socialLinks, idx, 'up') })}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 6px' }}
                    >
                      <ChevronUp size={14} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === socialLinks.length - 1}
                      onClick={() => persistContactPatch({ socialLinks: moveItem(socialLinks, idx, 'down') })}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 6px' }}
                    >
                      <ChevronDown size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        persistContactPatch(
                          { socialLinks: socialLinks.filter((s) => s.id !== soc.id) },
                          isRw ? 'Byasibwe' : 'Platform removed'
                        )
                      }
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 6px', color: '#ef4444' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
                  <div>
                    <label style={labelStyle}>Platform</label>
                    <select
                      className="input"
                      value={soc.platform}
                      onChange={(e) =>
                        persistContactPatch({
                          socialLinks: socialLinks.map((s) =>
                            s.id === soc.id ? { ...s, platform: e.target.value as SocialPlatformType } : s
                          ),
                        })
                      }
                      style={{ width: '100%', fontSize: '0.82rem' }}
                    >
                      <option value="whatsapp">WhatsApp</option>
                      <option value="facebook">Facebook</option>
                      <option value="instagram">Instagram</option>
                      <option value="x">X (Twitter)</option>
                      <option value="youtube">YouTube</option>
                      <option value="linkedin">LinkedIn</option>
                      <option value="tiktok">TikTok</option>
                      <option value="telegram">Telegram</option>
                      <option value="website">Website</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Label</label>
                    <input
                      type="text"
                      className="input"
                      value={soc.label}
                      onChange={(e) =>
                        persistContactPatch({
                          socialLinks: socialLinks.map((s) => (s.id === soc.id ? { ...s, label: e.target.value } : s)),
                        })
                      }
                      style={{ width: '100%', fontSize: '0.82rem' }}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Handle / Username</label>
                    <input
                      type="text"
                      className="input"
                      value={soc.handle}
                      onChange={(e) =>
                        persistContactPatch({
                          socialLinks: socialLinks.map((s) => (s.id === soc.id ? { ...s, handle: e.target.value } : s)),
                        })
                      }
                      style={{ width: '100%', fontSize: '0.82rem' }}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Link URL</label>
                    <input
                      type="url"
                      className="input"
                      value={soc.url}
                      onChange={(e) =>
                        persistContactPatch({
                          socialLinks: socialLinks.map((s) => (s.id === soc.id ? { ...s, url: e.target.value } : s)),
                        })
                      }
                      style={{ width: '100%', fontSize: '0.82rem' }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. MEET THE TEAM */}
      {sectionTab === 'team' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.86rem', fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
              <input
                type="checkbox"
                checked={currentContact.teamEnabled !== false}
                onChange={(e) =>
                  persistContactPatch(
                    { teamEnabled: e.target.checked },
                    e.target.checked ? 'Meet the Team enabled' : 'Meet the Team disabled'
                  )
                }
                style={{ width: '16px', height: '16px', accentColor: '#0284c7' }}
              />
              <span>{isRw ? 'Erekana Igice cya "Menya Itsinda"' : 'Enable "Meet the Team" Section'}</span>
            </label>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                const newMember: ContactTeamMember = {
                  id: `team-${Date.now()}`,
                  name: 'New Team Member',
                  role: 'Specialist',
                  roleRw: 'Umuhanga',
                  bio: 'Short role description.',
                  bioRw: 'Ibisobanuro bigufi.',
                  photoUrl: '',
                  email: '',
                };
                persistContactPatch(
                  { teamMembers: [...teamMembers, newMember] },
                  isRw ? 'Umukozi yongeweho' : 'Team member added'
                );
              }}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Plus size={14} />
              <span>{isRw ? 'Ongeraho' : 'Add Member'}</span>
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
            <div>
              <label style={labelStyle}>Section Title ({contentLang.toUpperCase()})</label>
              <input
                type="text"
                className="input"
                value={contentLang === 'en' ? currentContact.teamTitle || '' : currentContact.teamTitleRw || ''}
                onChange={(e) =>
                  persistContactPatch(contentLang === 'en' ? { teamTitle: e.target.value } : { teamTitleRw: e.target.value })
                }
                style={{ width: '100%', fontSize: '0.84rem' }}
              />
            </div>
            <div>
              <label style={labelStyle}>Section Subtitle ({contentLang.toUpperCase()})</label>
              <input
                type="text"
                className="input"
                value={contentLang === 'en' ? currentContact.teamSubtitle || '' : currentContact.teamSubtitleRw || ''}
                onChange={(e) =>
                  persistContactPatch(
                    contentLang === 'en' ? { teamSubtitle: e.target.value } : { teamSubtitleRw: e.target.value }
                  )
                }
                style={{ width: '100%', fontSize: '0.84rem' }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {teamMembers.map((member, idx) => (
              <div key={member.id} style={itemCardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.86rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
                    #{idx + 1} — {member.name}
                  </span>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => persistContactPatch({ teamMembers: moveItem(teamMembers, idx, 'up') })}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 6px' }}
                    >
                      <ChevronUp size={14} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === teamMembers.length - 1}
                      onClick={() => persistContactPatch({ teamMembers: moveItem(teamMembers, idx, 'down') })}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 6px' }}
                    >
                      <ChevronDown size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        persistContactPatch(
                          { teamMembers: teamMembers.filter((m) => m.id !== member.id) },
                          isRw ? 'Yasibwe' : 'Member removed'
                        )
                      }
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 6px', color: '#ef4444' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                  <div>
                    <label style={labelStyle}>Full Name</label>
                    <input
                      type="text"
                      className="input"
                      value={member.name}
                      onChange={(e) =>
                        persistContactPatch({
                          teamMembers: teamMembers.map((m) => (m.id === member.id ? { ...m, name: e.target.value } : m)),
                        })
                      }
                      style={{ width: '100%', fontSize: '0.82rem' }}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Role ({contentLang.toUpperCase()})</label>
                    <input
                      type="text"
                      className="input"
                      value={contentLang === 'en' ? member.role : member.roleRw}
                      onChange={(e) =>
                        persistContactPatch({
                          teamMembers: teamMembers.map((m) =>
                            m.id === member.id
                              ? contentLang === 'en'
                                ? { ...m, role: e.target.value }
                                : { ...m, roleRw: e.target.value }
                              : m
                          ),
                        })
                      }
                      style={{ width: '100%', fontSize: '0.82rem' }}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Email</label>
                    <input
                      type="email"
                      className="input"
                      value={member.email || ''}
                      onChange={(e) =>
                        persistContactPatch({
                          teamMembers: teamMembers.map((m) => (m.id === member.id ? { ...m, email: e.target.value } : m)),
                        })
                      }
                      style={{ width: '100%', fontSize: '0.82rem' }}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>
                      Photo * {!member.photoUrl?.trim() && <span style={{ color: '#ef4444', marginLeft: '6px' }}>(Required)</span>}
                    </label>
                    {member.photoUrl?.trim() && editingPhotoMemberId !== member.id ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <button
                          type="button"
                          onClick={() => setPreviewPhoto({ url: member.photoUrl, name: member.name || 'Team member' })}
                          title={isRw ? 'Reba ifoto yose' : 'View full photo'}
                          style={{
                            padding: 0,
                            border: 'none',
                            background: 'transparent',
                            borderRadius: '50%',
                            cursor: 'pointer',
                            flexShrink: 0,
                            lineHeight: 0,
                          }}
                        >
                          <img
                            src={member.photoUrl}
                            alt={member.name}
                            style={{
                              width: '52px',
                              height: '52px',
                              borderRadius: '50%',
                              objectFit: 'cover',
                              objectPosition: 'center top',
                              border: isDark ? '2px solid rgba(56, 189, 248, 0.4)' : '2px solid #cbd5e1',
                              display: 'block',
                            }}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingPhotoMemberId(member.id)}
                          className="btn btn-secondary btn-sm"
                          title={isRw ? 'Hindura ifoto' : 'Edit photo'}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '6px 10px',
                          }}
                        >
                          <Pencil size={13} />
                          <span>{isRw ? 'Hindura' : 'Edit'}</span>
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <label
                          className="btn btn-secondary btn-sm"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer', flexShrink: 0 }}
                        >
                          <Upload size={13} />
                          <span>Upload</span>
                          <input
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (!file) return;
                              try {
                                const processed = await validateAndConvertImage(file);
                                const url = await uploadSchoolMedia(processed.filename, processed.dataUrl);
                                persistContactPatch({
                                  teamMembers: teamMembers.map((m) =>
                                    m.id === member.id ? { ...m, photoUrl: url } : m
                                  ),
                                });
                                setEditingPhotoMemberId(null);
                                showToast(isRw ? 'Ifoto yashyizweho' : 'Photo uploaded', 'success');
                              } catch (err: any) {
                                showToast(err?.message || 'Failed to upload photo', 'error');
                              }
                            }}
                          />
                        </label>
                        <input
                          type="text"
                          required
                          className="input"
                          value={member.photoUrl || ''}
                          onChange={(e) =>
                            persistContactPatch({
                              teamMembers: teamMembers.map((m) => (m.id === member.id ? { ...m, photoUrl: e.target.value } : m)),
                            })
                          }
                          placeholder="https://... or /uploads/..."
                          style={{
                            width: '100%',
                            fontSize: '0.82rem',
                            borderColor: !member.photoUrl?.trim() ? 'rgba(239, 68, 68, 0.5)' : undefined,
                          }}
                        />
                        {member.photoUrl?.trim() && (
                          <button
                            type="button"
                            onClick={() => setEditingPhotoMemberId(null)}
                            className="btn btn-secondary btn-sm"
                            style={{ flexShrink: 0 }}
                          >
                            Done
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label style={labelStyle}>Bio ({contentLang.toUpperCase()})</label>
                  <textarea
                    rows={2}
                    className="input"
                    value={contentLang === 'en' ? member.bio : member.bioRw}
                    onChange={(e) =>
                      persistContactPatch({
                        teamMembers: teamMembers.map((m) =>
                          m.id === member.id
                            ? contentLang === 'en'
                              ? { ...m, bio: e.target.value }
                              : { ...m, bioRw: e.target.value }
                            : m
                        ),
                      })
                    }
                    style={{ width: '100%', fontSize: '0.82rem', resize: 'vertical' }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. MESSAGE FORM */}
      {sectionTab === 'form' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.86rem', fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
            <input
              type="checkbox"
              checked={currentContact.directMessageEnabled !== false}
              onChange={(e) => persistContactPatch({ directMessageEnabled: e.target.checked })}
              style={{ width: '16px', height: '16px', accentColor: '#0284c7' }}
            />
            <span>{isRw ? 'Erekana Fomu yo Kohereza Ubutumwa' : 'Show Send Direct Message Form'}</span>
          </label>

          <div>
            <label style={labelStyle}>Form Title ({contentLang.toUpperCase()})</label>
            <input
              type="text"
              className="input"
              value={contentLang === 'en' ? currentContact.directMessageTitle || '' : currentContact.directMessageTitleRw || ''}
              onChange={(e) =>
                persistContactPatch(
                  contentLang === 'en' ? { directMessageTitle: e.target.value } : { directMessageTitleRw: e.target.value }
                )
              }
              style={{ width: '100%', fontSize: '0.84rem' }}
            />
          </div>

          <div>
            <label style={labelStyle}>Form Subtitle ({contentLang.toUpperCase()})</label>
            <textarea
              rows={2}
              className="input"
              value={
                contentLang === 'en' ? currentContact.directMessageSubtitle || '' : currentContact.directMessageSubtitleRw || ''
              }
              onChange={(e) =>
                persistContactPatch(
                  contentLang === 'en'
                    ? { directMessageSubtitle: e.target.value }
                    : { directMessageSubtitleRw: e.target.value }
                )
              }
              style={{ width: '100%', fontSize: '0.84rem', resize: 'vertical' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
            <div>
              <label style={labelStyle}>Submit Button ({contentLang.toUpperCase()})</label>
              <input
                type="text"
                className="input"
                value={
                  contentLang === 'en' ? currentContact.directMessageBtnText || '' : currentContact.directMessageBtnTextRw || ''
                }
                onChange={(e) =>
                  persistContactPatch(
                    contentLang === 'en'
                      ? { directMessageBtnText: e.target.value }
                      : { directMessageBtnTextRw: e.target.value }
                  )
                }
                style={{ width: '100%', fontSize: '0.84rem' }}
              />
            </div>
            <div>
              <label style={labelStyle}>Success Heading ({contentLang.toUpperCase()})</label>
              <input
                type="text"
                className="input"
                value={
                  contentLang === 'en'
                    ? currentContact.directMessageSuccessTitle || ''
                    : currentContact.directMessageSuccessTitleRw || ''
                }
                onChange={(e) =>
                  persistContactPatch(
                    contentLang === 'en'
                      ? { directMessageSuccessTitle: e.target.value }
                      : { directMessageSuccessTitleRw: e.target.value }
                  )
                }
                style={{ width: '100%', fontSize: '0.84rem' }}
              />
            </div>
          </div>
        </div>
      )}

      {previewPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewPhoto.name}
          onClick={() => setPreviewPhoto(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(15, 23, 42, 0.82)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'relative',
              maxWidth: '90vw',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <button
              type="button"
              onClick={() => setPreviewPhoto(null)}
              aria-label={isRw ? 'Funga' : 'Close'}
              style={{
                position: 'absolute',
                top: '-14px',
                right: '-14px',
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                background: 'rgba(15, 23, 42, 0.9)',
                color: '#f8fafc',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={18} />
            </button>
            <img
              src={previewPhoto.url}
              alt={previewPhoto.name}
              style={{
                maxWidth: '90vw',
                maxHeight: '80vh',
                objectFit: 'contain',
                borderRadius: '12px',
                boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
                background: '#0f172a',
              }}
            />
            {previewPhoto.name && (
              <span style={{ color: '#e2e8f0', fontSize: '0.9rem', fontWeight: 600 }}>
                {previewPhoto.name}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
