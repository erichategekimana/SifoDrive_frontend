import React, { useState, useEffect } from 'react';
import {
  Wallet,
  Clock,
  Smartphone,
  Landmark,
  Building2,
  Save,
  RefreshCw,
} from 'lucide-react';
import { HttpClient } from '../../../core/api/HttpClient';
import { ResponseCache } from '../../../core/api/ResponseCache';
import { useToast } from '../../../context/ToastContext';
import { Spinner } from '../../../components/common/Spinner';
import type { PricingSettings } from '../types';

export interface TuitionFinanceConfig {
  tuition_fee_rwf: number;
  seat_hold_hours: number;
  momo_enabled: boolean;
  bank_transfer_enabled: boolean;
  sponsored_enabled: boolean;
  bank_name: string;
  bank_account_name: string;
  bank_account_number: string;
  bank_instructions: string;
  updated_at?: string | null;
}

interface FinanceSettingsSectionProps {
  pricing?: PricingSettings;
  setPricing?: React.Dispatch<React.SetStateAction<PricingSettings>>;
  formatRwf: (val: number) => string;
}

export const FinanceSettingsSection: React.FC<FinanceSettingsSectionProps> = ({
  formatRwf,
}) => {
  const { success: toastSuccess, error: toastError } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [config, setConfig] = useState<TuitionFinanceConfig>({
    tuition_fee_rwf: 15000,
    seat_hold_hours: 72,
    momo_enabled: true,
    bank_transfer_enabled: true,
    sponsored_enabled: true,
    bank_name: '',
    bank_account_name: 'Sifo Group Ltd',
    bank_account_number: '',
    bank_instructions: '',
  });

  const loadConfig = async () => {
    setLoading(true);
    try {
      const res = await HttpClient.getInstance().get<any>('/api/v1/payments/tuition/config/');
      const data = res?.data || res;
      if (data && typeof data.tuition_fee_rwf === 'number') {
        setConfig({
          tuition_fee_rwf: data.tuition_fee_rwf,
          seat_hold_hours: data.seat_hold_hours ?? 72,
          momo_enabled: data.momo_enabled ?? true,
          bank_transfer_enabled: data.bank_transfer_enabled ?? true,
          sponsored_enabled: data.sponsored_enabled ?? true,
          bank_name: data.bank_name || '',
          bank_account_name: data.bank_account_name || 'Sifo Group Ltd',
          bank_account_number: data.bank_account_number || '',
          bank_instructions: data.bank_instructions || '',
          updated_at: data.updated_at || null,
        });
      }
    } catch (err: any) {
      toastError(err?.message || 'Failed to load tuition finance settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config.tuition_fee_rwf || config.tuition_fee_rwf < 100) {
      toastError('Please enter a valid tuition fee in RWF (at least 100 RWF).');
      return;
    }
    if (!config.momo_enabled && !config.bank_transfer_enabled && !config.sponsored_enabled) {
      toastError('At least one payment method must be enabled.');
      return;
    }

    setSaving(true);
    try {
      const res = await HttpClient.getInstance().patch<any>('/api/v1/payments/tuition/config/', {
        tuition_fee_rwf: Number(config.tuition_fee_rwf),
        seat_hold_hours: Number(config.seat_hold_hours),
        momo_enabled: config.momo_enabled,
        bank_transfer_enabled: config.bank_transfer_enabled,
        sponsored_enabled: config.sponsored_enabled,
        bank_name: config.bank_name.trim(),
        bank_account_name: config.bank_account_name.trim(),
        bank_account_number: config.bank_account_number.trim(),
        bank_instructions: config.bank_instructions.trim(),
      });
      const updated = res?.data || res;
      if (updated) {
        setConfig((prev) => ({ ...prev, ...updated }));
      }
      ResponseCache.getInstance().invalidate('payments:tuition-config');
      toastSuccess('Student tuition settings saved and applied live.');
    } catch (err: any) {
      toastError(err?.message || 'Failed to save tuition settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '48px', display: 'flex', justifyContent: 'center' }}>
        <Spinner message="Loading tuition finance settings..." />
      </div>
    );
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: '8px',
    background: 'var(--bg-surface-elevated)',
    border: '1px solid var(--border-medium)',
    color: 'var(--text-primary)',
    fontSize: '0.88rem',
    outline: 'none',
    boxSizing: 'border-box',
  };

  return (
    <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Info & Actions Bar */}
      <div
        className="card"
        style={{
          padding: '16px 20px',
          borderRadius: '12px',
          border: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <div style={{ fontSize: '0.94rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            Student Tuition & Enrollment Payment Control
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
            Changes saved here immediately update the Student Tuition checkout fee (RWF), MTN MoMo charge amount, and Bank Transfer instructions.
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={loadConfig}
            className="btn btn-secondary btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <RefreshCw size={14} />
            <span>Reload</span>
          </button>
          <button
            type="submit"
            disabled={saving}
            className="btn btn-primary btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Save size={14} />
            <span>{saving ? 'Saving...' : 'Save Finance Settings'}</span>
          </button>
        </div>
      </div>

      {/* Pricing & Seat Hold + Payment Methods */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
        {/* Card 1: Tuition Fee & Hold Duration */}
        <div
          className="card"
          style={{
            padding: '22px',
            borderRadius: '12px',
            border: '1px solid var(--border-subtle)',
            background: 'var(--bg-surface)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Wallet size={18} color="#0284c7" />
            <span style={{ fontSize: '0.94rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              Tuition Pricing & Seat Hold
            </span>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                Student Tuition Fee (RWF)
              </label>
              <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#058728' }}>
                {formatRwf(config.tuition_fee_rwf || 0)}
              </span>
            </div>
            <input
              type="number"
              min={100}
              step={500}
              required
              value={config.tuition_fee_rwf}
              onChange={(e) => setConfig({ ...config, tuition_fee_rwf: Number(e.target.value) })}
              style={inputStyle}
            />
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '5px' }}>
              Exact amount charged when students initiate MTN MoMo tuition checkout.
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <Clock size={13} />
                <span>Cohort Seat Reservation Hold (Hours)</span>
              </label>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {config.seat_hold_hours}h ({(config.seat_hold_hours / 24).toFixed(1)} days)
              </span>
            </div>
            <input
              type="number"
              min={1}
              max={720}
              required
              value={config.seat_hold_hours}
              onChange={(e) => setConfig({ ...config, seat_hold_hours: Number(e.target.value) })}
              style={inputStyle}
            />
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '5px' }}>
              Unpaid seats are released automatically after this window without deleting the user account.
            </div>
          </div>
        </div>

        {/* Card 2: Allowed Payment Methods */}
        <div
          className="card"
          style={{
            padding: '22px',
            borderRadius: '12px',
            border: '1px solid var(--border-subtle)',
            background: 'var(--bg-surface)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Smartphone size={18} color="#0284c7" />
            <span style={{ fontSize: '0.94rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              Active Tuition Payment Methods
            </span>
          </div>

          {[
            {
              key: 'momo_enabled' as const,
              title: 'MTN Mobile Money (MoMo)',
              desc: 'Instant auto-confirmation and automatic transaction reference assignment.',
              icon: <Smartphone size={16} color="#0284c7" />,
            },
            {
              key: 'bank_transfer_enabled' as const,
              title: 'Bank Transfer',
              desc: 'Students submit bank slip to Support; Admin updates status under Students tab.',
              icon: <Landmark size={16} color="#0284c7" />,
            },
            {
              key: 'sponsored_enabled' as const,
              title: 'School / Enterprise Sponsored',
              desc: 'Institution-sponsored students approved as Paid or Conditional by Admin.',
              icon: <Building2 size={16} color="#0284c7" />,
            },
          ].map((item) => (
            <label
              key={item.key}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '10px',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <div style={{ marginTop: '2px' }}>{item.icon}</div>
                <div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)' }}>{item.title}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '2px' }}>{item.desc}</div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={config[item.key]}
                onChange={(e) => setConfig({ ...config, [item.key]: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: '#0284c7', cursor: 'pointer', flexShrink: 0 }}
              />
            </label>
          ))}
        </div>
      </div>

      {/* Card 3: Bank Transfer Account Details */}
      <div
        className="card"
        style={{
          padding: '22px',
          borderRadius: '12px',
          border: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Landmark size={18} color="#0284c7" />
          <span style={{ fontSize: '0.94rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            Bank Transfer Account Details (Shown to Unpaid Students)
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Bank Name
            </label>
            <input
              type="text"
              value={config.bank_name}
              onChange={(e) => setConfig({ ...config, bank_name: e.target.value })}
              placeholder="e.g. Bank of Kigali (BK)"
              style={inputStyle}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Account Name
            </label>
            <input
              type="text"
              value={config.bank_account_name}
              onChange={(e) => setConfig({ ...config, bank_account_name: e.target.value })}
              placeholder="Sifo Group Ltd"
              style={inputStyle}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Account Number
            </label>
            <input
              type="text"
              value={config.bank_account_number}
              onChange={(e) => setConfig({ ...config, bank_account_number: e.target.value })}
              placeholder="e.g. 00040-00123456-78"
              style={inputStyle}
            />
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
            Additional Bank Transfer Note (Optional)
          </label>
          <textarea
            rows={2}
            value={config.bank_instructions}
            onChange={(e) => setConfig({ ...config, bank_instructions: e.target.value })}
            placeholder="Optional note displayed under the bank account details..."
            style={{ ...inputStyle, resize: 'vertical' }}
          />
        </div>
      </div>
    </form>
  );
};
