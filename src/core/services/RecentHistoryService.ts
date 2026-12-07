export type HistoryItemKind =
  | 'course'
  | 'lesson'
  | 'quiz'
  | 'activity'
  | 'grades'
  | 'group'
  | 'calendar'
  | 'signs'
  | 'page';

export interface RecentHistoryEntry {
  path: string;
  title: string;
  subtitle?: string;
  kind: HistoryItemKind;
  visitedAt: number;
}

const MAX_ENTRIES = 40;
const storageKey = (userId: string) => `sifo_recent_history:${userId || 'anon'}`;

export class RecentHistoryService {
  private static instance: RecentHistoryService;

  private constructor() {}

  public static getInstance(): RecentHistoryService {
    if (!RecentHistoryService.instance) {
      RecentHistoryService.instance = new RecentHistoryService();
    }
    return RecentHistoryService.instance;
  }

  public getAll(userId: string): RecentHistoryEntry[] {
    if (!userId) return [];
    try {
      const raw = localStorage.getItem(storageKey(userId));
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  public record(
    userId: string,
    entry: Omit<RecentHistoryEntry, 'visitedAt'> & { visitedAt?: number }
  ): void {
    if (!userId || !entry.path || !entry.title) return;
    try {
      const existing = this.getAll(userId);
      const filtered = existing.filter((item) => item.path !== entry.path);
      const next: RecentHistoryEntry[] = [
        {
          path: entry.path,
          title: entry.title,
          subtitle: entry.subtitle,
          kind: entry.kind,
          visitedAt: entry.visitedAt ?? Date.now(),
        },
        ...filtered,
      ].slice(0, MAX_ENTRIES);
      localStorage.setItem(storageKey(userId), JSON.stringify(next));
      window.dispatchEvent(new CustomEvent('sifo:history-updated'));
    } catch {
      // Ignore storage quota errors
    }
  }

  public clear(userId: string): void {
    if (!userId) return;
    try {
      localStorage.removeItem(storageKey(userId));
      window.dispatchEvent(new CustomEvent('sifo:history-updated'));
    } catch {
      // Ignore
    }
  }
}

export function formatRelativeHistoryTime(timestamp: number, isRw: boolean): string {
  const diffMs = Math.max(0, Date.now() - timestamp);
  const diffHours = Math.floor(diffMs / 3_600_000);
  const diffDays = Math.floor(diffMs / 86_400_000);

  if (diffHours < 1) {
    return isRw ? 'Ubu vuba' : 'just now';
  }
  if (diffDays === 0) {
    return isRw ? 'Uyu munsi' : 'today';
  }
  if (diffDays === 1) {
    return isRw ? 'Ejo hashize' : 'yesterday';
  }
  if (diffDays < 7) {
    return isRw ? `Hashize iminsi ${diffDays}` : `${diffDays} days ago`;
  }
  const weeks = Math.floor(diffDays / 7);
  if (weeks === 1) {
    return isRw ? 'Icyumweru gishize' : 'last week';
  }
  if (weeks < 5) {
    return isRw ? `Hashize ibyumweru ${weeks}` : `${weeks} weeks ago`;
  }
  return new Date(timestamp).toLocaleDateString(undefined, { dateStyle: 'medium' });
}
