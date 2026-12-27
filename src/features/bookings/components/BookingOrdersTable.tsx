import React from 'react';
import { Badge } from '../../../components/common/Badge';
import { Spinner } from '../../../components/common/Spinner';
import type { BookingOrderItem, BookingStateValue, PaginatedResult } from '../../../core/services/AdminService';
import type { BookingActionType } from '../types';

interface BookingOrdersTableProps {
  ordersData: PaginatedResult<BookingOrderItem>;
  isLoading: boolean;
  onOpenAction: (order: BookingOrderItem, type: BookingActionType) => void;
  onSelectOrder: (order: BookingOrderItem) => void;
}

const getBookingBadgeVariant = (state: BookingStateValue) => {
  switch (state) {
    case 'COMPLETED':
      return 'success' as const;
    case 'PROCESSING':
      return 'info' as const;
    case 'PENDING':
      return 'warning' as const;
    case 'SLOTS_UNAVAILABLE':
      return 'warning' as const;
    case 'CANCELLED':
    default:
      return 'neutral' as const;
  }
};

const formatBookingState = (state?: BookingStateValue) => {
  if (!state) return '—';
  return state.replace(/_/g, ' ');
};

export const BookingOrdersTable: React.FC<BookingOrdersTableProps> = ({
  ordersData,
  isLoading,
  onOpenAction,
  onSelectOrder,
}) => {
  return (
    <div className="glass-panel" style={{ borderRadius: 'var(--radius-2xl)', overflow: 'hidden' }}>
      {isLoading ? (
        <div style={{ padding: '60px 0', textAlign: 'center' }}>
          <Spinner message="Loading Irembo orders from backend..." />
        </div>
      ) : ordersData.results.length === 0 ? (
        <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
          No booking orders found for the selected criteria.
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
            <thead>
              <tr style={{ background: 'var(--bg-surface-elevated)', textAlign: 'left', borderBottom: '1px solid var(--border-subtle)' }}>
                <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>Applicant</th>
                <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>Category</th>
                <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>District / Site</th>
                <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>Status</th>
                <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>Billing / App #</th>
                <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>Assigned Agent</th>
                <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontWeight: 600, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {ordersData.results.map((order) => {
                const isTerminal = order.state === 'COMPLETED' || order.state === 'CANCELLED';
                return (
                  <tr
                    key={order.id}
                    onClick={() => onSelectOrder(order)}
                    style={{
                      borderBottom: '1px solid var(--border-subtle)',
                      cursor: 'pointer',
                    }}
                  >
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                        {order.full_name || `${order.first_name || ''} ${order.last_name || ''}`.trim() || 'Applicant'}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {[order.ticket_number, order.phone_number].filter(Boolean).join(' • ')}
                      </div>
                    </td>

                    <td style={{ padding: '14px 16px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {order.license_category ? `Cat ${order.license_category}` : '—'}
                    </td>

                    <td style={{ padding: '14px 16px', color: 'var(--text-secondary)' }}>
                      <div>{order.preferred_district || '—'}</div>
                      {order.working_site && (
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {order.working_site}
                        </div>
                      )}
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      <Badge variant={getBookingBadgeVariant(order.state)}>
                        {formatBookingState(order.state)}
                      </Badge>
                    </td>

                    <td style={{ padding: '14px 16px', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontSize: '0.78rem' }}>
                      {order.irembo_billing_number || order.irembo_application_number ? (
                        <div>
                          {order.irembo_billing_number && (
                            <div style={{ color: 'var(--text-primary)' }}>{order.irembo_billing_number}</div>
                          )}
                          {order.irembo_application_number && (
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>
                              App: {order.irembo_application_number}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>

                    <td style={{ padding: '14px 16px', color: 'var(--text-secondary)' }}>
                      {order.assigned_agent_name || (
                        <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Unassigned</span>
                      )}
                    </td>

                    <td style={{ padding: '14px 16px', textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                      {isTerminal ? (
                        <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>View only</span>
                      ) : (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            onClick={() => onOpenAction(order, 'ASSIGN')}
                            className="btn btn-secondary btn-sm"
                            style={{ fontSize: '0.75rem', padding: '4px 8px' }}
                          >
                            Assign
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenAction(order, 'STATUS')}
                            className="btn btn-secondary btn-sm"
                            style={{ fontSize: '0.75rem', padding: '4px 8px' }}
                          >
                            Status
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenAction(order, 'COMPLETE')}
                            className="btn btn-primary btn-sm"
                            style={{ fontSize: '0.75rem', padding: '4px 8px' }}
                          >
                            Complete
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
