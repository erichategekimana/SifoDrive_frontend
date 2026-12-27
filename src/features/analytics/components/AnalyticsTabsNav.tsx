import React from 'react';
import { DollarSign, GraduationCap, BookOpen, Globe, Users, Layers, Activity } from 'lucide-react';
import type { AnalyticsTab } from '../types';

interface AnalyticsTabsNavProps {
  activeTab: AnalyticsTab;
  onTabChange: (tab: AnalyticsTab) => void;
  allowedSections: string[];
}

const ALL_TABS: Array<{ key: AnalyticsTab; label: string; icon: React.ReactNode }> = [
  { key: 'finance', label: 'Finance', icon: <DollarSign size={14} /> },
  { key: 'students', label: 'Students', icon: <GraduationCap size={14} /> },
  { key: 'lms', label: 'LMS & Studies', icon: <BookOpen size={14} /> },
  { key: 'public', label: 'Public & Exams', icon: <Globe size={14} /> },
  { key: 'users', label: 'Users & Partners', icon: <Users size={14} /> },
  { key: 'apps', label: 'Apps & Services', icon: <Layers size={14} /> },
  { key: 'operations', label: 'System & Errors', icon: <Activity size={14} /> },
];

export const AnalyticsTabsNav: React.FC<AnalyticsTabsNavProps> = ({
  activeTab,
  onTabChange,
  allowedSections,
}) => {
  const tabs = allowedSections.length > 0
    ? ALL_TABS.filter((t) => allowedSections.includes(t.key))
    : ALL_TABS;

  return (
    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '10px' }}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onTabChange(tab.key)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              borderRadius: '8px',
              border: `1px solid ${isActive ? '#0284c7' : 'var(--border-subtle)'}`,
              background: isActive ? '#0284c7' : 'var(--bg-surface)',
              color: isActive ? '#ffffff' : 'var(--text-secondary)',
              fontSize: '0.82rem',
              fontWeight: isActive ? 700 : 500,
              cursor: 'pointer',
            }}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
};
