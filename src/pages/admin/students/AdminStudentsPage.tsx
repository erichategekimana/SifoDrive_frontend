import React, { useState, useEffect, useMemo } from 'react';
import {
  GraduationCap,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  Edit3,
  X,
  RefreshCw,
} from 'lucide-react';
import { HttpClient } from '../../../core/api/HttpClient';
import { useToast } from '../../../context/ToastContext';
import { Spinner } from '../../../components/common/Spinner';

type TuitionStatus = 'UNPAID' | 'CONDITIONAL' | 'PAID';
type TuitionMethod = 'MOMO' | 'BANK_TRANSFER' | 'SPONSORED' | '';

interface AdminStudentRow {
  id: string;
  full_name: string;
  phone_number: string;
  email?: string;
  status: string;
  student_id?: string | null;
  cohort_name?: string | null;
  reserved_cohort_name?: string | null;
  reservation_expires_at?: string | null;
  tuition_payment_status?: TuitionStatus | null;
  tuition_payment_method?: 'MOMO' | 'BANK_TRANSFER' | 'SPONSORED' | null;
  tuition_payment_reference?: string;
  tuition_updated_at?: string | null;
  created_at?: string;
}

const METHOD_LABELS: Record<string, string> = {
  MOMO: 'MTN MoMo',
  BANK_TRANSFER: 'Bank Transfer',
  SPONSORED: 'Sponsored',
};

export const AdminStudentsPage: React.FC = () => {
  const { success: toastSuccess, error: toastError } = useToast();

  const [students, setStudents] = useState<AdminStudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [cohortFilter, setCohortFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | TuitionStatus>('ALL');
  const [methodFilter, setMethodFilter] = useState<'ALL' | 'MOMO' | 'BANK_TRANSFER' | 'SPONSORED'>('ALL');
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [serverStats, setServerStats] = useState<{ total: number; paid: number; conditional: number; unpaid: number } | null>(null);
  const PAGE_SIZE = 25;

  // Edit Tuition Modal state
  const [editingStudent, setEditingStudent] = useState<AdminStudentRow | null>(null);
  const [editStatus, setEditStatus] = useState<TuitionStatus>('PAID');
  const [editMethod, setEditMethod] = useState<TuitionMethod>('BANK_TRANSFER');
  const [editReference, setEditReference] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, methodFilter, cohortFilter]);

  const loadStudents = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        role: 'STUDENT',
        page: String(page),
        page_size: String(PAGE_SIZE),
      });
      if (debouncedSearch) qs.set('search', debouncedSearch);
      if (statusFilter !== 'ALL') qs.set('tuition_status', statusFilter);
      if (methodFilter !== 'ALL') qs.set('tuition_method', methodFilter);

      const res = await HttpClient.getInstance().get<any>(`/api/v1/auth/users/?${qs.toString()}`);
      const payload = res?.data || res;
      const raw = payload?.results || (Array.isArray(payload) ? payload : []);
      const list: AdminStudentRow[] = Array.isArray(raw) ? raw : [];
      setStudents(list.filter((u: any) => !u.role || u.role === 'STUDENT'));
      setTotalCount(Number(payload?.count ?? list.length));
      if (payload?.summary_counts) {
        setServerStats(payload.summary_counts);
      }
    } catch (err: any) {
      toastError(err?.message || 'Failed to load students.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, statusFilter, methodFilter]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const stats = useMemo(() => {
    if (serverStats) return serverStats;
    let paid = 0;
    let conditional = 0;
    let unpaid = 0;
    for (const s of students) {
      const st = s.tuition_payment_status || 'UNPAID';
      if (st === 'PAID') paid += 1;
      else if (st === 'CONDITIONAL') conditional += 1;
      else unpaid += 1;
    }
    return { total: totalCount || students.length, paid, conditional, unpaid };
  }, [serverStats, students, totalCount]);

  const cohortOptions = useMemo(() => {
    const names = new Set<string>();
    let hasUnassigned = false;
    for (const s of students) {
      const cohort = (s.cohort_name || s.reserved_cohort_name || '').trim();
      if (cohort) names.add(cohort);
      else hasUnassigned = true;
    }
    return {
      names: Array.from(names).sort((a, b) => a.localeCompare(b)),
      hasUnassigned,
    };
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const cohort = (s.cohort_name || s.reserved_cohort_name || '').trim();
      if (cohortFilter === '__UNASSIGNED__' && cohort) return false;
      if (cohortFilter !== 'ALL' && cohortFilter !== '__UNASSIGNED__' && cohort !== cohortFilter) return false;
      const st = s.tuition_payment_status || 'UNPAID';
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (methodFilter !== 'ALL' && s.tuition_payment_method !== methodFilter) return false;
      if (!q) return true;
      return (
        (s.full_name || '').toLowerCase().includes(q) ||
        (s.phone_number || '').toLowerCase().includes(q) ||
        (s.student_id || '').toLowerCase().includes(q) ||
        (s.tuition_payment_reference || '').toLowerCase().includes(q) ||
        (s.cohort_name || '').toLowerCase().includes(q) ||
        (s.reserved_cohort_name || '').toLowerCase().includes(q)
      );
    });
  }, [students, search, cohortFilter, statusFilter, methodFilter]);

  const openManageModal = (student: AdminStudentRow) => {
    setEditingStudent(student);
    const currentStatus = student.tuition_payment_status || 'UNPAID';
    setEditStatus(currentStatus === 'UNPAID' ? 'PAID' : currentStatus);
    setEditMethod(student.tuition_payment_method || 'BANK_TRANSFER');
    setEditReference(student.tuition_payment_reference || '');
  };

  const handleSaveTuition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;

    if ((editStatus === 'PAID' || editStatus === 'CONDITIONAL') && !editMethod) {
      toastError('Please select a payment method.');
      return;
    }

    setIsSaving(true);
    try {
      const res = await HttpClient.getInstance().patch<any>(
        `/api/v1/auth/users/${editingStudent.id}/tuition/`,
        {
          tuition_payment_status: editStatus,
          tuition_payment_method: editStatus === 'UNPAID' ? null : editMethod,
          tuition_payment_reference: editReference.trim(),
        }
      );
      const updated = res?.data || res;
      setStudents((prev) =>
        prev.map((row) => (row.id === editingStudent.id ? { ...row, ...updated } : row))
      );
      toastSuccess(`Updated ${editingStudent.full_name}'s payment status to ${editStatus}.`);
      setEditingStudent(null);
    } catch (err: any) {
      toastError(err?.message || 'Failed to update student payment status.');
    } finally {
      setIsSaving(false);
    }
  };

  const renderStatusBadge = (st?: TuitionStatus | null) => {
    const val = st || 'UNPAID';
    const styles: Record<TuitionStatus, { bg: string; color: string; border: string; label: string }> = {
      PAID: { bg: 'rgba(5, 150, 105, 0.12)', color: '#059669', border: 'rgba(5, 150, 105, 0.28)', label: 'Paid' },
      CONDITIONAL: { bg: 'rgba(217, 119, 6, 0.12)', color: '#d97706', border: 'rgba(217, 119, 6, 0.28)', label: 'Conditional' },
      UNPAID: { bg: 'rgba(220, 38, 38, 0.1)', color: '#dc2626', border: 'rgba(220, 38, 38, 0.24)', label: 'Unpaid' },
    };
    const cfg = styles[val];
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          padding: '3px 10px',
          borderRadius: '999px',
          fontSize: '0.74rem',
          fontWeight: 700,
          background: cfg.bg,
          color: cfg.color,
          border: `1px solid ${cfg.border}`,
        }}
      >
        {cfg.label}
      </span>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 4px 0', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <GraduationCap size={24} color="#0284c7" />
            <span>Students & Financial Status</span>
          </h1>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            Manage student enrollment, 72-hour seat holds, tuition payment status, and payment methods (MTN MoMo, Bank Transfer, Sponsored).
          </p>
        </div>
        <button
          type="button"
          onClick={loadStudents}
          className="btn btn-secondary btn-sm"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <RefreshCw size={14} />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '14px' }}>
        {[
          { label: 'Total Students', value: stats.total, color: '#0284c7', icon: <GraduationCap size={18} /> },
          { label: 'Paid', value: stats.paid, color: '#059669', icon: <CheckCircle2 size={18} /> },
          { label: 'Conditional', value: stats.conditional, color: '#d97706', icon: <Clock size={18} /> },
          { label: 'Unpaid', value: stats.unpaid, color: '#dc2626', icon: <AlertCircle size={18} /> },
        ].map((card) => (
          <div
            key={card.label}
            className="card"
            style={{
              padding: '16px 18px',
              borderRadius: '12px',
              border: '1px solid var(--border-subtle)',
              background: 'var(--bg-surface)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{card.label}</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: card.color, marginTop: '4px' }}>{card.value}</div>
            </div>
            <div style={{ color: card.color, opacity: 0.85 }}>{card.icon}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div
        className="card"
        style={{
          padding: '14px 16px',
          borderRadius: '12px',
          border: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          alignItems: 'center',
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={15} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, Student ID, cohort, or reference..."
            style={{
              width: '100%',
              padding: '8px 12px 8px 34px',
              borderRadius: '8px',
              border: '1px solid var(--border-medium)',
              background: 'var(--bg-surface-elevated)',
              color: 'var(--text-primary)',
              fontSize: '0.86rem',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <select
          value={cohortFilter}
          onChange={(e) => setCohortFilter(e.target.value)}
          style={{
            padding: '8px 12px',
            borderRadius: '8px',
            border: '1px solid var(--border-medium)',
            background: 'var(--bg-surface-elevated)',
            color: 'var(--text-primary)',
            fontSize: '0.84rem',
          }}
        >
          <option value="ALL">All Cohorts</option>
          {cohortOptions.names.map((name) => (
            <option key={name} value={name}>{name}</option>
          ))}
          {cohortOptions.hasUnassigned && (
            <option value="__UNASSIGNED__">No Cohort</option>
          )}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
          style={{
            padding: '8px 12px',
            borderRadius: '8px',
            border: '1px solid var(--border-medium)',
            background: 'var(--bg-surface-elevated)',
            color: 'var(--text-primary)',
            fontSize: '0.84rem',
          }}
        >
          <option value="ALL">All Payment Statuses</option>
          <option value="PAID">Paid</option>
          <option value="CONDITIONAL">Conditional</option>
          <option value="UNPAID">Unpaid</option>
        </select>

        <select
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value as any)}
          style={{
            padding: '8px 12px',
            borderRadius: '8px',
            border: '1px solid var(--border-medium)',
            background: 'var(--bg-surface-elevated)',
            color: 'var(--text-primary)',
            fontSize: '0.84rem',
          }}
        >
          <option value="ALL">All Payment Methods</option>
          <option value="MOMO">MTN MoMo</option>
          <option value="BANK_TRANSFER">Bank Transfer</option>
          <option value="SPONSORED">Sponsored</option>
        </select>
      </div>

      {/* Students Table */}
      <div
        className="card"
        style={{
          borderRadius: '12px',
          border: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface)',
          overflowX: 'auto',
        }}
      >
        {loading ? (
          <div style={{ padding: '48px', display: 'flex', justifyContent: 'center' }}>
            <Spinner message="Loading students..." />
          </div>
        ) : filteredStudents.length === 0 ? (
          <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            No students match the selected filters.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.74rem', textTransform: 'uppercase' }}>
                <th style={{ padding: '12px 14px' }}>Student</th>
                <th style={{ padding: '12px 14px' }}>Student ID</th>
                <th style={{ padding: '12px 14px' }}>Cohort / Seat Hold</th>
                <th style={{ padding: '12px 14px' }}>Payment Status</th>
                <th style={{ padding: '12px 14px' }}>Payment Method</th>
                <th style={{ padding: '12px 14px' }}>Reference</th>
                <th style={{ padding: '12px 14px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((s) => (
                <tr key={s.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{s.full_name || 'Student'}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{s.phone_number}</div>
                  </td>
                  <td style={{ padding: '12px 14px', fontFamily: 'monospace', fontSize: '0.8rem', color: s.student_id ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                    {s.student_id || 'Pending'}
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    {s.cohort_name ? (
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{s.cohort_name}</span>
                    ) : s.reserved_cohort_name ? (
                      <span style={{ fontSize: '0.78rem', color: '#0284c7', fontWeight: 600 }}>
                        72h Hold: {s.reserved_cohort_name}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>Unassigned</span>
                    )}
                  </td>
                  <td style={{ padding: '12px 14px' }}>{renderStatusBadge(s.tuition_payment_status)}</td>
                  <td style={{ padding: '12px 14px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                    {s.tuition_payment_method ? METHOD_LABELS[s.tuition_payment_method] || s.tuition_payment_method : '—'}
                  </td>
                  <td style={{ padding: '12px 14px', fontFamily: 'monospace', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {s.tuition_payment_reference || '—'}
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                    <button
                      type="button"
                      onClick={() => openManageModal(s)}
                      className="btn btn-secondary btn-sm"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.78rem' }}
                    >
                      <Edit3 size={13} />
                      <span>Manage Finance</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!loading && totalCount > PAGE_SIZE && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 16px',
              borderTop: '1px solid var(--border-subtle)',
              fontSize: '0.82rem',
              color: 'var(--text-secondary)',
            }}
          >
            <span>
              Page {page} of {totalPages} ({totalCount} students)
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Prev
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Manage Student Tuition Modal */}
      {editingStudent && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div
            className="card"
            style={{
              width: '100%',
              maxWidth: '460px',
              padding: '24px',
              borderRadius: '14px',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-medium)',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.3)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Update Student Tuition</h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  {editingStudent.full_name} • {editingStudent.phone_number}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveTuition} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Payment Status
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as TuitionStatus)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-medium)',
                    background: 'var(--bg-surface-elevated)',
                    color: 'var(--text-primary)',
                    fontSize: '0.9rem',
                  }}
                >
                  <option value="PAID">Paid</option>
                  <option value="CONDITIONAL">Conditional</option>
                  <option value="UNPAID">Unpaid</option>
                </select>
              </div>

              {editStatus !== 'UNPAID' && (
                <>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                      Payment Method
                    </label>
                    <select
                      value={editMethod}
                      onChange={(e) => setEditMethod(e.target.value as TuitionMethod)}
                      required
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1px solid var(--border-medium)',
                        background: 'var(--bg-surface-elevated)',
                        color: 'var(--text-primary)',
                        fontSize: '0.9rem',
                      }}
                    >
                      <option value="BANK_TRANSFER">Bank Transfer</option>
                      <option value="SPONSORED">School / Enterprise Sponsored</option>
                      <option value="MOMO">MTN Mobile Money</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                      Payment Reference / Bank Receipt (Optional)
                    </label>
                    <input
                      type="text"
                      value={editReference}
                      onChange={(e) => setEditReference(e.target.value)}
                      placeholder="e.g. BK-SLIP-2026-0041 or Sponsor Letter Ref"
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1px solid var(--border-medium)',
                        background: 'var(--bg-surface-elevated)',
                        color: 'var(--text-primary)',
                        fontSize: '0.88rem',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>
                </>
              )}

              <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', margin: 0 }}>
                Setting status to <strong>Paid</strong> or <strong>Conditional</strong> automatically confirms the student&apos;s cohort seat and assigns their official Student ID.
              </p>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button type="button" onClick={() => setEditingStudent(null)} className="btn btn-secondary btn-sm">
                  Cancel
                </button>
                <button type="submit" disabled={isSaving} className="btn btn-primary btn-sm">
                  {isSaving ? 'Saving...' : 'Save Financial Status'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
