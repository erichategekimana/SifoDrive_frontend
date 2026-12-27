import React from 'react';
import { RefreshCw, Radio, Plus } from 'lucide-react';

interface TicketsHeaderProps {
  isSystemAdmin: boolean;
  canManageBulletins?: boolean;
  onRefresh: () => void;
  onOpenBroadcastStudio: () => void;
  onNewTicket: () => void;
}

export const TicketsHeader: React.FC<TicketsHeaderProps> = ({
  isSystemAdmin,
  canManageBulletins,
  onRefresh,
  onOpenBroadcastStudio,
  onNewTicket,
}) => {
  const showBroadcastButton = canManageBulletins ?? isSystemAdmin;
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '14px',
        borderBottom: '1px solid var(--border-subtle)',
        paddingBottom: '16px',
      }}
    >
      <div>
        <h1 style={{ fontSize: '1.45rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.01em' }}>
          Tickets & Inquiries Desk
        </h1>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <button
          onClick={onRefresh}
          className="btn btn-secondary btn-sm"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          title="Refresh tickets"
        >
          <RefreshCw size={14} />
          <span>Refresh</span>
        </button>

        {/* Broadcast Studio shortcut for System Admin & Training Admin */}
        {showBroadcastButton && (
          <button
            onClick={onOpenBroadcastStudio}
            className="btn btn-secondary btn-sm"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
            title="Open Broadcast Studio to manage announcements"
          >
            <Radio size={15} />
            <span>Broadcast Studio</span>
          </button>
        )}

        <button
          onClick={onNewTicket}
          className="btn btn-primary btn-sm"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <Plus size={16} />
          <span>New Ticket / Inquiry</span>
        </button>
      </div>
    </div>
  );
};
