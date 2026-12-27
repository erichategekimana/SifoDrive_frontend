import React from 'react';
import { X } from 'lucide-react';
import type {
  AdminUserItem,
  BookingOrderItem,
  BookingStateValue,
} from '../../../core/services/AdminService';
import type { BookingActionType } from '../types';

interface BookingActionDialogProps {
  actionOrder: BookingOrderItem | null;
  actionType: BookingActionType | null;
  assignableAgents: AdminUserItem[];
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  agentId: string;
  setAgentId: (val: string) => void;
  nextStatus: BookingStateValue;
  setNextStatus: (val: BookingStateValue) => void;
  agentNotes: string;
  setAgentNotes: (val: string) => void;
  billingNumber: string;
  setBillingNumber: (val: string) => void;
  applicationNumber: string;
  setApplicationNumber: (val: string) => void;
  confirmedTestDate: string;
  setConfirmedTestDate: (val: string) => void;
  confirmedTestTime: string;
  setConfirmedTestTime: (val: string) => void;
  confirmedVenue: string;
  setConfirmedVenue: (val: string) => void;
  confirmationPdf: File | null;
  setConfirmationPdf: (file: File | null) => void;
  isSubmitting: boolean;
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: 'var(--radius-md)',
  background: 'var(--bg-surface-elevated)',
  border: '1px solid var(--border-subtle)',
  color: 'var(--text-primary)',
  fontSize: '0.86rem',
  boxSizing: 'border-box',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '0.8rem',
  fontWeight: 600,
  color: 'var(--text-secondary)',
  marginBottom: '6px',
};

export const BookingActionDialog: React.FC<BookingActionDialogProps> = ({
  actionOrder,
  actionType,
  assignableAgents,
  onClose,
  onSubmit,
  agentId,
  setAgentId,
  nextStatus,
  setNextStatus,
  agentNotes,
  setAgentNotes,
  billingNumber,
  setBillingNumber,
  applicationNumber,
  setApplicationNumber,
  confirmedTestDate,
  setConfirmedTestDate,
  confirmedTestTime,
  setConfirmedTestTime,
  confirmedVenue,
  setConfirmedVenue,
  confirmationPdf,
  setConfirmationPdf,
  isSubmitting,
}) => {
  if (!actionOrder || !actionType) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0, 0, 0, 0.7)',
        backdropFilter: 'blur(8px)',
        padding: '16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '520px',
          maxHeight: '90vh',
          overflowY: 'auto',
          borderRadius: 'var(--radius-2xl)',
          padding: '24px 28px',
          border: '1px solid var(--border-medium)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              {actionType === 'STATUS'
                ? 'Update Booking Status'
                : actionType === 'ASSIGN'
                ? 'Assign Agent'
                : 'Complete Booking'}
            </h3>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              {actionOrder.ticket_number} • {actionOrder.full_name}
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

        <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {actionType === 'ASSIGN' ? (
            <div>
              <label style={labelStyle}>Agent / Admin *</label>
              <select
                required
                value={agentId}
                onChange={(e) => setAgentId(e.target.value)}
                style={inputStyle}
              >
                <option value="">Select an agent or admin...</option>
                {assignableAgents.map((u) => (
                  <option key={u.id} value={u.id}>
                    {(u.full_name || u.phone_number)} ({u.role})
                  </option>
                ))}
              </select>
            </div>
          ) : actionType === 'STATUS' ? (
            <>
              <div>
                <label style={labelStyle}>New Status</label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as BookingStateValue)}
                  style={inputStyle}
                >
                  <option value="PENDING">Pending</option>
                  <option value="PROCESSING">Processing</option>
                  <option value="SLOTS_UNAVAILABLE">Slots Unavailable</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Notes (Optional)</label>
                <textarea
                  rows={3}
                  value={agentNotes}
                  onChange={(e) => setAgentNotes(e.target.value)}
                  placeholder="Reason or update note..."
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label style={labelStyle}>Irembo Billing Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 880123456789"
                  value={billingNumber}
                  onChange={(e) => setBillingNumber(e.target.value)}
                  style={{ ...inputStyle, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace' }}
                />
              </div>
              <div>
                <label style={labelStyle}>Irembo Application Number (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. 240912-IREMBO-099"
                  value={applicationNumber}
                  onChange={(e) => setApplicationNumber(e.target.value)}
                  style={{ ...inputStyle, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>Confirmed Test Date</label>
                  <input
                    type="date"
                    value={confirmedTestDate}
                    onChange={(e) => setConfirmedTestDate(e.target.value)}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Confirmed Test Time</label>
                  <input
                    type="time"
                    value={confirmedTestTime}
                    onChange={(e) => setConfirmedTestTime(e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>
              <div>
                <label style={labelStyle}>Confirmed Venue</label>
                <input
                  type="text"
                  placeholder="e.g. Busanza Automated Center"
                  value={confirmedVenue}
                  onChange={(e) => setConfirmedVenue(e.target.value)}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Confirmation PDF (Optional, max 10 MB)</label>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => setConfirmationPdf(e.target.files?.[0] || null)}
                  style={inputStyle}
                />
                {confirmationPdf && (
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Selected: {confirmationPdf.name}
                  </div>
                )}
              </div>
              <div>
                <label style={labelStyle}>Agent Notes (Optional)</label>
                <textarea
                  rows={2}
                  value={agentNotes}
                  onChange={(e) => setAgentNotes(e.target.value)}
                  placeholder="Additional notes for applicant or audit log..."
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>
            </>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
            <button type="button" onClick={onClose} className="btn btn-secondary btn-sm">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn btn-primary btn-sm">
              {isSubmitting ? 'Saving...' : actionType === 'COMPLETE' ? 'Complete Booking' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
