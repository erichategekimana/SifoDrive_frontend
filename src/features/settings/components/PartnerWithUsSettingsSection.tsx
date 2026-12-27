import React, { useMemo, useState } from 'react';
import {
  Handshake,
  ChevronUp,
  ChevronDown,
  X,
  Plus,
  Building2,
  Award,
  Trash2,
  RotateCcw,
  Layout,
  Layers,
  ClipboardList,
} from 'lucide-react';
import type {
  PlatformEnvironmentConfig,
  PublicPartnerWithUsConfig,
  PartnerTypeItem,
  AgentApplicationFieldKey,
  InstitutionRegistrationFieldKey,
} from '../types';
import {
  ALL_AGENT_FORM_FIELD_KEYS,
  ALL_INSTITUTION_FORM_FIELD_KEYS,
  DEFAULT_PUBLIC_PARTNER_WITH_US,
  DEFAULT_PARTNER_TYPES,
} from '../hooks/useAdminSettingsData';
import { persistPlatformConfigToLocal, savePlatformConfigSection } from '../../../utils/platformConfigStore';
import { useTranslation } from '../../../context/I18nContext';
import { useTheme } from '../../../context/ThemeContext';

interface PartnerWithUsSettingsSectionProps {
  platformConfig: PlatformEnvironmentConfig;
  setPlatformConfig: React.Dispatch<React.SetStateAction<PlatformEnvironmentConfig>>;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const AGENT_FIELD_LABELS: Record<AgentApplicationFieldKey, { labelEn: string; labelRw: string }> = {
  fullName: { labelEn: 'Full Name', labelRw: 'Amazina Yuzuye' },
  phone: { labelEn: 'Phone Number', labelRw: 'Telefone yo Kuvuganiraho' },
  email: { labelEn: 'Email Address', labelRw: 'Imeri (Email)' },
  nationalId: { labelEn: 'National ID (16 Digits)', labelRw: "Nomero y'Indangamuntu (16)" },
  businessName: { labelEn: 'Business / Agency Name', labelRw: "Izina ry'Ibiro / Kiosk" },
  district: { labelEn: 'District', labelRw: 'Akarere (District)' },
  sector: { labelEn: 'Sector', labelRw: 'Umurenge (Sector)' },
  notes: { labelEn: 'Additional Notes', labelRw: 'Ibindi Bisobanuro' },
};

const INSTITUTION_FIELD_LABELS: Record<InstitutionRegistrationFieldKey, { labelEn: string; labelRw: string }> = {
  institutionName: { labelEn: 'Institution / Academy Name', labelRw: "Izina ry'Ishuri cyangwa Ikigo" },
  contactPerson: { labelEn: 'Contact Person & Title', labelRw: "Amazina y'Uhagarariye Ikigo" },
  phone: { labelEn: 'Phone Number', labelRw: "Telefone y'Akazi" },
  email: { labelEn: 'Official Email', labelRw: 'Imeri (Email)' },
  institutionType: { labelEn: 'Institution Type', labelRw: "Ubwoko bw'Ikigo" },
  studentVolume: { labelEn: 'Estimated Monthly Students', labelRw: "Umubare w'Abanyeshuri ku Kwezi" },
  notes: { labelEn: 'Specific Needs or Integration Inquiries', labelRw: "Icyo Wifuza By'umwihariko" },
};

export const PartnerWithUsSettingsSection: React.FC<PartnerWithUsSettingsSectionProps> = ({
  platformConfig,
  setPlatformConfig,
  showToast,
}) => {
  const { language } = useTranslation();
  const { theme } = useTheme();
  const isRw = language === 'rw';
  const isDark = theme === 'dark';

  const [sectionTab, setSectionTab] = useState<'hero' | 'types' | 'forms'>('hero');
  const [contentLang, setContentLang] = useState<'en' | 'rw'>('en');
  const [activeFormTab, setActiveFormTab] = useState<'agent' | 'institution'>('agent');

  const currentPartnerConfig: PublicPartnerWithUsConfig = useMemo(() => {
    const incoming = platformConfig.publicPartnerWithUs;
    return {
      ...DEFAULT_PUBLIC_PARTNER_WITH_US,
      ...(incoming || {}),
      partnershipTypes:
        Array.isArray(incoming?.partnershipTypes) && incoming.partnershipTypes.length > 0
          ? incoming.partnershipTypes
          : DEFAULT_PARTNER_TYPES,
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
  }, [platformConfig.publicPartnerWithUs]);

  const persistPartnerPatch = (patch: Partial<PublicPartnerWithUsConfig>, toastMsg?: string) => {
    const nextPartner: PublicPartnerWithUsConfig = {
      ...currentPartnerConfig,
      ...patch,
    };
    const nextConfig: PlatformEnvironmentConfig = {
      ...platformConfig,
      publicPartnerWithUs: nextPartner,
    };
    setPlatformConfig(nextConfig);
    try {
      persistPlatformConfigToLocal(nextConfig);
      window.dispatchEvent(new CustomEvent('sifo_platform_config_updated', { detail: nextConfig }));
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const ch = new BroadcastChannel('sifo_platform_sync');
        ch.postMessage({ publicPartnerWithUs: nextPartner });
        ch.close();
      }
      savePlatformConfigSection('publicPartnerWithUs', nextPartner).catch(() => {});
      if (import.meta.env.DEV) {
        fetch('/platform-settings-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(nextConfig),
        }).catch(() => {});
      }
    } catch (e) {
      console.warn('Failed to persist partner-with-us settings', e);
    }
    if (toastMsg) showToast(toastMsg, 'success');
  };

  // ── Partnership Types Helpers ──
  const partnerTypes = currentPartnerConfig.partnershipTypes || DEFAULT_PARTNER_TYPES;

  const handleUpdateType = (id: string, patch: Partial<PartnerTypeItem>) => {
    const next = partnerTypes.map((t) => (t.id === id ? { ...t, ...patch } : t));
    persistPartnerPatch({ partnershipTypes: next });
  };

  const handleMoveType = (index: number, direction: 'up' | 'down') => {
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= partnerTypes.length) return;
    const next = [...partnerTypes];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    persistPartnerPatch({ partnershipTypes: next });
  };

  const handleAddType = () => {
    const newItem: PartnerTypeItem = {
      id: `partner-type-${Date.now()}`,
      icon: 'handshake',
      color: '#0284c7',
      badge: 'New Partner Type',
      badgeRw: 'Ubufatanye Bushya',
      title: 'New Partnership Type',
      titleRw: 'Ubwoko Bushya bw\'Ubufatanye',
      desc: 'Describe how this partner collaborates with Sifo Drive.',
      descRw: 'Sobanura uko uyu mufatanyabikorwa akorana na Sifo Drive.',
      benefits: ['Key benefit 1', 'Key benefit 2'],
      benefitsRw: ['Inyungu ya 1', 'Inyungu ya 2'],
    };
    persistPartnerPatch(
      { partnershipTypes: [...partnerTypes, newItem] },
      isRw ? 'Ubwoko bushya bwongeweho' : 'Partnership type added'
    );
  };

  const handleDeleteType = (id: string) => {
    persistPartnerPatch(
      { partnershipTypes: partnerTypes.filter((t) => t.id !== id) },
      isRw ? 'Bwasibwe' : 'Partnership type removed'
    );
  };

  // ── Forms Helpers ──
  const isAgentTab = activeFormTab === 'agent';
  const allKeys: string[] = isAgentTab ? ALL_AGENT_FORM_FIELD_KEYS : ALL_INSTITUTION_FORM_FIELD_KEYS;
  const activeFields: string[] = isAgentTab
    ? currentPartnerConfig.agentFormFields || []
    : currentPartnerConfig.institutionFormFields || [];
  const inactiveFields = allKeys.filter((k) => !activeFields.includes(k));
  const isFormEnabled = isAgentTab
    ? currentPartnerConfig.agentFormEnabled !== false
    : currentPartnerConfig.institutionFormEnabled !== false;

  const getFieldLabel = (key: string) => {
    const def = isAgentTab
      ? AGENT_FIELD_LABELS[key as AgentApplicationFieldKey]
      : INSTITUTION_FIELD_LABELS[key as InstitutionRegistrationFieldKey];
    if (!def) return key;
    return isRw ? def.labelRw : def.labelEn;
  };

  const setActiveFieldsForTab = (nextFields: string[], toastMsg?: string) => {
    if (isAgentTab) {
      persistPartnerPatch({ agentFormFields: nextFields as AgentApplicationFieldKey[] }, toastMsg);
    } else {
      persistPartnerPatch({ institutionFormFields: nextFields as InstitutionRegistrationFieldKey[] }, toastMsg);
    }
  };

  const handleMoveField = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= activeFields.length) return;
    const next = [...activeFields];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    setActiveFieldsForTab(next);
  };

  const handleToggleField = (key: string) => {
    if (activeFields.includes(key)) {
      setActiveFieldsForTab(activeFields.filter((k) => k !== key));
    } else {
      setActiveFieldsForTab([...activeFields, key]);
    }
  };

  const handleToggleFormEnabled = (enabled: boolean) => {
    if (isAgentTab) {
      persistPartnerPatch(
        { agentFormEnabled: enabled },
        enabled
          ? isRw ? 'Fomu ya Agent yafunguwe' : 'Agent Registration Form enabled'
          : isRw ? 'Fomu ya Agent yahagaritswe' : 'Agent Registration Form disabled'
      );
    } else {
      persistPartnerPatch(
        { institutionFormEnabled: enabled },
        enabled
          ? isRw ? "Fomu y'Ikigo yafunguwe" : 'Institution Registration Form enabled'
          : isRw ? "Fomu y'Ikigo yahagaritswe" : 'Institution Registration Form disabled'
      );
    }
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '0.75rem',
    fontWeight: 700,
    marginBottom: '4px',
    color: isDark ? '#94a3b8' : '#64748b',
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
            <Handshake size={20} color="#38bdf8" />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
              {isRw ? 'Fatanya Natwe' : 'Partner With Us'}
            </h3>
            <div style={{ fontSize: '0.78rem', color: isDark ? '#94a3b8' : '#64748b', marginTop: '2px' }}>
              {isRw
                ? 'Hindura umutwe wa paji, ubufatanye, n\'imyanya ya fomu.'
                : 'Manage Hero text, Partnership cards, and form fields.'}
            </div>
          </div>
        </div>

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
      </div>

      {/* Sub-Section Switcher */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {(
          [
            { id: 'hero' as const, label: isRw ? 'Umutwe (Hero)' : 'Hero', icon: <Layout size={14} /> },
            { id: 'types' as const, label: isRw ? 'Ubufatanye' : 'Partnership', icon: <Layers size={14} /> },
            { id: 'forms' as const, label: isRw ? 'Fomu' : 'Forms & Fields', icon: <ClipboardList size={14} /> },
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

      {/* 1. HERO & HEADER */}
      {sectionTab === 'hero' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={labelStyle}>Primary Button Text ({contentLang.toUpperCase()})</label>
            <input
              type="text"
              className="input"
              value={contentLang === 'en' ? currentPartnerConfig.heroBtnText || '' : currentPartnerConfig.heroBtnTextRw || ''}
              onChange={(e) =>
                persistPartnerPatch(contentLang === 'en' ? { heroBtnText: e.target.value } : { heroBtnTextRw: e.target.value })
              }
              style={{ width: '100%', fontSize: '0.84rem' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
            <div>
              <label style={labelStyle}>Hero Title ({contentLang.toUpperCase()})</label>
              <input
                type="text"
                className="input"
                value={contentLang === 'en' ? currentPartnerConfig.heroTitle || '' : currentPartnerConfig.heroTitleRw || ''}
                onChange={(e) =>
                  persistPartnerPatch(contentLang === 'en' ? { heroTitle: e.target.value } : { heroTitleRw: e.target.value })
                }
                style={{ width: '100%', fontSize: '0.84rem' }}
              />
            </div>
            <div>
              <label style={labelStyle}>Hero Highlighted Text ({contentLang.toUpperCase()})</label>
              <input
                type="text"
                className="input"
                value={contentLang === 'en' ? currentPartnerConfig.heroHighlight || '' : currentPartnerConfig.heroHighlightRw || ''}
                onChange={(e) =>
                  persistPartnerPatch(contentLang === 'en' ? { heroHighlight: e.target.value } : { heroHighlightRw: e.target.value })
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
              value={contentLang === 'en' ? currentPartnerConfig.heroSubtitle || '' : currentPartnerConfig.heroSubtitleRw || ''}
              onChange={(e) =>
                persistPartnerPatch(contentLang === 'en' ? { heroSubtitle: e.target.value } : { heroSubtitleRw: e.target.value })
              }
              style={{ width: '100%', fontSize: '0.84rem', resize: 'vertical' }}
            />
          </div>
        </div>
      )}

      {/* 2. PARTNERSHIP TYPES */}
      {sectionTab === 'types' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
            <div>
              <label style={labelStyle}>Section Title ({contentLang.toUpperCase()})</label>
              <input
                type="text"
                className="input"
                value={contentLang === 'en' ? currentPartnerConfig.typesTitle || '' : currentPartnerConfig.typesTitleRw || ''}
                onChange={(e) =>
                  persistPartnerPatch(contentLang === 'en' ? { typesTitle: e.target.value } : { typesTitleRw: e.target.value })
                }
                style={{ width: '100%', fontSize: '0.84rem' }}
              />
            </div>
            <div>
              <label style={labelStyle}>Section Subtitle ({contentLang.toUpperCase()})</label>
              <input
                type="text"
                className="input"
                value={contentLang === 'en' ? currentPartnerConfig.typesSubtitle || '' : currentPartnerConfig.typesSubtitleRw || ''}
                onChange={(e) =>
                  persistPartnerPatch(contentLang === 'en' ? { typesSubtitle: e.target.value } : { typesSubtitleRw: e.target.value })
                }
                style={{ width: '100%', fontSize: '0.84rem' }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: isDark ? '#cbd5e1' : '#334155' }}>
              {isRw ? 'Amakarita y\'Ubufatanye' : 'Partnership Cards'}
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  persistPartnerPatch(
                    { partnershipTypes: DEFAULT_PARTNER_TYPES },
                    isRw ? 'Byasubijwe ku ibanze' : 'Reset partnership types to defaults'
                  )
                }
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <RotateCcw size={13} />
                <span>{isRw ? 'Subiza ku Ibanze' : 'Reset'}</span>
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleAddType}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <Plus size={14} />
                <span>{isRw ? 'Ongeraho Ubwoko' : 'Add Type'}</span>
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {partnerTypes.map((item, idx) => (
              <div
                key={item.id}
                style={{
                  padding: '16px',
                  borderRadius: '12px',
                  border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0',
                  background: isDark ? 'rgba(15, 23, 42, 0.5)' : '#f8fafc',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.86rem', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
                    #{idx + 1} — {contentLang === 'en' ? item.title : item.titleRw}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveType(idx, 'up')}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 6px' }}
                    >
                      <ChevronUp size={14} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === partnerTypes.length - 1}
                      onClick={() => handleMoveType(idx, 'down')}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 6px' }}
                    >
                      <ChevronDown size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteType(item.id)}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 6px', color: '#ef4444' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div>
                  <label style={labelStyle}>Title ({contentLang.toUpperCase()})</label>
                  <input
                    type="text"
                    className="input"
                    value={contentLang === 'en' ? item.title : item.titleRw}
                    onChange={(e) =>
                      handleUpdateType(item.id, contentLang === 'en' ? { title: e.target.value } : { titleRw: e.target.value })
                    }
                    style={{ width: '100%', fontSize: '0.82rem' }}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Description ({contentLang.toUpperCase()})</label>
                  <textarea
                    rows={2}
                    className="input"
                    value={contentLang === 'en' ? item.desc : item.descRw}
                    onChange={(e) =>
                      handleUpdateType(item.id, contentLang === 'en' ? { desc: e.target.value } : { descRw: e.target.value })
                    }
                    style={{ width: '100%', fontSize: '0.82rem', resize: 'vertical' }}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Key Points / Benefits (one per line, {contentLang.toUpperCase()})</label>
                  <textarea
                    rows={3}
                    className="input"
                    value={(contentLang === 'en' ? item.benefits : item.benefitsRw).join('\n')}
                    onChange={(e) => {
                      const lines = e.target.value.split('\n');
                      handleUpdateType(item.id, contentLang === 'en' ? { benefits: lines } : { benefitsRw: lines });
                    }}
                    style={{ width: '100%', fontSize: '0.82rem', resize: 'vertical' }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. REGISTRATION FORMS & FIELDS CONTROL */}
      {sectionTab === 'forms' && (
        <>
          {/* Form Switcher Tabs */}
          <div
            style={{
              display: 'flex',
              gap: '10px',
              flexWrap: 'wrap',
              padding: '10px 12px',
              borderRadius: '12px',
              background: isDark ? 'rgba(0, 0, 0, 0.25)' : '#f8fafc',
              border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
            }}
          >
            {(
              [
                {
                  id: 'agent' as const,
                  label: isRw ? 'Fomu ya Agent' : 'Agent Form',
                  icon: <Award size={15} />,
                },
                {
                  id: 'institution' as const,
                  label: isRw ? 'Fomu y\'Ikigo' : 'Institution Form',
                  icon: <Building2 size={15} />,
                },
              ]
            ).map((tab) => {
              const isSelected = activeFormTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFormTab(tab.id)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '10px',
                    border: isSelected
                      ? isDark
                        ? '1px solid #38bdf8'
                        : '1px solid #0284c7'
                      : isDark
                      ? '1px solid rgba(255, 255, 255, 0.1)'
                      : '1px solid #cbd5e1',
                    background: isSelected
                      ? isDark
                        ? 'rgba(56, 189, 248, 0.18)'
                        : '#0284c7'
                      : isDark
                      ? 'rgba(255, 255, 255, 0.04)'
                      : '#ffffff',
                    color: isSelected ? '#ffffff' : isDark ? '#cbd5e1' : '#475569',
                    fontSize: '0.82rem',
                    fontWeight: isSelected ? 700 : 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Form Visibility + Quick Actions Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              padding: '12px 16px',
              borderRadius: '12px',
              background: isDark ? 'rgba(255, 255, 255, 0.02)' : '#f8fafc',
              border: isDark ? '1px solid rgba(255, 255, 255, 0.06)' : '1px solid #e2e8f0',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  color: isDark ? '#ffffff' : '#0f172a',
                }}
              >
                <input
                  type="checkbox"
                  checked={isFormEnabled}
                  onChange={(e) => handleToggleFormEnabled(e.target.checked)}
                  style={{ width: '16px', height: '16px', accentColor: '#0284c7', cursor: 'pointer' }}
                />
                <span>{isRw ? 'Erekana iyi fomu ku rubuga' : 'Show this form on public page'}</span>
              </label>

              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: isDark ? '#94a3b8' : '#64748b' }}>
                {activeFields.length} / {allKeys.length}{' '}
                {isRw ? 'imyanya ikora (kuva kuri #1)' : 'fields active (ordered 1 to last)'}
              </span>
            </div>

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setActiveFieldsForTab([...allKeys], isRw ? 'Imyanya yose yafunguwe' : 'All fields enabled')}
                style={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  border: isDark ? '1px solid rgba(56, 189, 248, 0.3)' : '1px solid #bae6fd',
                  background: isDark ? 'rgba(56, 189, 248, 0.1)' : '#f0f9ff',
                  color: isDark ? '#38bdf8' : '#0284c7',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {isRw ? 'Fungura Byose' : 'Enable All'}
              </button>
              <button
                type="button"
                onClick={() => setActiveFieldsForTab([], isRw ? 'Imyanya yose yafunzwe' : 'All fields disabled')}
                style={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #e2e8f0',
                  background: isDark ? 'rgba(255, 255, 255, 0.04)' : '#f1f5f9',
                  color: isDark ? '#94a3b8' : '#64748b',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {isRw ? 'Funga Byose' : 'Disable All'}
              </button>
              <button
                type="button"
                onClick={() => setActiveFieldsForTab([...allKeys], isRw ? 'Byasubijwe ku ibanze' : 'Reset to default fields & order')}
                style={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #e2e8f0',
                  background: isDark ? 'rgba(255, 255, 255, 0.04)' : '#f1f5f9',
                  color: isDark ? '#94a3b8' : '#64748b',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {isRw ? 'Subiza ku Ibanze' : 'Reset'}
              </button>
            </div>
          </div>

          {/* Active Ordered Fields */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {activeFields.length === 0 ? (
              <div
                style={{
                  padding: '24px 16px',
                  textAlign: 'center',
                  color: isDark ? '#94a3b8' : '#64748b',
                  fontSize: '0.84rem',
                  background: isDark ? 'rgba(255, 255, 255, 0.02)' : '#f8fafc',
                  borderRadius: '10px',
                  border: isDark ? '1px dashed rgba(255, 255, 255, 0.1)' : '1px dashed #cbd5e1',
                }}
              >
                {isRw
                  ? 'Nta myanya iratoranywa kuri iyi fomu. Kanda ku myanya yo hasi kugira ngo uyongereho.'
                  : 'No fields active for this form. Click any inactive field below to add it.'}
              </div>
            ) : (
              activeFields.map((fieldKey, idx) => (
                <div
                  key={fieldKey}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: isDark ? '1px solid rgba(56, 189, 248, 0.25)' : '1px solid #bae6fd',
                    background: isDark ? 'rgba(56, 189, 248, 0.05)' : '#f0f9ff',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <span
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '6px',
                        background: isDark ? 'rgba(56, 189, 248, 0.2)' : '#0284c7',
                        color: isDark ? '#38bdf8' : '#ffffff',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      #{idx + 1}
                    </span>
                    <span style={{ fontSize: '0.86rem', fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
                      {getFieldLabel(fieldKey)}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveField(idx, 'up')}
                      style={{
                        width: '26px',
                        height: '26px',
                        borderRadius: '6px',
                        border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #cbd5e1',
                        background: isDark ? 'rgba(255, 255, 255, 0.05)' : '#ffffff',
                        color: idx === 0 ? (isDark ? '#475569' : '#cbd5e1') : isDark ? '#cbd5e1' : '#334155',
                        cursor: idx === 0 ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: 0,
                      }}
                    >
                      <ChevronUp size={14} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === activeFields.length - 1}
                      onClick={() => handleMoveField(idx, 'down')}
                      style={{
                        width: '26px',
                        height: '26px',
                        borderRadius: '6px',
                        border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #cbd5e1',
                        background: isDark ? 'rgba(255, 255, 255, 0.05)' : '#ffffff',
                        color:
                          idx === activeFields.length - 1
                            ? isDark
                              ? '#475569'
                              : '#cbd5e1'
                            : isDark
                            ? '#cbd5e1'
                            : '#334155',
                        cursor: idx === activeFields.length - 1 ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: 0,
                      }}
                    >
                      <ChevronDown size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleField(fieldKey)}
                      style={{
                        width: '26px',
                        height: '26px',
                        borderRadius: '6px',
                        border: isDark ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid #fecaca',
                        background: isDark ? 'rgba(239, 68, 68, 0.1)' : '#fef2f2',
                        color: '#ef4444',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: 0,
                      }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Inactive Fields */}
          {inactiveFields.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '8px' }}>
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: isDark ? '#94a3b8' : '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {isRw ? 'Imyanya itagaragara (Kanda wongereho)' : 'Available Inactive Fields (Click to Add)'}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {inactiveFields.map((fieldKey) => (
                  <button
                    key={fieldKey}
                    type="button"
                    onClick={() => handleToggleField(fieldKey)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: isDark ? '1px dashed rgba(255, 255, 255, 0.18)' : '1px dashed #cbd5e1',
                      background: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc',
                      color: isDark ? '#cbd5e1' : '#334155',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <Plus size={13} />
                    <span>{getFieldLabel(fieldKey)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
