import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  Home,
  BookOpen,
  ClipboardCheck,
  FileText,
  Users,
  Calendar,
  Signpost,
  Clock,
} from 'lucide-react';
import { useTranslation } from '../../context/I18nContext';
import {
  RecentHistoryService,
  formatRelativeHistoryTime,
  type RecentHistoryEntry,
  type HistoryItemKind,
} from '../../core/services/RecentHistoryService';

interface CanvasHistoryDrawerProps {
  userId: string;
  onClose: () => void;
}

const renderKindIcon = (kind: HistoryItemKind) => {
  const color = '#475569';
  switch (kind) {
    case 'course':
      return <Home size={16} color={color} />;
    case 'lesson':
      return <BookOpen size={16} color={color} />;
    case 'quiz':
    case 'activity':
    case 'grades':
      return <ClipboardCheck size={16} color={color} />;
    case 'group':
      return <Users size={16} color={color} />;
    case 'calendar':
      return <Calendar size={16} color={color} />;
    case 'signs':
      return <Signpost size={16} color={color} />;
    default:
      return <FileText size={16} color={color} />;
  }
};

export const CanvasHistoryDrawer: React.FC<CanvasHistoryDrawerProps> = ({ userId, onClose }) => {
  const navigate = useNavigate();
  const { language } = useTranslation();
  const isRw = language === 'rw';
  const [entries, setEntries] = useState<RecentHistoryEntry[]>(() =>
    RecentHistoryService.getInstance().getAll(userId)
  );

  useEffect(() => {
    const refresh = () => {
      setEntries(RecentHistoryService.getInstance().getAll(userId));
    };
    refresh();
    window.addEventListener('sifo:history-updated', refresh);
    return () => window.removeEventListener('sifo:history-updated', refresh);
  }, [userId]);

  const handleSelect = (entry: RecentHistoryEntry) => {
    navigate(entry.path);
    onClose();
  };

  return (
    <aside className="canvas-child-sidebar">
      <div
        className="canvas-child-sidebar-header"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '16px 20px 12px 20px',
          borderBottom: '1px solid #E5E7EB',
        }}
      >
        <h2
          style={{
            margin: 0,
            color: '#C82333',
            fontSize: '1.25rem',
            fontWeight: 700,
            letterSpacing: '0.01em',
          }}
        >
          {isRw ? 'Amateka ya Vuba' : 'Recent History'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          style={{
            background: '#FFFFFF',
            border: '1px solid #767676',
            borderRadius: '2px',
            cursor: 'pointer',
            padding: '4px',
            width: '34px',
            height: '34px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#333333',
            flexShrink: 0,
          }}
          title={isRw ? 'Funga' : 'Close'}
          aria-label={isRw ? 'Funga' : 'Close'}
        >
          <X size={18} strokeWidth={2.2} />
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 20px 24px 20px' }}>
        {entries.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 12px', color: '#64748B' }}>
            <Clock size={26} style={{ marginBottom: '10px', opacity: 0.6 }} />
            <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
              {isRw ? 'Nta mateka ya vuba ahari' : 'No recent history yet'}
            </div>
            <div style={{ fontSize: '0.8rem', lineHeight: 1.5 }}>
              {isRw
                ? 'Amasomo, imyitozo, n\'ibizamini usura bizajya bibikwa hano kugira ngo ubigereho byoroshye.'
                : 'Courses, lessons, quizzes, and pages you visit will appear here for quick access.'}
            </div>
          </div>
        ) : (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {entries.map((entry) => (
              <li
                key={`${entry.path}-${entry.visitedAt}`}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  paddingBottom: '12px',
                  borderBottom: '1px solid #F1F5F9',
                }}
              >
                <span style={{ marginTop: '2px', flexShrink: 0 }}>{renderKindIcon(entry.kind)}</span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <button
                    type="button"
                    onClick={() => handleSelect(entry)}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      margin: 0,
                      color: '#0055A5',
                      fontSize: '0.9rem',
                      fontWeight: 600,
                      textAlign: 'left',
                      cursor: 'pointer',
                      textDecoration: 'underline',
                      lineHeight: 1.35,
                      wordBreak: 'break-word',
                    }}
                  >
                    {entry.title}
                  </button>
                  {entry.subtitle && (
                    <div
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        color: '#475569',
                        textTransform: 'uppercase',
                        letterSpacing: '0.02em',
                        marginTop: '3px',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {entry.subtitle}
                    </div>
                  )}
                  <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '2px' }}>
                    {formatRelativeHistoryTime(entry.visitedAt, isRw)}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
};
