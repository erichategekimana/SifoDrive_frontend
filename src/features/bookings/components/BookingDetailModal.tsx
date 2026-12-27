import React from 'react';
import { X, FileText } from 'lucide-react';
import { Badge } from '../../../components/common/Badge';
import { Spinner } from '../../../components/common/Spinner';
import type { BookingOrderDetailItem, BookingOrderItem } from '../../../core/services/AdminService';
import type { BookingActionType } from '../types';

interface BookingDetailModalProps {
  order: BookingOrderDetailItem | null;
  isLoading: boolean;
  onClose: () => void;
  onOpenAction: (order: BookingOrderItem, type: BookingActionType) => void;
}

const fieldLabelStyle: React.CSSProperties = {
  fontSize: '0.72rem',
  fontWeight: 700,
  color: 'var(--text-muted)',
  textTransform: 'uppercase',
  marginBottom: '3px',
};

const fieldValueStyle: React.CSSProperties = {
  fontSize: '0.86rem',
  color: 'var(--text-primary)',
  wordBreak: 'break-word',
};

export const BookingDetailModal: React.FC<BookingDetailModalProps> = ({
  order,
  isLoading,
  onClose,
  onOpenAction,
}) => {
  if (!order) return null;

  const isTerminal = order.state === 'COMPLETED' || order.state === 'CANCELLED';

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 990,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0, 0, 0, 0.6)',
        backdropFilter: 'blur(6px)',
        padding: '16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '640px',
          maxHeight: '90vh',
          overflowY: 'auto',
          borderRadius: 'var(--radius-2xl)',
          padding: '24px 28px',
          border: '1px solid var(--border-medium)',
          background: 'var(--bg-surface)',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontWeight: 600 }}>
                {order.ticket_number}
              </span>
              <Badge
                variant={
                  order.state === 'COMPLETED'
                    ? 'success'
                    : order.state === 'PROCESSING'
                    ? 'info'
                    : order.state === 'CANCELLED'
                    ? 'neutral'
                    : 'warning'
                }
              >
                {order.state.replace(/_/g, ' ')}
              </Badge>
            </div>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              {order.full_name || `${order.first_name || ''} ${order.last_name || ''}`.trim() || 'Applicant'}
            </h3>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              Submitted {order.submitted_at ? new Date(order.submitted_at).toLocaleString('en-RW') : '—'}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
          >
            <X size={20} />
          </button>
        </div>

        {isLoading && (
          <div style={{ padding: '12px 0' }}>
            <Spinner size={20} message="Loading full application..." />
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '14px',
            padding: '16px',
            borderRadius: '12px',
            border: '1px solid var(--border-subtle)',
            background: 'var(--bg-surface-elevated)',
          }}
        >
          <div>
            <div style={fieldLabelStyle}>Phone</div>
            <div style={fieldValueStyle}>{order.phone_number || '—'}</div>
          </div>
          <div>
            <div style={fieldLabelStyle}>National ID</div>
            <div style={{ ...fieldValueStyle, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontSize: '0.8rem' }}>
              {order.decrypted_national_id || '—'}
            </div>
          </div>
          <div>
            <div style={fieldLabelStyle}>Date of Birth</div>
            <div style={fieldValueStyle}>{order.date_of_birth || '—'}</div>
          </div>
          <div>
            <div style={fieldLabelStyle}>Category</div>
            <div style={fieldValueStyle}>{order.license_category ? `Cat ${order.license_category}` : '—'}</div>
          </div>
          <div>
            <div style={fieldLabelStyle}>Provisional License</div>
            <div style={fieldValueStyle}>{order.provisional_license_number || '—'}</div>
          </div>
          <div>
            <div style={fieldLabelStyle}>Price (RWF)</div>
            <div style={fieldValueStyle}>{order.price_rwf ? `${order.price_rwf.toLocaleString()} RWF` : '—'}</div>
          </div>
          <div>
            <div style={fieldLabelStyle}>Preferred District</div>
            <div style={fieldValueStyle}>{order.preferred_district || '—'}</div>
          </div>
          <div>
            <div style={fieldLabelStyle}>Testing Center</div>
            <div style={fieldValueStyle}>{order.testing_center || '—'}</div>
          </div>
          <div>
            <div style={fieldLabelStyle}>Working Site</div>
            <div style={fieldValueStyle}>{order.working_site || '—'}</div>
          </div>
          <div>
            <div style={fieldLabelStyle}>Assigned Agent</div>
            <div style={fieldValueStyle}>{order.assigned_agent_name || 'Unassigned'}</div>
          </div>
          <div>
            <div style={fieldLabelStyle}>Irembo Billing #</div>
            <div style={{ ...fieldValueStyle, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontSize: '0.8rem' }}>
              {order.irembo_billing_number || '—'}
            </div>
          </div>
          <div>
            <div style={fieldLabelStyle}>Irembo App #</div>
            <div style={{ ...fieldValueStyle, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontSize: '0.8rem' }}>
              {order.irembo_application_number || '—'}
            </div>
          </div>
          <div>
            <div style={fieldLabelStyle}>Confirmed Date / Time</div>
            <div style={fieldValueStyle}>
              {[order.confirmed_test_date, order.confirmed_test_time ? order.confirmed_test_time.slice(0, 5) : null]
                .filter(Boolean)
                .join(' • ') || '—'}
            </div>
          </div>
          <div>
            <div style={fieldLabelStyle}>Confirmed Venue</div>
            <div style={fieldValueStyle}>{order.confirmed_venue || '—'}</div>
          </div>
          <div>
            <div style={fieldLabelStyle}>Partner Teacher</div>
            <div style={fieldValueStyle}>{order.partner_teacher_name || order.teacher_name || '—'}</div>
          </div>
          <div>
            <div style={fieldLabelStyle}>Agent Commission</div>
            <div style={fieldValueStyle}>
              {order.commission_info
                ? `${order.commission_info.amount_rwf.toLocaleString()} RWF • ${order.commission_info.status}`
                : order.is_self_assigned
                ? 'Skipped (Self-assigned)'
                : '—'}
            </div>
          </div>
        </div>

        {order.is_self_assigned && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: '10px',
              border: '1px solid var(--border-subtle)',
              background: 'var(--bg-surface-elevated)',
              fontSize: '0.82rem',
              color: 'var(--text-secondary)',
            }}
          >
            Assigned agent is also the applicant. Self-commission is automatically blocked.
          </div>
        )}

        {order.agent_notes && (
          <div>
            <div style={fieldLabelStyle}>Agent Notes</div>
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                border: '1px solid var(--border-subtle)',
                background: 'var(--bg-surface-elevated)',
                fontSize: '0.86rem',
                color: 'var(--text-primary)',
                whiteSpace: 'pre-line',
                lineHeight: 1.5,
              }}
            >
              {order.agent_notes}
            </div>
          </div>
        )}

        {order.confirmation_pdf && (
          <div>
            <a
              href={order.confirmation_pdf}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', textDecoration: 'none' }}
            >
              <FileText size={14} />
              <span>View Confirmation PDF</span>
            </a>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', flexWrap: 'wrap', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)' }}>
          {!isTerminal && (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onOpenAction(order, 'ASSIGN')}
              >
                Assign Agent
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onOpenAction(order, 'STATUS')}
              >
                Update Status
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onOpenAction(order, 'COMPLETE')}
              >
                Complete Booking
              </button>
            </>
          )}
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
