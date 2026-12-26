import React from 'react';
import { Sparkles, Wrench, HelpCircle, Megaphone, BookOpen, GraduationCap } from 'lucide-react';

export interface CategoryMeta {
  labelKey: string;
  fallbackLabel: string;
  icon: React.ReactNode;
  badgeBg: string;
  badgeColor: string;
  border: string;
}

export const BROADCAST_CATEGORIES = [
  'SYSTEM_ANNOUNCEMENT',
  'PLATFORM_UPDATE',
  'TRAINING',
  'COURSE',
  'HELP_SUPPORT',
  'MAINTENANCE',
] as const;

export type BroadcastCategory = (typeof BROADCAST_CATEGORIES)[number];

export const getCategoryMeta = (cat: string): CategoryMeta => {
  switch ((cat || '').toUpperCase()) {
    case 'PLATFORM_UPDATE':
      return {
        labelKey: 'broadcast.catPlatformUpdate',
        fallbackLabel: 'Platform Update',
        icon: <Sparkles size={13} />,
        badgeBg: 'rgba(15, 23, 42, 0.06)',
        badgeColor: 'var(--text-primary)',
        border: 'var(--border-subtle)',
      };
    case 'MAINTENANCE':
      return {
        labelKey: 'broadcast.catMaintenance',
        fallbackLabel: 'Maintenance',
        icon: <Wrench size={13} />,
        badgeBg: '#FEF3C7',
        badgeColor: '#92400E',
        border: '#FDE68A',
      };
    case 'HELP_SUPPORT':
      return {
        labelKey: 'broadcast.catHelpSupport',
        fallbackLabel: 'Support',
        icon: <HelpCircle size={13} />,
        badgeBg: 'rgba(2, 132, 199, 0.08)',
        badgeColor: '#0369A1',
        border: 'rgba(2, 132, 199, 0.2)',
      };
    case 'TRAINING':
      return {
        labelKey: 'broadcast.catTraining',
        fallbackLabel: 'Training',
        icon: <GraduationCap size={13} />,
        badgeBg: 'rgba(2, 132, 199, 0.08)',
        badgeColor: '#0369A1',
        border: 'rgba(2, 132, 199, 0.2)',
      };
    case 'COURSE':
      return {
        labelKey: 'broadcast.catCourse',
        fallbackLabel: 'Course',
        icon: <BookOpen size={13} />,
        badgeBg: 'var(--bg-surface-elevated)',
        badgeColor: 'var(--text-secondary)',
        border: 'var(--border-subtle)',
      };
    case 'SYSTEM_ANNOUNCEMENT':
    default:
      return {
        labelKey: 'broadcast.catOfficial',
        fallbackLabel: 'Announcement',
        icon: <Megaphone size={13} />,
        badgeBg: 'var(--bg-surface-elevated)',
        badgeColor: 'var(--text-primary)',
        border: 'var(--border-subtle)',
      };
  }
};
