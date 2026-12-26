import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Search,
  Check,
  X,
  Trash2,
  Plus,
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import type {
  PartnerInstitutionSubmission,
} from '../../features/settings/types';
import {
  getPlatformConfigSnapshot,
  subscribePlatformConfig,
} from '../../utils/platformConfigStore';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { HttpClient } from '../../core/api/HttpClient';
import { ApiEndpoints } from '../../core/api/ApiEndpoints';

export const AdminInstitutionsPage: React.FC = () => {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { showToast } = useToast();
  const isDark = theme === 'dark';

  const httpClient = HttpClient.getInstance();
  const [institutions, setInstitutions] = useState<PartnerInstitutionSubmission[]>(() => {
    const list = getPlatformConfigSnapshot().publicPartnerWithUs?.institutionSubmissions;
    return Array.isArray(list) ? list : [];
  });
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newInst, setNewInst] = useState({
    institutionName: '',
    contactPerson: '',
    phone: '',
    email: '',
    institutionType: 'auto_school',
    studentVolume: '50-200',
    notes: '',
  });

  const mapApiRegistration = (r: any): PartnerInstitutionSubmission => ({
    id: r.id,
    institutionName: r.institution_name || '',
    contactPerson: r.contact_person || '',
    phone: r.phone_number || '',
    email: r.email || '',
    institutionType: r.institution_type || 'auto_school',
    studentVolume: r.student_volume || '',
    notes: r.notes || undefined,
    status: (r.status || 'PENDING') as 'PENDING' | 'APPROVED' | 'REJECTED',
    createdAt: r.created_at || new Date().toISOString(),
  });

  const loadInstitutions = async () => {
    try {
      const res = await httpClient.get<any>(ApiEndpoints.ENTERPRISE.REGISTRATIONS);
      const list = Array.isArray(res) ? res : res?.data || res?.results || [];
      setInstitutions(list.map(mapApiRegistration));
    } catch {
      // keep existing state on error
    }
  };

  useEffect(() => {
    loadInstitutions();
    return subscribePlatformConfig((cfg) => {
      if (cfg.publicPartnerWithUs && institutions.length === 0) {
        const list = cfg.publicPartnerWithUs.institutionSubmissions;
        if (Array.isArray(list) && list.length > 0) {
          setInstitutions(list);
        }
      }
    });
  }, []);

  const persistInstitutions = (next: PartnerInstitutionSubmission[], toastMsg?: string) => {
    setInstitutions(next);
    if (toastMsg) showToast(toastMsg, 'success');
  };

  const handleUpdateStatus = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await httpClient.patch(`${ApiEndpoints.ENTERPRISE.REGISTRATIONS}${id}/`, { status });
      const next = institutions.map((s) => (s.id === id ? { ...s, status } : s));
      persistInstitutions(next, status === 'APPROVED' ? 'Institution approved' : 'Institution rejected');
    } catch (err: any) {
      showToast(err?.message || 'Failed to update institution status', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await httpClient.delete(`${ApiEndpoints.ENTERPRISE.REGISTRATIONS}${id}/`);
      const next = institutions.filter((s) => s.id !== id);
      persistInstitutions(next, 'Institution removed');
    } catch (err: any) {
      showToast(err?.message || 'Failed to remove institution', 'error');
    }
  };

  const handleAddInstitution = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await httpClient.post<any>(ApiEndpoints.ENTERPRISE.REGISTRATIONS, {
        institution_name: newInst.institutionName.trim(),
        contact_person: newInst.contactPerson.trim(),
        phone_number: newInst.phone.trim(),
        email: newInst.email.trim(),
        institution_type: newInst.institutionType,
        student_volume: newInst.studentVolume,
        notes: newInst.notes.trim(),
        status: 'APPROVED',
      });
      const created = res?.data || res;
      const entry = created?.id ? mapApiRegistration(created) : {
        id: `inst-sub-${Date.now()}`,
        institutionName: newInst.institutionName.trim(),
        contactPerson: newInst.contactPerson.trim(),
        phone: newInst.phone.trim(),
        email: newInst.email.trim(),
        institutionType: newInst.institutionType,
        studentVolume: newInst.studentVolume,
        notes: newInst.notes.trim() || undefined,
        status: 'APPROVED' as const,
        createdAt: new Date().toISOString(),
      };
      persistInstitutions([entry, ...institutions], 'Institution added');
      setNewInst({
        institutionName: '',
        contactPerson: '',
        phone: '',
        email: '',
        institutionType: 'auto_school',
        studentVolume: '50-200',
        notes: '',
      });
      setShowAddForm(false);
    } catch (err: any) {
      showToast(err?.message || 'Failed to add institution', 'error');
    }
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return institutions.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (q) {
        return (
          item.institutionName.toLowerCase().includes(q) ||
          item.contactPerson.toLowerCase().includes(q) ||
          item.email.toLowerCase().includes(q) ||
          item.phone.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [institutions, statusFilter, searchQuery]);

  return (
    <div style={{ padding: '24px 32px', maxWidth: '1360px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div
        className="glass-panel"
        style={{
          padding: '20px 24px',
          borderRadius: '16px',
          border: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigate('/admin/dashboard')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <ArrowLeft size={15} />
            <span>Back to Command Center</span>
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: 'rgba(5, 150, 105, 0.12)',
                color: '#059669',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Building2 size={18} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                Schools & Institutions Management
              </h2>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                Manage partner driving schools, TVETs, universities, and corporate fleet institutions.
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setShowAddForm((prev) => !prev)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <Plus size={15} />
          <span>{showAddForm ? 'Close Form' : 'Add Institution'}</span>
        </button>
      </div>

      {/* Add Institution Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddInstitution}
          className="glass-panel"
          style={{
            padding: '20px 24px',
            borderRadius: '16px',
            border: '1px solid var(--border-subtle)',
            background: 'var(--bg-surface)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
            <input
              type="text"
              required
              className="input"
              placeholder="Institution / Academy Name *"
              value={newInst.institutionName}
              onChange={(e) => setNewInst({ ...newInst, institutionName: e.target.value })}
            />
            <input
              type="text"
              required
              className="input"
              placeholder="Contact Person & Title *"
              value={newInst.contactPerson}
              onChange={(e) => setNewInst({ ...newInst, contactPerson: e.target.value })}
            />
            <input
              type="tel"
              required
              className="input"
              placeholder="Phone Number *"
              value={newInst.phone}
              onChange={(e) => setNewInst({ ...newInst, phone: e.target.value })}
            />
            <input
              type="email"
              required
              className="input"
              placeholder="Official Email *"
              value={newInst.email}
              onChange={(e) => setNewInst({ ...newInst, email: e.target.value })}
            />
            <select
              className="input"
              value={newInst.institutionType}
              onChange={(e) => setNewInst({ ...newInst, institutionType: e.target.value })}
            >
              <option value="auto_school">Licensed Driving School</option>
              <option value="high_school">Secondary / TVET School</option>
              <option value="university">University / Higher Institute</option>
              <option value="corporate">Corporate Company or NGO</option>
            </select>
            <select
              className="input"
              value={newInst.studentVolume}
              onChange={(e) => setNewInst({ ...newInst, studentVolume: e.target.value })}
            >
              <option value="10-50">10 - 50 students</option>
              <option value="50-200">50 - 200 students</option>
              <option value="200-500">200 - 500 students</option>
              <option value="500+">500+ students</option>
            </select>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowAddForm(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              Save Institution
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search Bar */}
      <div
        className="glass-panel"
        style={{
          padding: '14px 20px',
          borderRadius: '16px',
          border: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className="btn btn-secondary btn-sm"
              style={{
                borderColor: statusFilter === st ? '#0284c7' : undefined,
                color: statusFilter === st ? (isDark ? '#38bdf8' : '#0284c7') : undefined,
                fontWeight: statusFilter === st ? 700 : 600,
              }}
            >
              {st}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', minWidth: '240px', flex: '0 1 300px' }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: '11px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
              pointerEvents: 'none',
            }}
          />
          <input
            type="text"
            className="input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search institution, contact, email..."
            style={{ width: '100%', paddingLeft: '32px', fontSize: '0.84rem' }}
          />
        </div>
      </div>

      {/* Table */}
      <div
        className="glass-panel"
        style={{
          padding: '20px 24px',
          borderRadius: '16px',
          border: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface)',
        }}
      >
        {filtered.length === 0 ? (
          <div style={{ padding: '40px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            No institutions found.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left' }}>
                  <th style={{ padding: '10px 12px', color: 'var(--text-muted)', fontWeight: 600 }}>Institution</th>
                  <th style={{ padding: '10px 12px', color: 'var(--text-muted)', fontWeight: 600 }}>Contact Person</th>
                  <th style={{ padding: '10px 12px', color: 'var(--text-muted)', fontWeight: 600 }}>Type & Volume</th>
                  <th style={{ padding: '10px 12px', color: 'var(--text-muted)', fontWeight: 600 }}>Status</th>
                  <th style={{ padding: '10px 12px', color: 'var(--text-muted)', fontWeight: 600 }}>Date</th>
                  <th style={{ padding: '10px 12px', color: 'var(--text-muted)', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((sub) => (
                  <tr key={sub.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      <div>{sub.institutionName || 'Institution'}</div>
                      {sub.notes && (
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                          {sub.notes}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '12px', color: 'var(--text-primary)' }}>
                      <div style={{ fontWeight: 600 }}>{sub.contactPerson || '—'}</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {[sub.phone, sub.email].filter(Boolean).join(' • ')}
                      </div>
                    </td>
                    <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>
                      <div>{sub.institutionType || '—'}</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {sub.studentVolume ? `${sub.studentVolume} students/mo` : ''}
                      </div>
                    </td>
                    <td style={{ padding: '12px' }}>
                      <Badge
                        variant={
                          sub.status === 'APPROVED'
                            ? 'success'
                            : sub.status === 'REJECTED'
                            ? 'neutral'
                            : 'warning'
                        }
                      >
                        {sub.status}
                      </Badge>
                    </td>
                    <td style={{ padding: '12px', color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                      {new Date(sub.createdAt).toLocaleDateString('en-RW')}
                    </td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                        {sub.status !== 'APPROVED' && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleUpdateStatus(sub.id, 'APPROVED')}
                            title="Approve"
                            style={{ padding: '5px 8px', color: '#059669' }}
                          >
                            <Check size={14} />
                          </button>
                        )}
                        {sub.status !== 'REJECTED' && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleUpdateStatus(sub.id, 'REJECTED')}
                            title="Reject"
                            style={{ padding: '5px 8px', color: '#f59e0b' }}
                          >
                            <X size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleDelete(sub.id)}
                          title="Delete"
                          style={{ padding: '5px 8px', color: '#ef4444' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
