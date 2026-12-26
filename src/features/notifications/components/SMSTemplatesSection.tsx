import React, { useState, useMemo } from 'react';
import {
  ArrowRight,
  Plus,
  Edit3,
  Trash2,
  Sparkles,
  Power,
  Search,
  X,
  Save,
} from 'lucide-react';
import { Badge } from '../../../components/common/Badge';
import type { SMSTemplateItem } from '../../../core/services/AdminService';

const AUTOMATED_EVENT_OPTIONS = [
  {
    value: 'SERVICE_BOOKED',
    label: 'Service Booking Confirmation',
    automated: true,
    variables: ['{name}', '{service_name}', '{reference}'],
    sample: { name: 'Jean Mugisha', service_name: 'Irembo (Category B)', reference: 'BKG-2026-0042' },
  },
  {
    value: 'AGENT_APPLICATION_RECEIVED',
    label: 'Agent Registration Confirmation',
    automated: true,
    variables: ['{name}', '{reference}', '{business_name}', '{district}'],
    sample: { name: 'Claude Kamanzi', reference: 'AGT-8F21A90C', business_name: 'Kigali Hub', district: 'Gasabo' },
  },
  {
    value: 'INSTITUTION_REGISTRATION_RECEIVED',
    label: 'Institution Registration Confirmation',
    automated: true,
    variables: ['{contact_person}', '{institution_name}', '{reference}'],
    sample: { contact_person: 'Alice Uwase', institution_name: 'Kigali Driving School', reference: 'ENT-4C90B12A' },
  },
  {
    value: 'OTP',
    label: 'OTP Verification Code',
    automated: true,
    variables: ['{purpose_label}', '{otp_code}', '{expiry_minutes}'],
    sample: { purpose_label: 'Kwemeza konti', otp_code: '482910', expiry_minutes: '10' },
  },
  {
    value: 'PAYMENT_SUCCESS',
    label: 'Payment Received',
    automated: true,
    variables: ['{amount_rwf}', '{transaction_ref}'],
    sample: { amount_rwf: '50,000', transaction_ref: 'TXN-90218' },
  },
  {
    value: 'PAYMENT_FAILED',
    label: 'Payment Failed',
    automated: true,
    variables: ['{amount_rwf}'],
    sample: { amount_rwf: '50,000' },
  },
  {
    value: 'BOOKING_QUEUED',
    label: 'Irembo Slot Queued',
    automated: true,
    variables: ['{application_number}'],
    sample: { application_number: 'BKG-2026-0042' },
  },
  {
    value: 'BOOKING_CONFIRMED',
    label: 'Irembo Slot Confirmed',
    automated: true,
    variables: ['{test_date}', '{test_center}', '{irembo_ref}'],
    sample: { test_date: '2026-12-30', test_center: 'Busanza', irembo_ref: 'IRM-77120' },
  },
  {
    value: 'BOOKING_REMINDER',
    label: 'Physical Exam Reminder',
    automated: true,
    variables: ['{test_date}', '{test_center}'],
    sample: { test_date: '2026-12-30', test_center: 'Busanza' },
  },
  {
    value: 'LIVE_CLASS_REMINDER',
    label: 'Live Class Reminder',
    automated: true,
    variables: ['{meet_link}'],
    sample: { meet_link: 'https://meet.google.com/abc-defg-hij' },
  },
  {
    value: 'GENERAL',
    label: 'General Notice',
    automated: false,
    variables: ['{name}', '{reference}'],
    sample: { name: 'Jean Mugisha', reference: 'REF-001' },
  },
] as const;

const getEventMeta = (type?: string) =>
  AUTOMATED_EVENT_OPTIONS.find((e) => e.value === type) || AUTOMATED_EVENT_OPTIONS[AUTOMATED_EVENT_OPTIONS.length - 1];

const renderPreview = (body: string, sample: Record<string, string>) =>
  body.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key) => (sample[key] !== undefined ? sample[key] : match));

export interface TemplateFormPayload {
  template_code: string;
  notification_type: string;
  language: string;
  title_template: string;
  body_template: string;
  description: string;
  is_active: boolean;
}

interface SMSTemplatesSectionProps {
  templates: SMSTemplateItem[];
  isSeedingTemplates: boolean;
  savingTemplateId: string | null;
  onUseTemplate: (tpl: SMSTemplateItem) => void;
  onSeedDefaults: () => Promise<void>;
  onSaveTemplate: (id: string | null, payload: TemplateFormPayload) => Promise<boolean>;
  onToggleTemplateActive: (tpl: SMSTemplateItem) => Promise<void>;
  onDeleteTemplate: (tpl: SMSTemplateItem) => Promise<void>;
}

export const SMSTemplatesSection: React.FC<SMSTemplatesSectionProps> = ({
  templates,
  isSeedingTemplates,
  savingTemplateId,
  onUseTemplate,
  onSeedDefaults,
  onSaveTemplate,
  onToggleTemplateActive,
  onDeleteTemplate,
}) => {
  const [langFilter, setLangFilter] = useState<'ALL' | 'rw' | 'en'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState<TemplateFormPayload>({
    template_code: '',
    notification_type: 'SERVICE_BOOKED',
    language: 'rw',
    title_template: '',
    body_template: '',
    description: '',
    is_active: true,
  });
  const [isSubmittingModal, setIsSubmittingModal] = useState(false);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return templates.filter((tpl) => {
      const matchesLang = langFilter === 'ALL' || (tpl.language || 'rw').toLowerCase() === langFilter;
      const matchesSearch =
        !q ||
        (tpl.template_code || tpl.code || '').toLowerCase().includes(q) ||
        (tpl.notification_type || '').toLowerCase().includes(q) ||
        (tpl.body_template || tpl.body || '').toLowerCase().includes(q) ||
        (tpl.description || '').toLowerCase().includes(q);
      return matchesLang && matchesSearch;
    });
  }, [templates, langFilter, searchQuery]);

  const openCreateModal = () => {
    setEditingId(null);
    setFormState({
      template_code: 'SERVICE_BOOKED_RW',
      notification_type: 'SERVICE_BOOKED',
      language: 'rw',
      title_template: 'Service Booking Confirmation',
      body_template: '',
      description: '',
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (tpl: SMSTemplateItem) => {
    setEditingId(tpl.id);
    setFormState({
      template_code: tpl.template_code || tpl.code || '',
      notification_type: tpl.notification_type || 'GENERAL',
      language: (tpl.language || 'rw').toLowerCase(),
      title_template: tpl.title_template || tpl.name || '',
      body_template: tpl.body_template || tpl.body || '',
      description: tpl.description || '',
      is_active: tpl.is_active !== false,
    });
    setIsModalOpen(true);
  };

  const handleEventChange = (nextEvent: string) => {
    setFormState((prev) => ({
      ...prev,
      notification_type: nextEvent,
      template_code: editingId ? prev.template_code : `${nextEvent}_${prev.language.toUpperCase()}`,
    }));
  };

  const handleLangChange = (nextLang: string) => {
    setFormState((prev) => ({
      ...prev,
      language: nextLang,
      template_code: editingId ? prev.template_code : `${prev.notification_type}_${nextLang.toUpperCase()}`,
    }));
  };

  const handleInsertVariable = (variable: string) => {
    setFormState((prev) => ({
      ...prev,
      body_template: prev.body_template
        ? `${prev.body_template}${prev.body_template.endsWith(' ') ? '' : ' '}${variable}`
        : variable,
    }));
  };

  const handleSubmitModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.template_code.trim() || !formState.body_template.trim()) return;
    setIsSubmittingModal(true);
    try {
      const ok = await onSaveTemplate(editingId, {
        ...formState,
        template_code: formState.template_code.trim().toUpperCase(),
        title_template: formState.title_template.trim(),
        body_template: formState.body_template.trim(),
        description: formState.description.trim(),
      });
      if (ok) {
        setIsModalOpen(false);
      }
    } finally {
      setIsSubmittingModal(false);
    }
  };

  const activeEventMeta = getEventMeta(formState.notification_type);
  const bodyCharCount = formState.body_template.length;
  const bodySegments = Math.ceil(bodyCharCount / 160) || 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Controls Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', flex: '1 1 260px' }}>
          <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: '320px' }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: '11px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="text"
              placeholder="Search templates or triggers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px 8px 32px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
                fontSize: '0.84rem',
              }}
            />
          </div>

          <select
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value as 'ALL' | 'rw' | 'en')}
            style={{
              padding: '8px 10px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)',
              fontSize: '0.84rem',
            }}
          >
            <option value="ALL">All Languages</option>
            <option value="rw">Kinyarwanda (RW)</option>
            <option value="en">English (EN)</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={onSeedDefaults}
            disabled={isSeedingTemplates}
            className="btn btn-secondary btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Sparkles size={14} />
            <span>{isSeedingTemplates ? 'Syncing...' : 'Sync Default Templates'}</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="btn btn-primary btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Plus size={15} />
            <span>New Template</span>
          </button>
        </div>
      </div>

      {/* Templates Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '16px' }}>
        {filteredTemplates.length === 0 ? (
          <div
            className="glass-panel"
            style={{
              padding: '44px 24px',
              textAlign: 'center',
              color: 'var(--text-muted)',
              gridColumn: '1 / -1',
              borderRadius: 'var(--radius-xl)',
            }}
          >
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
              {templates.length === 0 ? 'No SMS templates in database yet' : 'No templates match your filter'}
            </div>
            <p style={{ fontSize: '0.84rem', margin: '0 auto 14px auto', maxWidth: '420px' }}>
              {templates.length === 0
                ? 'Load the built-in bilingual templates (Service Booking, Agent Registration, Institution Registration, OTP, and Payments) to edit or toggle them.'
                : 'Try clearing your search or switching language filter.'}
            </p>
            {templates.length === 0 && (
              <button
                type="button"
                onClick={onSeedDefaults}
                disabled={isSeedingTemplates}
                className="btn btn-primary btn-sm"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <Sparkles size={14} />
                <span>{isSeedingTemplates ? 'Syncing...' : 'Sync Default Templates'}</span>
              </button>
            )}
          </div>
        ) : (
          filteredTemplates.map((tpl) => {
            const eventMeta = getEventMeta(tpl.notification_type);
            const isActive = tpl.is_active !== false;
            const isSaving = savingTemplateId === tpl.id;
            const isConfirmationTrigger = [
              'SERVICE_BOOKED',
              'AGENT_APPLICATION_RECEIVED',
              'INSTITUTION_REGISTRATION_RECEIVED',
            ].includes(tpl.notification_type || '');

            return (
              <div
                key={tpl.id}
                className="glass-panel"
                style={{
                  padding: '18px',
                  borderRadius: 'var(--radius-xl)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                  opacity: isActive ? 1 : 0.72,
                  borderLeft: isConfirmationTrigger
                    ? '3px solid var(--primary)'
                    : '1px solid var(--border-subtle)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
                    <div>
                      <strong style={{ fontSize: '0.92rem', color: 'var(--text-primary)', display: 'block' }}>
                        {tpl.title_template || eventMeta.label}
                      </strong>
                      <span style={{ fontSize: '0.72rem', fontFamily: 'monospace', color: 'var(--text-muted)' }}>
                        {tpl.template_code || tpl.code}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                      <Badge variant="neutral" style={{ fontFamily: 'monospace', fontSize: '0.7rem' }}>
                        {(tpl.language || 'rw').toUpperCase()}
                      </Badge>
                      <Badge variant={isActive ? 'success' : 'warning'} style={{ fontSize: '0.7rem' }}>
                        {isActive ? 'ACTIVE' : 'PAUSED'}
                      </Badge>
                    </div>
                  </div>

                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                    Trigger: <strong style={{ color: 'var(--text-secondary)' }}>{eventMeta.label}</strong>
                  </div>

                  <div
                    style={{
                      fontSize: '0.8rem',
                      color: 'var(--text-secondary)',
                      background: 'var(--bg-surface-elevated)',
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-subtle)',
                      lineHeight: 1.5,
                      fontFamily: 'monospace',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                    }}
                  >
                    {tpl.body_template || tpl.body}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', paddingTop: '6px', borderTop: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => onToggleTemplateActive(tpl)}
                      className="btn btn-secondary btn-xs"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        color: isActive ? '#B45309' : 'var(--success)',
                      }}
                      title={isActive ? 'Pause automated SMS for this template' : 'Enable automated SMS for this template'}
                    >
                      <Power size={12} />
                      <span>{isActive ? 'Pause' : 'Enable'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => openEditModal(tpl)}
                      className="btn btn-secondary btn-xs"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      <Edit3 size={12} />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => onDeleteTemplate(tpl)}
                      className="btn btn-secondary btn-xs"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--danger)' }}
                      title="Delete template"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onUseTemplate(tpl)}
                    className="btn btn-secondary btn-xs"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  >
                    <span>Use</span>
                    <ArrowRight size={12} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Create / Edit Template Modal */}
      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(4px)',
            padding: '16px',
          }}
          onClick={() => !isSubmittingModal && setIsModalOpen(false)}
        >
          <div
            className="glass-panel"
            style={{
              width: '100%',
              maxWidth: '580px',
              maxHeight: '90vh',
              overflowY: 'auto',
              borderRadius: 'var(--radius-2xl)',
              padding: '24px',
              border: '1px solid var(--border-medium)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {editingId ? 'Edit SMS Template' : 'New SMS Template'}
              </h3>
              <button
                type="button"
                onClick={() => !isSubmittingModal && setIsModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitModal} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                    Event Trigger *
                  </label>
                  <select
                    value={formState.notification_type}
                    onChange={(e) => handleEventChange(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                      fontSize: '0.84rem',
                    }}
                  >
                    {AUTOMATED_EVENT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                    Language *
                  </label>
                  <select
                    value={formState.language}
                    onChange={(e) => handleLangChange(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                      fontSize: '0.84rem',
                    }}
                  >
                    <option value="rw">Kinyarwanda (RW)</option>
                    <option value="en">English (EN)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                    Template Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.template_code}
                    onChange={(e) => setFormState((prev) => ({ ...prev, template_code: e.target.value }))}
                    placeholder="e.g. SERVICE_BOOKED_RW"
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                      fontSize: '0.84rem',
                      fontFamily: 'monospace',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                    Title
                  </label>
                  <input
                    type="text"
                    value={formState.title_template}
                    onChange={(e) => setFormState((prev) => ({ ...prev, title_template: e.target.value }))}
                    placeholder="Short label"
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                      fontSize: '0.84rem',
                    }}
                  />
                </div>
              </div>

              {/* Clickable Variables */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    Message Body *
                  </label>
                  <span style={{ fontSize: '0.74rem', fontFamily: 'monospace', color: bodyCharCount > 160 ? 'var(--warning)' : 'var(--text-muted)' }}>
                    {bodyCharCount} / 160 ({bodySegments} segment{bodySegments > 1 ? 's' : ''})
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '8px' }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Insert variable:</span>
                  {activeEventMeta.variables.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => handleInsertVariable(v)}
                      className="btn btn-secondary btn-xs"
                      style={{ fontFamily: 'monospace', fontSize: '0.72rem', padding: '2px 8px' }}
                    >
                      {v}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={4}
                  required
                  value={formState.body_template}
                  onChange={(e) => setFormState((prev) => ({ ...prev, body_template: e.target.value }))}
                  placeholder="[Sifo Drive] Muraho {name}, ubusabe bwawe bwakiriwe..."
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                    fontSize: '0.84rem',
                    lineHeight: 1.5,
                    fontFamily: 'monospace',
                    resize: 'vertical',
                  }}
                />
              </div>

              {/* Sample Preview */}
              {formState.body_template.trim() && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                    Sample Preview
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-primary)', lineHeight: 1.45 }}>
                    {renderPreview(formState.body_template, activeEventMeta.sample)}
                  </div>
                </div>
              )}

              {/* Active Toggle */}
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  cursor: 'pointer',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                }}
              >
                <span>Enable automated SMS for this trigger</span>
                <input
                  type="checkbox"
                  checked={formState.is_active}
                  onChange={(e) => setFormState((prev) => ({ ...prev, is_active: e.target.checked }))}
                  style={{ width: '16px', height: '16px', accentColor: 'var(--primary)' }}
                />
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isSubmittingModal}
                  className="btn btn-secondary btn-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingModal || !formState.template_code.trim() || !formState.body_template.trim()}
                  className="btn btn-primary btn-sm"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Save size={14} />
                  <span>{isSubmittingModal ? 'Saving...' : editingId ? 'Save Changes' : 'Create Template'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
