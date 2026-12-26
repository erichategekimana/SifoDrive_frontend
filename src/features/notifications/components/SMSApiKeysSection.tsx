import React, { useState } from 'react';
import {
  KeyRound,
  Plus,
  Copy,
  Check,
  RefreshCw,
  Power,
  Edit3,
  Trash2,
  X,
  Save,
  Code2,
  ShieldAlert,
} from 'lucide-react';
import { Badge } from '../../../components/common/Badge';
import type { SMSApiClientItem } from '../../../core/services/AdminService';

export interface SMSApiClientFormPayload {
  name: string;
  description: string;
  sender_id_override: string;
  daily_limit: number;
  rate_limit_per_minute: number;
  allow_single_sms: boolean;
  allow_template_sms: boolean;
  allowed_ips: string;
}

interface SMSApiKeysSectionProps {
  apiClients: SMSApiClientItem[];
  revealedApiKey: { name: string; apiKey: string } | null;
  onDismissRevealedKey: () => void;
  savingApiKeyId: string | null;
  onCreateClient: (payload: SMSApiClientFormPayload) => Promise<boolean>;
  onUpdateClient: (id: string, payload: SMSApiClientFormPayload) => Promise<boolean>;
  onToggleActive: (client: SMSApiClientItem) => Promise<void>;
  onRotateKey: (client: SMSApiClientItem) => Promise<void>;
  onDeleteClient: (client: SMSApiClientItem) => Promise<void>;
}

type SnippetLang = 'curl' | 'python' | 'typescript' | 'php';

export const SMSApiKeysSection: React.FC<SMSApiKeysSectionProps> = ({
  apiClients,
  revealedApiKey,
  onDismissRevealedKey,
  savingApiKeyId,
  onCreateClient,
  onUpdateClient,
  onToggleActive,
  onRotateKey,
  onDeleteClient,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<SMSApiClientItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [snippetLang, setSnippetLang] = useState<SnippetLang>('python');

  const [formState, setFormState] = useState<SMSApiClientFormPayload>({
    name: '',
    description: '',
    sender_id_override: '',
    daily_limit: 500,
    rate_limit_per_minute: 30,
    allow_single_sms: true,
    allow_template_sms: true,
    allowed_ips: '',
  });

  const apiBase =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/v1/notifications/external/sms`
      : 'https://your-sifodrive-domain/api/v1/notifications/external/sms';

  const exampleKey = revealedApiKey?.apiKey || 'sifo_sms_live_YOUR_API_KEY';

  const snippets: Record<SnippetLang, string> = {
    curl: `# 1. Send Direct SMS (with Idempotency-Key so retries never double-send)
curl -X POST "${apiBase}/send/" \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: ${exampleKey}" \\
  -H "Idempotency-Key: order-1042-confirm" \\
  -d '{
    "to": "+250788123456",
    "message": "Hello, your Sifo Group request #1042 is confirmed.",
    "reference": "ORDER-1042"
  }'

# 2. Send Using Managed Template
curl -X POST "${apiBase}/template/" \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: ${exampleKey}" \\
  -d '{
    "to": "+250788123456",
    "template_code": "SERVICE_BOOKED_RW",
    "context": { "name": "Jean", "service_name": "Delivery", "reference": "ORD-1042" }
  }'`,
    python: `import requests

class SifoSMSClient:
    def __init__(self, api_key: str, base_url: str = "${apiBase}"):
        self.base_url = base_url.rstrip("/")
        self.headers = {
            "X-API-Key": api_key,
            "Content-Type": "application/json",
        }

    def send_sms(self, to: str, message: str, reference: str = "", idempotency_key: str = ""):
        headers = {**self.headers}
        if idempotency_key:
            headers["Idempotency-Key"] = idempotency_key
        res = requests.post(
            f"{self.base_url}/send/",
            json={"to": to, "message": message, "reference": reference},
            headers=headers,
            timeout=10,
        )
        return res.json()

    def send_template(self, to: str, template_code: str, context: dict, reference: str = ""):
        res = requests.post(
            f"{self.base_url}/template/",
            json={"to": to, "template_code": template_code, "context": context, "reference": reference},
            headers=self.headers,
            timeout=10,
        )
        return res.json()

# Usage:
# sms = SifoSMSClient("${exampleKey}")
# sms.send_sms("+250788123456", "Order confirmed!", reference="ORD-1042", idempotency_key="ord-1042")`,
    typescript: `export async function sendSifoSms(params: {
  apiKey: string;
  to: string;
  message: string;
  reference?: string;
  idempotencyKey?: string;
}) {
  const res = await fetch("${apiBase}/send/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": params.apiKey,
      ...(params.idempotencyKey ? { "Idempotency-Key": params.idempotencyKey } : {}),
    },
    body: JSON.stringify({
      to: params.to,
      message: params.message,
      reference: params.reference ?? "",
    }),
  });
  return res.json();
}

// Usage:
// await sendSifoSms({ apiKey: "${exampleKey}", to: "+250788123456", message: "Confirmed!", idempotencyKey: "ord-1042" });`,
    php: `<?php
$ch = curl_init("${apiBase}/send/");
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
        "Content-Type: application/json",
        "X-API-Key: ${exampleKey}",
        "Idempotency-Key: order-1042-confirm",
    ],
    CURLOPT_POSTFIELDS => json_encode([
        "to" => "+250788123456",
        "message" => "Hello, your Sifo Group order #1042 is confirmed.",
        "reference" => "ORDER-1042",
    ]),
]);
$response = json_decode(curl_exec($ch), true);
curl_close($ch);`,
  };

  const openCreateModal = () => {
    setEditingClient(null);
    setFormState({
      name: '',
      description: '',
      sender_id_override: '',
      daily_limit: 500,
      rate_limit_per_minute: 30,
      allow_single_sms: true,
      allow_template_sms: true,
      allowed_ips: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (client: SMSApiClientItem) => {
    setEditingClient(client);
    setFormState({
      name: client.name,
      description: client.description || '',
      sender_id_override: client.sender_id_override || '',
      daily_limit: client.daily_limit,
      rate_limit_per_minute: client.rate_limit_per_minute,
      allow_single_sms: client.allow_single_sms,
      allow_template_sms: client.allow_template_sms,
      allowed_ips: client.allowed_ips || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim()) return;
    setIsSubmitting(true);
    try {
      const payload: SMSApiClientFormPayload = {
        ...formState,
        name: formState.name.trim(),
        description: formState.description.trim(),
        sender_id_override: formState.sender_id_override.trim(),
        allowed_ips: formState.allowed_ips.trim(),
      };
      const ok = editingClient
        ? await onUpdateClient(editingClient.id, payload)
        : await onCreateClient(payload);
      if (ok) {
        setIsModalOpen(false);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyText = async (text: string, which: 'key' | 'snippet') => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === 'key') {
        setCopiedKey(true);
        window.setTimeout(() => setCopiedKey(false), 2000);
      } else {
        setCopiedSnippet(true);
        window.setTimeout(() => setCopiedSnippet(false), 2000);
      }
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            Connected Sifo Group Apps & API Keys
          </h3>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Issue scoped API keys so other Sifo Group apps can send SMS through this centralized gateway with quotas and audit logging.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="btn btn-primary btn-sm"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <Plus size={15} />
          <span>Create App API Key</span>
        </button>
      </div>

      {/* One-Time Key Reveal Alert */}
      {revealedApiKey && (
        <div
          style={{
            padding: '16px 18px',
            borderRadius: 'var(--radius-xl)',
            background: '#FFFBEB',
            border: '1px solid #FDE68A',
            color: '#92400E',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.88rem' }}>
              <ShieldAlert size={16} />
              <span>Copy API Key for "{revealedApiKey.name}" Now</span>
            </div>
            <button
              type="button"
              onClick={onDismissRevealedKey}
              style={{ background: 'transparent', border: 'none', color: '#92400E', cursor: 'pointer', padding: '2px' }}
              title="Dismiss"
            >
              <X size={16} />
            </button>
          </div>
          <div style={{ fontSize: '0.8rem' }}>
            For security, this secret key is stored hashed and will <strong>not be displayed again</strong> after you close this banner.
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <code
              style={{
                flex: '1 1 260px',
                padding: '9px 12px',
                borderRadius: 'var(--radius-md)',
                background: '#FFFFFF',
                border: '1px solid #FCD34D',
                color: '#111827',
                fontSize: '0.82rem',
                fontFamily: 'monospace',
                wordBreak: 'break-all',
              }}
            >
              {revealedApiKey.apiKey}
            </code>
            <button
              type="button"
              onClick={() => copyText(revealedApiKey.apiKey, 'key')}
              className="btn btn-primary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              {copiedKey ? <Check size={14} /> : <Copy size={14} />}
              <span>{copiedKey ? 'Copied' : 'Copy Key'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Connected Apps List */}
      {apiClients.length === 0 ? (
        <div
          className="glass-panel"
          style={{
            padding: '44px 20px',
            textAlign: 'center',
            borderRadius: 'var(--radius-xl)',
            color: 'var(--text-muted)',
          }}
        >
          <KeyRound size={32} style={{ opacity: 0.4, marginBottom: '10px' }} />
          <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
            No External Apps Connected Yet
          </div>
          <p style={{ fontSize: '0.82rem', margin: '0 auto 14px auto', maxWidth: '420px' }}>
            Create an API key for another Sifo Group application to ship SMS functionality without rebuilding the gateway.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="btn btn-primary btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Plus size={14} />
            <span>Create App API Key</span>
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
          {apiClients.map((client) => {
            const isSaving = savingApiKeyId === client.id;
            return (
              <div
                key={client.id}
                className="glass-panel"
                style={{
                  padding: '18px',
                  borderRadius: 'var(--radius-xl)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                  opacity: client.is_active ? 1 : 0.72,
                  borderLeft: client.is_active ? '3px solid var(--primary)' : '1px solid var(--border-subtle)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '6px' }}>
                    <div>
                      <strong style={{ fontSize: '0.96rem', color: 'var(--text-primary)', display: 'block' }}>
                        {client.name}
                      </strong>
                      <code style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {client.key_prefix}••••••••
                      </code>
                    </div>
                    <Badge variant={client.is_active ? 'success' : 'warning'} style={{ fontSize: '0.7rem' }}>
                      {client.is_active ? 'ACTIVE' : 'PAUSED'}
                    </Badge>
                  </div>

                  {client.description && (
                    <p style={{ margin: '0 0 10px 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {client.description}
                    </p>
                  )}

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(2, 1fr)',
                      gap: '8px',
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: '0.76rem',
                    }}
                  >
                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>Today / Daily Quota</div>
                      <strong style={{ color: 'var(--text-primary)' }}>
                        {client.sent_today} / {client.daily_limit}
                      </strong>
                    </div>
                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>Burst Limit</div>
                      <strong style={{ color: 'var(--text-primary)' }}>{client.rate_limit_per_minute} / min</strong>
                    </div>
                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>Total Dispatched</div>
                      <strong style={{ color: 'var(--text-primary)' }}>{client.total_sent_count}</strong>
                    </div>
                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>Sender Override</div>
                      <strong style={{ color: 'var(--text-primary)', fontFamily: 'monospace' }}>
                        {client.sender_id_override || 'Default'}
                      </strong>
                    </div>
                  </div>

                  <div style={{ marginTop: '8px', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    Last used:{' '}
                    {client.last_used_at
                      ? new Date(client.last_used_at).toLocaleString('en-RW', { dateStyle: 'short', timeStyle: 'short' })
                      : 'Never'}
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '6px',
                    paddingTop: '8px',
                    borderTop: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => onToggleActive(client)}
                      className="btn btn-secondary btn-xs"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        color: client.is_active ? '#B45309' : 'var(--success)',
                      }}
                    >
                      <Power size={12} />
                      <span>{client.is_active ? 'Pause' : 'Enable'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => openEditModal(client)}
                      className="btn btn-secondary btn-xs"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      <Edit3 size={12} />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => onRotateKey(client)}
                      className="btn btn-secondary btn-xs"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      title="Generate a fresh API key and invalidate the previous one"
                    >
                      <RefreshCw size={12} />
                      <span>Rotate</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => onDeleteClient(client)}
                    className="btn btn-secondary btn-xs"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--danger)' }}
                    title="Revoke and delete key"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Integration Guide & Copy-Paste Snippets */}
      <div className="glass-panel" style={{ padding: '20px', borderRadius: 'var(--radius-xl)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Code2 size={16} color="var(--primary)" />
            <h4 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              Quick Integration Guide
            </h4>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {(['python', 'typescript', 'curl', 'php'] as SnippetLang[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setSnippetLang(lang)}
                className="btn btn-secondary btn-xs"
                style={{
                  background: snippetLang === lang ? 'var(--primary)' : undefined,
                  color: snippetLang === lang ? '#FFFFFF' : undefined,
                  borderColor: snippetLang === lang ? 'var(--primary)' : undefined,
                  textTransform: 'uppercase',
                  fontSize: '0.72rem',
                }}
              >
                {lang}
              </button>
            ))}

            <button
              type="button"
              onClick={() => copyText(snippets[snippetLang], 'snippet')}
              className="btn btn-secondary btn-xs"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              {copiedSnippet ? <Check size={12} /> : <Copy size={12} />}
              <span>{copiedSnippet ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
          <span><strong>Direct Send:</strong> <code>POST {apiBase}/send/</code></span>
          <span><strong>Template Send:</strong> <code>POST {apiBase}/template/</code></span>
          <span><strong>Status:</strong> <code>GET {apiBase}/&lt;id&gt;/</code></span>
          <span><strong>App Logs:</strong> <code>GET {apiBase}/logs/</code></span>
        </div>

        <pre
          style={{
            margin: 0,
            padding: '14px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
            fontSize: '0.78rem',
            lineHeight: 1.5,
            overflowX: 'auto',
            fontFamily: 'monospace',
          }}
        >
          {snippets[snippetLang]}
        </pre>
      </div>

      {/* Create / Edit Modal */}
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
          onClick={() => !isSubmitting && setIsModalOpen(false)}
        >
          <div
            className="glass-panel"
            style={{
              width: '100%',
              maxWidth: '540px',
              maxHeight: '90vh',
              overflowY: 'auto',
              borderRadius: 'var(--radius-2xl)',
              padding: '24px',
              border: '1px solid var(--border-medium)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {editingClient ? `Edit "${editingClient.name}"` : 'Create App API Key'}
              </h3>
              <button
                type="button"
                onClick={() => !isSubmitting && setIsModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                  App Name *
                </label>
                <input
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) => setFormState((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Sifo Logistics"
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

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                  Description
                </label>
                <input
                  type="text"
                  value={formState.description}
                  onChange={(e) => setFormState((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Optional purpose or environment note"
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

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                    Daily SMS Limit *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    required
                    value={formState.daily_limit}
                    onChange={(e) => setFormState((prev) => ({ ...prev, daily_limit: Number(e.target.value) || 1 }))}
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

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                    Rate Limit (per minute) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={600}
                    required
                    value={formState.rate_limit_per_minute}
                    onChange={(e) => setFormState((prev) => ({ ...prev, rate_limit_per_minute: Number(e.target.value) || 1 }))}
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

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                    Sender ID Override (optional)
                  </label>
                  <input
                    type="text"
                    value={formState.sender_id_override}
                    onChange={(e) => setFormState((prev) => ({ ...prev, sender_id_override: e.target.value }))}
                    placeholder="Uses default if blank"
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
                    Allowed IPs (optional)
                  </label>
                  <input
                    type="text"
                    value={formState.allowed_ips}
                    onChange={(e) => setFormState((prev) => ({ ...prev, allowed_ips: e.target.value }))}
                    placeholder="Comma-separated IPs"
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
              </div>

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: 'var(--text-primary)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formState.allow_single_sms}
                    onChange={(e) => setFormState((prev) => ({ ...prev, allow_single_sms: e.target.checked }))}
                  />
                  <span>Allow Direct SMS</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: 'var(--text-primary)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formState.allow_template_sms}
                    onChange={(e) => setFormState((prev) => ({ ...prev, allow_template_sms: e.target.checked }))}
                  />
                  <span>Allow Template SMS</span>
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isSubmitting}
                  className="btn btn-secondary btn-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !formState.name.trim()}
                  className="btn btn-primary btn-sm"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Save size={14} />
                  <span>{isSubmitting ? 'Saving...' : editingClient ? 'Save Changes' : 'Generate API Key'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
