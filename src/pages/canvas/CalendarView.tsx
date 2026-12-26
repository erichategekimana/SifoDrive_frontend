import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Clock,
  Video,
  RotateCcw,
  X,
  Filter,
  ExternalLink,
  Calendar,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useTranslation } from '../../context/I18nContext';
import { useAuth } from '../../context/AuthContext';
import { LiveClassService } from '../../core/services/LiveClassService';
import { TutorLmsService } from '../../core/services/TutorLmsService';
import { HttpClient } from '../../core/api/HttpClient';
import { MobileSideDrawer } from '../../components/canvas/MobileSideDrawer';

export interface CalendarEvent {
  id: string;
  dateStr: string; // YYYY-MM-DD
  day: number;
  time: string;
  title: string;
  category: 'LIVE_CLASS' | 'QUIZ' | 'ACTIVITY' | 'EXAM';
  courseCode?: string;
  cohortName?: string;
  isPlatformWide?: boolean;
  courseTitle?: string;
  courseTag?: string;
  meetLink?: string;
  description?: string;
}

function toLocalDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const CalendarView: React.FC = () => {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { user } = useAuth();
  const isDark = theme === 'dark';

  // 1. Date & View State
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month' | 'agenda'>('month');
  const [selectedCourse, setSelectedCourse] = useState<string>('ALL');

  // Event category filters (Live Classes, Quizzes, Activities, Exams)
  const [showLiveClasses, setShowLiveClasses] = useState<boolean>(true);
  const [showQuizzes, setShowQuizzes] = useState<boolean>(true);
  const [showActivities, setShowActivities] = useState<boolean>(true);
  const [showExams, setShowExams] = useState<boolean>(true);

  // 2. Dynamic Backend Events & Tutor Assigned Cohorts
  const [dynamicEvents, setDynamicEvents] = useState<CalendarEvent[]>([]);
  const [tutorCohorts, setTutorCohorts] = useState<Array<{ name: string; isEnded: boolean }>>([]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed

  const getMonthLong = (m: number) => t(`studentPortal.calendar.months.${m}`);
  const getMonthShort = (m: number) => t(`studentPortal.calendar.monthsShort.${m}`);

  // Format month and year title using centralized locales (e.g., "December 2026" / "Ukuboza 2026")
  const currentMonthTitle = useMemo(() => {
    return `${getMonthLong(month)} ${year}`;
  }, [month, year, t]);

  const currentMonthShort = useMemo(() => {
    return getMonthShort(month);
  }, [month, t]);

  // Fetch real events from Backend in parallel (split month-scoped classes from role-scoped events)
  const [monthClassEvents, setMonthClassEvents] = useState<CalendarEvent[]>([]);
  const [staticRoleEvents, setStaticRoleEvents] = useState<CalendarEvent[]>([]);

  const mapClassesToEvents = (classes: any[]): CalendarEvent[] => {
    const out: CalendarEvent[] = [];
    classes.forEach((c) => {
      if (String(c.status || '').toUpperCase() === 'CANCELLED') return;
      const rawDate = c.scheduledDate || (c as any).scheduled_date || (c as any).scheduled_at;
      if (!rawDate) return;
      const dateStr = rawDate.split('T')[0];
      const parts = dateStr.split('-');
      const dayNum = parseInt(parts[2], 10);
      const realCohortName =
        c.cohortId && c.cohortName && c.cohortName !== 'All Enrolled Students'
          ? c.cohortName
          : undefined;
      out.push({
        id: `live-${c.id}`,
        dateStr,
        day: isNaN(dayNum) ? 1 : dayNum,
        time: c.getFormattedTimeRange() || `${c.startTime?.slice(0, 5)} - ${c.endTime?.slice(0, 5)}`,
        title: c.title,
        category: 'LIVE_CLASS',
        cohortName: realCohortName,
        isPlatformWide: !realCohortName,
        courseCode: realCohortName || t('studentPortal.calendar.classes'),
        courseTag: t('studentPortal.calendar.classes'),
        meetLink: c.googleMeetUrl || undefined,
        description: c.topic || '',
      });
    });
    return out;
  };

  // Month-scoped live classes (runs only when user changes month)
  useEffect(() => {
    let isMounted = true;
    const activeMonthParam = `${year}-${String(month + 1).padStart(2, '0')}`;
    LiveClassService.getInstance()
      .getClasses({ month: activeMonthParam })
      .then((monthClasses) => {
        if (isMounted) setMonthClassEvents(mapClassesToEvents(monthClasses || []));
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [year, month]);

  // Role-scoped events (fetched ONCE in parallel, not re-fetched on month prev/next)
  useEffect(() => {
    let isMounted = true;
    const isTutorRole = user?.role === 'TUTOR';
    const isAdminRole = user?.role === 'SYSTEM_ADMIN' || user?.role === 'TRAINING_ADMIN';

    const fetchStaticEvents = async () => {
      try {
        const eventsList: CalendarEvent[] = [];
        const http = HttpClient.getInstance();

        if (isTutorRole) {
          const [upcomingClasses, assignedCohorts, deadlines] = await Promise.all([
            LiveClassService.getInstance().getClasses({ upcoming: true }).catch(() => []),
            TutorLmsService.getInstance().getTutorCohorts().catch(() => []),
            TutorLmsService.getInstance().getTutorDeadlines().catch(() => []),
          ]);

          if (!isMounted) return;
          eventsList.push(...mapClassesToEvents(upcomingClasses || []));

          const todayIso = toLocalDateKey(new Date());
          setTutorCohorts(
            assignedCohorts
              .filter((c: any) => Boolean(c?.name))
              .map((c: any) => ({
                name: c.name,
                isEnded:
                  String(c.status || '').toLowerCase() === 'ended' ||
                  Boolean(c.end_date && String(c.end_date).slice(0, 10) < todayIso),
              }))
          );

          deadlines.forEach((item: any) => {
            const targetDate = item.extended_deadline || item.due_date;
            if (!targetDate) return;
            const d = new Date(targetDate);
            if (isNaN(d.getTime())) return;
            const dateStr = toLocalDateKey(d);
            const isQuiz = item.type === 'QUIZ';
            eventsList.push({
              id: `${isQuiz ? 'quiz' : 'act'}-${item.id}`,
              dateStr,
              day: d.getDate(),
              time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              title: item.title,
              category: isQuiz ? 'QUIZ' : 'ACTIVITY',
              cohortName: item.cohort_name || undefined,
              courseTitle: item.course_title || undefined,
              courseCode: item.cohort_name || item.course_title || (isQuiz ? 'Quiz' : 'Activity'),
              courseTag: isQuiz ? 'Quiz' : 'Activity',
              description: [item.course_title, item.cohort_name].filter(Boolean).join(' • '),
            });
          });
        } else {
          const [upcomingClasses, activities, quizRes, examRes] = await Promise.all([
            LiveClassService.getInstance().getClasses({ upcoming: true }).catch(() => []),
            TutorLmsService.getInstance().getStudentCohortActivities().catch(() => []),
            http.get('/api/v1/lms/quizzes/').catch(() => null),
            isAdminRole ? http.get('/api/v1/examinations/admin/sessions/').catch(() => null) : Promise.resolve(null),
          ]);

          if (!isMounted) return;
          eventsList.push(...mapClassesToEvents(upcomingClasses || []));

          (Array.isArray(activities) ? activities : []).forEach((act: any) => {
            const targetDate = act.due_date || act.open_date;
            if (targetDate) {
              const d = new Date(targetDate);
              if (isNaN(d.getTime())) return;
              const dateStr = toLocalDateKey(d);
              eventsList.push({
                id: `act-${act.id}`,
                dateStr,
                day: d.getDate(),
                time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                title: act.title,
                category: 'ACTIVITY',
                cohortName: act.cohort_name || undefined,
                courseTitle: act.course_title || undefined,
                courseCode: act.course_title || act.cohort_name || 'Activity',
                courseTag: 'Activity',
                description: act.description || 'Submission due date for graded assignment.',
              });
            }
          });

          const quizzes = Array.isArray((quizRes as any)?.data)
            ? (quizRes as any).data
            : Array.isArray(quizRes)
            ? quizRes
            : [];
          quizzes.forEach((q: any) => {
            const targetDate = q.deadline || q.closing_date || q.open_date;
            if (targetDate) {
              const d = new Date(targetDate);
              if (isNaN(d.getTime())) return;
              const dateStr = toLocalDateKey(d);
              eventsList.push({
                id: `quiz-${q.id}`,
                dateStr,
                day: d.getDate(),
                time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                title: q.title,
                category: q.is_final_exam ? 'EXAM' : 'QUIZ',
                courseTitle: q.course_title || undefined,
                courseCode: q.course_title || 'Quiz',
                courseTag: q.is_final_exam ? 'Exam' : 'Quiz',
                description: q.description || 'Cohort assessment and knowledge evaluation.',
              });
            }
          });

          const examsData =
            (examRes as any)?.data?.results ||
            (Array.isArray((examRes as any)?.data) ? (examRes as any).data : Array.isArray(examRes) ? examRes : []);
          examsData.forEach((ex: any) => {
            const targetDate = ex.started_at || ex.submitted_at || ex.created_at;
            if (targetDate) {
              const d = new Date(targetDate);
              if (isNaN(d.getTime())) return;
              const dateStr = toLocalDateKey(d);
              eventsList.push({
                id: `exam-${ex.id}`,
                dateStr,
                day: d.getDate(),
                time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                title: ex.cohort?.name ? `${ex.cohort.name} Examination` : 'Official Examination Session',
                category: 'EXAM',
                cohortName: ex.cohort?.name || undefined,
                courseCode: ex.cohort?.name || 'Examination',
                courseTag: 'Exam',
                description: 'Official proctored examination session.',
              });
            }
          });
        }

        if (isMounted) {
          setStaticRoleEvents(eventsList);
        }
      } catch (err) {
        console.warn('Could not load dynamic calendar events:', err);
      }
    };

    fetchStaticEvents();
    return () => {
      isMounted = false;
    };
  }, [user?.role]);

  // Merge month-scoped classes with role-scoped events (deduplicated by event ID)
  useEffect(() => {
    const merged = new Map<string, CalendarEvent>();
    staticRoleEvents.forEach((ev) => merged.set(ev.id, ev));
    monthClassEvents.forEach((ev) => merged.set(ev.id, ev));
    setDynamicEvents(Array.from(merged.values()));
  }, [monthClassEvents, staticRoleEvents]);

  // Real backend events from LiveClassService and Cohort Activities
  const allEvents = useMemo(() => {
    return dynamicEvents;
  }, [dynamicEvents]);

  const isTutorRole = user?.role === 'TUTOR';

  // Available filter options: Real assigned cohorts for Tutors (never 'All Enrolled Students'); Courses/Cohorts for others
  const availableCourses = useMemo(() => {
    const list = new Set<string>();
    if (isTutorRole) {
      tutorCohorts.forEach((c) => list.add(c.name));
      allEvents.forEach((ev) => {
        if (ev.cohortName && ev.cohortName !== 'All Enrolled Students') {
          list.add(ev.cohortName);
        }
      });
    } else {
      allEvents.forEach((ev) => {
        const key = ev.courseTitle || ev.cohortName || ev.courseCode;
        if (key && key !== 'All Enrolled Students') list.add(key);
      });
    }
    return Array.from(list).sort();
  }, [allEvents, isTutorRole, tutorCohorts]);

  const courseFilteredEvents = useMemo(() => {
    if (selectedCourse === 'ALL') return allEvents;
    const selectedCohortMeta = tutorCohorts.find((c) => c.name === selectedCourse);
    const includePlatformWide = !selectedCohortMeta?.isEnded;
    return allEvents.filter(
      (ev) =>
        ev.cohortName === selectedCourse ||
        ev.courseTitle === selectedCourse ||
        ev.courseCode === selectedCourse ||
        (includePlatformWide && ev.isPlatformWide)
    );
  }, [allEvents, selectedCourse, tutorCohorts]);

  // Filter events based on selected course/cohort and event category toggles
  const filteredEvents = useMemo(() => {
    return courseFilteredEvents.filter((ev) => {
      if (ev.category === 'LIVE_CLASS' && !showLiveClasses) return false;
      if (ev.category === 'QUIZ' && !showQuizzes) return false;
      if (ev.category === 'ACTIVITY' && !showActivities) return false;
      if (ev.category === 'EXAM' && !showExams) return false;
      return true;
    });
  }, [courseFilteredEvents, showLiveClasses, showQuizzes, showActivities, showExams]);

  // Calendar math: Sunday is column 0 (Sun, Mon, Tue, Wed, Thu, Fri, Sat) matching reference
  const calendarGrid = useMemo(() => {
    const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
    const startDayIndex = firstDayOfWeek; // Direct Sunday alignment

    const daysInPrevMonth = new Date(year, month, 0).getDate();
    const cells = [];

    // Previous month padding
    for (let i = startDayIndex - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const prevDate = new Date(year, month - 1, d);
      const prevY = prevDate.getFullYear();
      const prevM = String(prevDate.getMonth() + 1).padStart(2, '0');
      cells.push({
        day: d,
        isCurrentMonth: false,
        dateKey: `${prevY}-${prevM}-${String(d).padStart(2, '0')}`,
      });
    }

    // Current month days
    for (let d = 1; d <= daysInCurrentMonth; d++) {
      cells.push({
        day: d,
        isCurrentMonth: true,
        dateKey: `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      });
    }

    // Next month padding (standard 35/42 cells grid)
    const totalCells = Math.ceil(cells.length / 7) * 7;
    const nextDaysCount = Math.max(0, totalCells - cells.length);
    for (let d = 1; d <= nextDaysCount; d++) {
      const nextDate = new Date(year, month + 1, d);
      const nextY = nextDate.getFullYear();
      const nextM = String(nextDate.getMonth() + 1).padStart(2, '0');
      cells.push({
        day: d,
        isCurrentMonth: false,
        dateKey: `${nextY}-${nextM}-${String(d).padStart(2, '0')}`,
      });
    }

    return cells;
  }, [year, month]);

  const weekdayKeys = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

  // Active week dates (Sun..Sat) containing currentDate
  const activeWeekDates = useMemo(() => {
    const start = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate() - currentDate.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      return {
        date: d,
        label: t(`studentPortal.calendar.${weekdayKeys[d.getDay()]}`),
        dayNum: d.getDate(),
        dateKey: toLocalDateKey(d),
      };
    });
  }, [currentDate, t]);

  // Stepper label adapts to active view mode (translated months)
  const stepperLabel = useMemo(() => {
    if (viewMode === 'day') {
      return `${getMonthShort(currentDate.getMonth())} ${currentDate.getDate()}, ${currentDate.getFullYear()}`;
    }
    if (viewMode === 'week') {
      const first = activeWeekDates[0].date;
      const last = activeWeekDates[6].date;
      const f = `${getMonthShort(first.getMonth())} ${first.getDate()}`;
      const l = `${getMonthShort(last.getMonth())} ${last.getDate()}`;
      return `${f} – ${l}`;
    }
    return currentMonthTitle;
  }, [viewMode, currentDate, activeWeekDates, currentMonthTitle, t]);

  // Navigation handlers (step by day/week/month depending on viewMode)
  const handlePrevPeriod = () => {
    if (viewMode === 'day') {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate() - 1));
    } else if (viewMode === 'week') {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate() - 7));
    } else {
      setCurrentDate(new Date(year, month - 1, 1));
    }
    setSelectedEvent(null);
  };

  const handleNextPeriod = () => {
    if (viewMode === 'day') {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate() + 1));
    } else if (viewMode === 'week') {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate() + 7));
    } else {
      setCurrentDate(new Date(year, month + 1, 1));
    }
    setSelectedEvent(null);
  };

  const handleToday = () => {
    setCurrentDate(new Date());
    setSelectedEvent(null);
  };

  // Check if cell is today
  const todayDate = new Date();
  const isActualToday = (dayNum: number, isCurrMonth: boolean) => {
    return (
      isCurrMonth &&
      dayNum === todayDate.getDate() &&
      month === todayDate.getMonth() &&
      year === todayDate.getFullYear()
    );
  };

  // Color tokens with dimmed backgrounds and crisp readable text
  const getEventVisuals = (category: CalendarEvent['category']) => {
    switch (category) {
      case 'LIVE_CLASS':
        return {
          chipBg: isDark ? 'rgba(99, 102, 241, 0.16)' : '#EEF2FF', // Dimmed soft indigo
          chipBorder: isDark ? 'rgba(99, 102, 241, 0.45)' : '#C7D2FE',
          chipText: isDark ? '#E0E7FF' : '#312E81', // Crisp high contrast text
          accent: '#4338CA',
          tagBg: '#4338CA',
          btnBorder: '#2563EB',
          btnText: '#2563EB',
          label: 'Live Class',
          actionText: 'Join Class',
        };
      case 'QUIZ':
        return {
          chipBg: isDark ? 'rgba(239, 68, 68, 0.16)' : '#FEF2F2', // Dimmed soft rose
          chipBorder: isDark ? 'rgba(239, 68, 68, 0.45)' : '#FECACA',
          chipText: isDark ? '#FEE2E2' : '#991B1B', // Crisp high contrast red text
          accent: '#EF4444',
          tagBg: '#EF4444',
          btnBorder: '#DC2626',
          btnText: '#DC2626',
          label: 'Quiz',
          actionText: 'Take Quiz',
        };
      case 'ACTIVITY':
        return {
          chipBg: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5', // Dimmed soft emerald
          chipBorder: isDark ? 'rgba(16, 185, 129, 0.45)' : '#A7F3D0',
          chipText: isDark ? '#D1FAE5' : '#065F46', // Crisp high contrast green text
          accent: '#10B981',
          tagBg: '#10B981',
          btnBorder: '#059669',
          btnText: '#059669',
          label: 'Activity',
          actionText: 'View Activity',
        };
      case 'EXAM':
      default:
        return {
          chipBg: isDark ? 'rgba(245, 158, 11, 0.16)' : '#FFFBEB', // Dimmed soft amber
          chipBorder: isDark ? 'rgba(245, 158, 11, 0.45)' : '#FDE68A',
          chipText: isDark ? '#FEF3C7' : '#92400E', // Crisp high contrast amber text
          accent: '#F59E0B',
          tagBg: '#F59E0B',
          btnBorder: '#D97706',
          btnText: '#D97706',
          label: 'Examination',
          actionText: 'View Exam',
        };
    }
  };

  // Top 5 upcoming events: prioritizes other events (quizzes, activities, exams)
  // and backfills with live classes only if fewer than 5 other events are available.
  const upcomingEvents = useMemo(() => {
    const todayStr = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`;

    // Filter events that occur today or in the future
    const futureEvents = filteredEvents.filter((ev) => {
      if (ev.dateStr) {
        return ev.dateStr >= todayStr;
      }
      return ev.day >= todayDate.getDate();
    });

    // Chronological comparator helper
    const sortChronological = (a: CalendarEvent, b: CalendarEvent) => {
      if (a.dateStr && b.dateStr && a.dateStr !== b.dateStr) {
        return a.dateStr.localeCompare(b.dateStr);
      }
      return a.day - b.day;
    };

    // Separate other events (quizzes, activities, exams) from classes
    const nonClassEvents = futureEvents
      .filter((ev) => ev.category !== 'LIVE_CLASS')
      .sort(sortChronological);

    const classEvents = futureEvents
      .filter((ev) => ev.category === 'LIVE_CLASS')
      .sort(sortChronological);

    // Prioritize non-classes, and backfill with classes up to 5 total
    const result: CalendarEvent[] = [...nonClassEvents.slice(0, 5)];
    const needed = 5 - result.length;
    if (needed > 0) {
      result.push(...classEvents.slice(0, needed));
    }

    // Sort final 5 events chronologically for clean presentation
    return result.sort(sortChronological);
  }, [filteredEvents, todayDate]);

  return (
    <div
      style={{
        width: '100%',
        paddingBottom: '40px',
        boxSizing: 'border-box',
        fontFamily: "'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* ─────────────────────────────────────────────────────────────
          1. TOP BAR: Segmented Capsule & Month Stepper on Rich Gradient
         ───────────────────────────────────────────────────────────── */}
      <div
        className="canvas-calendar-toolbar"
        style={{
          background: isDark ? '#1E293B' : '#0055A5',
          padding: '14px 20px',
          borderRadius: '14px',
          marginBottom: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          boxShadow: '0 2px 10px rgba(0, 0, 0, 0.06)',
        }}
      >
        {/* Left: View Switcher Capsule (Day, Week, Month, Agenda) */}
        <div
          style={{
            display: 'inline-flex',
            padding: '4px',
            backgroundColor: 'rgba(255, 255, 255, 0.16)',
            backdropFilter: 'blur(10px)',
            borderRadius: '9999px',
            border: '1px solid rgba(255, 255, 255, 0.22)',
          }}
        >
          {(['day', 'week', 'month', 'agenda'] as const).map((mode) => {
            const isActive = viewMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                style={{
                  padding: '7px 22px',
                  borderRadius: '9999px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.86rem',
                  fontWeight: isActive ? 700 : 500,
                  fontFamily: "'Outfit', sans-serif",
                  backgroundColor: isActive ? '#1E293B' : 'transparent',
                  color: isActive ? '#FFFFFF' : 'rgba(255, 255, 255, 0.92)',
                  boxShadow: isActive ? '0 2px 8px rgba(0, 0, 0, 0.22)' : 'none',
                  transition: 'all 0.15s ease',
                  textTransform: 'capitalize',
                }}
              >
                {t(`studentPortal.calendar.${mode}`)}
              </button>
            );
          })}
        </div>

        {/* Right: Controls (No Add Event button as requested) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {/* Mobile Filters & Upcoming Drawer Button */}
          <button
            type="button"
            className="mobile-drawer-trigger"
            onClick={() => setMobileDrawerOpen(true)}
            style={{
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              borderRadius: '9999px',
              backgroundColor: 'rgba(255, 255, 255, 0.18)',
              border: '1px solid rgba(255, 255, 255, 0.28)',
              color: '#FFFFFF',
              fontSize: '0.82rem',
              fontWeight: 600,
              fontFamily: "'Outfit', sans-serif",
              cursor: 'pointer',
            }}
          >
            <Filter size={14} />
            <span>{t('studentPortal.calendar.eventFilters')}</span>
          </button>

          {/* Today Button */}
          <button
            type="button"
            onClick={handleToday}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 16px',
              borderRadius: '9999px',
              backgroundColor: 'rgba(255, 255, 255, 0.18)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              color: '#FFFFFF',
              fontSize: '0.84rem',
              fontWeight: 600,
              fontFamily: "'Outfit', sans-serif",
              cursor: 'pointer',
              backdropFilter: 'blur(10px)',
              transition: 'all 0.15s ease',
            }}
          >
            <RotateCcw size={14} />
            <span>{t('studentPortal.calendar.today')}</span>
          </button>

          {/* Month Stepper Capsule */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              backgroundColor: 'rgba(255, 255, 255, 0.18)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              borderRadius: '9999px',
              padding: '2px 4px',
              backdropFilter: 'blur(10px)',
            }}
          >
            <button
              type="button"
              onClick={handlePrevPeriod}
              title="Previous"
              style={{
                background: 'none',
                border: 'none',
                color: '#FFFFFF',
                padding: '6px 8px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <ChevronLeft size={16} />
            </button>
            <span
              style={{
                color: '#FFFFFF',
                fontSize: '0.86rem',
                fontWeight: 700,
                padding: '0 10px',
                minWidth: '125px',
                textAlign: 'center',
                fontFamily: "'Outfit', sans-serif",
              }}
            >
              {stepperLabel}
            </span>
            <button
              type="button"
              onClick={handleNextPeriod}
              title="Next"
              style={{
                background: 'none',
                border: 'none',
                color: '#FFFFFF',
                padding: '6px 8px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          2. MAIN CONTENT: 2-COLUMN LAYOUT (CALENDAR + UPCOMING EVENTS)
         ───────────────────────────────────────────────────────────── */}
      <div
        className="canvas-calendar-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) 330px',
          gap: '24px',
          alignItems: 'start',
        }}
      >
        {/* ─── LEFT: CALENDAR VIEW CONTAINER ─── */}
        <div className="canvas-calendar-month-wrap" style={{ minWidth: 0, width: '100%' }}>
          {viewMode === 'month' ? (
            /* Month Calendar Card matching screenshot */
            <div
              style={{
                backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                borderRadius: '20px',
                border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
                padding: 'clamp(14px, 3vw, 24px)',
                boxSizing: 'border-box',
              }}
            >
              {/* Header inside Card: Month Title on Left, Filter by Course on Right */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px 14px',
                  marginBottom: '20px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <h2
                    style={{
                      margin: 0,
                      fontSize: '1.72rem',
                      fontWeight: 700,
                      color: isDark ? '#F8FAFC' : '#0F172A',
                      fontFamily: "'Outfit', sans-serif",
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {currentMonthTitle}
                  </h2>
                </div>

                {/* Filter by Course Dropdown */}
                <div style={{ position: 'relative' }}>
                  <select
                    value={selectedCourse}
                    onChange={(e) => setSelectedCourse(e.target.value)}
                    style={{
                      appearance: 'none',
                      backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                      border: isDark ? '1px solid #334155' : '1px solid #CBD5E1',
                      borderRadius: '10px',
                      padding: '9px 38px 9px 16px',
                      fontSize: '0.88rem',
                      fontWeight: 600,
                      color: isDark ? '#F8FAFC' : '#334155',
                      cursor: 'pointer',
                      outline: 'none',
                      fontFamily: "'Outfit', sans-serif",
                      boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
                      transition: 'border-color 0.15s ease',
                    }}
                  >
                    <option value="ALL">{isTutorRole ? t('studentPortal.calendar.allCohorts') : t('studentPortal.calendar.allCourses')}</option>
                    {availableCourses.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={16}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      pointerEvents: 'none',
                      color: isDark ? '#94A3B8' : '#64748B',
                    }}
                  />
                </div>
              </div>

              {/* Day of Week Row + Month Grid (horizontally scrollable on mobile via canvas-calendar-month-inner) */}
              <div className="canvas-calendar-month-wrap">
              <div className="canvas-calendar-month-inner">
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                  textAlign: 'center',
                  fontSize: '0.92rem',
                  fontWeight: 600,
                  color: isDark ? '#CBD5E1' : '#334155',
                  paddingBottom: '14px',
                  fontFamily: "'Outfit', sans-serif",
                }}
              >
                <div style={{ minWidth: 0, overflow: 'hidden' }}>{t('studentPortal.calendar.sun')}</div>
                <div style={{ minWidth: 0, overflow: 'hidden' }}>{t('studentPortal.calendar.mon')}</div>
                <div style={{ minWidth: 0, overflow: 'hidden' }}>{t('studentPortal.calendar.tue')}</div>
                <div style={{ minWidth: 0, overflow: 'hidden' }}>{t('studentPortal.calendar.wed')}</div>
                <div style={{ minWidth: 0, overflow: 'hidden' }}>{t('studentPortal.calendar.thu')}</div>
                <div style={{ minWidth: 0, overflow: 'hidden' }}>{t('studentPortal.calendar.fri')}</div>
                <div style={{ minWidth: 0, overflow: 'hidden' }}>{t('studentPortal.calendar.sat')}</div>
              </div>

              {/* Clear Visible Lines Separating Day Grids */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                  gridAutoRows: 'minmax(195px, auto)',
                  backgroundColor: isDark ? '#334155' : '#CBD5E1', // Visible grid lines separating every cell!
                  gap: '1px',
                  border: isDark ? '1px solid #334155' : '1px solid #CBD5E1',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  width: '100%',
                  boxSizing: 'border-box',
                }}
              >
                {calendarGrid.map((cell, idx) => {
                  const dayEvents = filteredEvents.filter((ev) => {
                    if (ev.dateStr) {
                      return ev.dateStr === cell.dateKey;
                    }
                    return cell.isCurrentMonth && ev.day === cell.day;
                  });
                  const isToday = isActualToday(cell.day, cell.isCurrentMonth);

                  return (
                    <div
                      key={`${cell.dateKey}-${idx}`}
                      onClick={() => {
                        if (cell.isCurrentMonth) {
                          setCurrentDate(new Date(year, month, cell.day));
                        }
                        if (dayEvents.length > 0) {
                          setSelectedEvent(dayEvents[0]);
                        }
                      }}
                      style={{
                        backgroundColor: isToday
                          ? isDark
                            ? '#1E293B'
                            : '#FFFFFF'
                          : cell.isCurrentMonth
                          ? isDark
                            ? '#1E293B'
                            : '#FFFFFF'
                          : isDark
                          ? '#0F172A'
                          : '#FFFFFF',
                        minHeight: '195px',
                        padding: '10px 10px 12px 10px',
                        display: 'flex',
                        flexDirection: 'column',
                        minWidth: 0,
                        width: '100%',
                        position: 'relative',
                        cursor: cell.isCurrentMonth ? 'pointer' : 'default',
                        transition: 'background-color 0.12s ease',
                        boxSizing: 'border-box',
                      }}
                    >
                      {/* Highlighted Today outline frame matching reference */}
                      {isToday && (
                        <div
                          style={{
                            position: 'absolute',
                            inset: '3px',
                            border: '1.5px solid #64748B',
                            borderRadius: '10px',
                            backgroundColor: isDark ? 'rgba(59, 130, 246, 0.12)' : '#F1F5F9',
                            pointerEvents: 'none',
                            zIndex: 0,
                          }}
                        />
                      )}

                      {/* Top Row: Date Number */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: '4px',
                          position: 'relative',
                          zIndex: 1,
                        }}
                      >
                        {isToday ? (
                          <div
                            style={{
                              width: '26px',
                              height: '26px',
                              borderRadius: '50%',
                              backgroundColor: '#1E293B',
                              color: '#FFFFFF',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.84rem',
                              fontWeight: 700,
                              fontFamily: "'Outfit', sans-serif",
                            }}
                          >
                            {cell.day}
                          </div>
                        ) : (
                          <span
                            style={{
                              fontSize: '0.88rem',
                              fontWeight: cell.isCurrentMonth ? 600 : 500,
                              color: cell.isCurrentMonth
                                ? isDark
                                  ? '#F8FAFC'
                                  : '#1E293B'
                                : isDark
                                ? '#64748B'
                                : '#94A3B8',
                              fontFamily: "'Outfit', sans-serif",
                              paddingLeft: '3px',
                            }}
                          >
                            {cell.isCurrentMonth && cell.day === 1
                              ? `${currentMonthShort} 1`
                              : cell.day}
                          </span>
                        )}
                      </div>

                      {/* Event Chips List inside cell */}
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                          flex: 1,
                          minWidth: 0,
                          width: '100%',
                          position: 'relative',
                          zIndex: 1,
                        }}
                      >
                        {dayEvents.map((ev) => {
                          const visuals = getEventVisuals(ev.category);
                          return (
                            <div
                              key={ev.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedEvent(ev);
                              }}
                              style={{
                                backgroundColor: visuals.chipBg,
                                color: visuals.chipText,
                                border: `1px solid ${visuals.chipBorder}`,
                                borderLeft: `3.5px solid ${visuals.accent}`,
                                borderRadius: '7px',
                                padding: '6px 9px',
                                fontSize: '0.82rem',
                                fontWeight: 600,
                                fontFamily: "'Outfit', sans-serif",
                                lineHeight: 1.3,
                                minWidth: 0,
                                width: '100%',
                                boxSizing: 'border-box',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                cursor: 'pointer',
                                boxShadow: isDark
                                  ? '0 1px 3px rgba(0, 0, 0, 0.25)'
                                  : '0 1px 2px rgba(15, 23, 42, 0.04)',
                                transition: 'all 0.12s ease',
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.filter = isDark ? 'brightness(1.15)' : 'brightness(0.96)';
                                e.currentTarget.style.transform = 'translateY(-1px)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.filter = 'none';
                                e.currentTarget.style.transform = 'none';
                              }}
                              title={`${ev.time} • ${ev.title}`}
                            >
                              {ev.title}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
              </div>
              </div>
            </div>
          ) : viewMode === 'week' ? (
            /* Week View: 7 columns for active week */
            <div
              style={{
                backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                borderRadius: '20px',
                border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
                padding: '24px',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                  {stepperLabel}
                </h3>
                <select
                  value={selectedCourse}
                  onChange={(e) => setSelectedCourse(e.target.value)}
                  style={{
                    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                    border: isDark ? '1px solid #334155' : '1px solid #CBD5E1',
                    borderRadius: '10px',
                    padding: '7px 14px',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    color: isDark ? '#F8FAFC' : '#334155',
                    cursor: 'pointer',
                    outline: 'none',
                  }}
                >
                  <option value="ALL">{isTutorRole ? t('studentPortal.calendar.allCohorts') : t('studentPortal.calendar.allCourses')}</option>
                  {availableCourses.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="canvas-calendar-month-wrap">
              <div
                className="canvas-calendar-month-inner"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                  gap: '1px',
                  backgroundColor: isDark ? '#334155' : '#CBD5E1',
                  border: isDark ? '1px solid #334155' : '1px solid #CBD5E1',
                  borderRadius: '12px',
                  overflow: 'hidden',
                }}
              >
                {activeWeekDates.map((wd) => {
                  const dayEvents = filteredEvents.filter((ev) => ev.dateStr === wd.dateKey);
                  const isTodayCell = wd.dateKey === toLocalDateKey(todayDate);
                  return (
                    <div
                      key={wd.dateKey}
                      style={{
                        backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                        minHeight: '220px',
                        padding: '12px 10px',
                        display: 'flex',
                        flexDirection: 'column',
                      }}
                    >
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: '0.84rem',
                          color: isTodayCell ? '#0055A5' : isDark ? '#E2E8F0' : '#0F172A',
                          marginBottom: '8px',
                          textAlign: 'center',
                        }}
                      >
                        {wd.label} {wd.dayNum}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {dayEvents.map((ev) => {
                          const visuals = getEventVisuals(ev.category);
                          return (
                            <div
                              key={ev.id}
                              onClick={() => setSelectedEvent(ev)}
                              style={{
                                backgroundColor: visuals.chipBg,
                                color: visuals.chipText,
                                border: `1px solid ${visuals.chipBorder}`,
                                borderLeft: `3px solid ${visuals.accent}`,
                                borderRadius: '6px',
                                padding: '4px 8px',
                                fontSize: '0.78rem',
                                fontWeight: 600,
                                fontFamily: "'Outfit', sans-serif",
                                cursor: 'pointer',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {ev.title}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
              </div>
            </div>
          ) : viewMode === 'day' ? (
            /* Day View: Exact date timeline */
            (() => {
              const activeDayKey = toLocalDateKey(currentDate);
              const dayEvents = filteredEvents.filter((ev) => ev.dateStr === activeDayKey);
              return (
                <div
                  style={{
                    backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                    borderRadius: '20px',
                    border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
                    padding: '24px',
                    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                      {stepperLabel}
                    </h3>
                    <select
                      value={selectedCourse}
                      onChange={(e) => setSelectedCourse(e.target.value)}
                      style={{
                        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                        border: isDark ? '1px solid #334155' : '1px solid #CBD5E1',
                        borderRadius: '10px',
                        padding: '7px 14px',
                        fontSize: '0.84rem',
                        fontWeight: 600,
                        color: isDark ? '#F8FAFC' : '#334155',
                        cursor: 'pointer',
                        outline: 'none',
                      }}
                    >
                      <option value="ALL">{isTutorRole ? t('studentPortal.calendar.allCohorts') : t('studentPortal.calendar.allCourses')}</option>
                      {availableCourses.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  {dayEvents.length === 0 ? (
                    <div style={{ padding: '28px', textAlign: 'center', color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.88rem' }}>
                      {t('studentPortal.calendar.noUpcoming')}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {dayEvents.map((ev) => {
                        const visuals = getEventVisuals(ev.category);
                        return (
                          <div
                            key={ev.id}
                            onClick={() => setSelectedEvent(ev)}
                            style={{
                              padding: '16px',
                              borderRadius: '12px',
                              border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
                              borderLeft: `4px solid ${visuals.accent}`,
                              backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              cursor: 'pointer',
                            }}
                          >
                            <div>
                              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748B' }}>{ev.time}</div>
                              <div style={{ fontSize: '1rem', fontWeight: 700, color: isDark ? '#F8FAFC' : '#0F172A', marginTop: '2px' }}>{ev.title}</div>
                            </div>
                            {ev.meetLink && (
                              <a
                                href={ev.meetLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                style={{
                                  border: '1.5px solid #2563EB',
                                  borderRadius: '9999px',
                                  color: '#2563EB',
                                  backgroundColor: '#FFFFFF',
                                  padding: '6px 18px',
                                  fontSize: '0.82rem',
                                  fontWeight: 700,
                                  textDecoration: 'none',
                                }}
                              >
                                {t('studentPortal.calendar.joinMeet')}
                              </a>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()
          ) : (
            /* Agenda View: Filtered to active month */
            (() => {
              const activeMonthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
              const monthAgenda = filteredEvents
                .filter((ev) => ev.dateStr && ev.dateStr.startsWith(activeMonthPrefix))
                .sort((a, b) => a.dateStr.localeCompare(b.dateStr));
              return (
                <div
                  style={{
                    backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                    borderRadius: '20px',
                    border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
                    padding: '24px',
                    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                      {currentMonthTitle}
                    </h3>
                    <select
                      value={selectedCourse}
                      onChange={(e) => setSelectedCourse(e.target.value)}
                      style={{
                        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                        border: isDark ? '1px solid #334155' : '1px solid #CBD5E1',
                        borderRadius: '10px',
                        padding: '7px 14px',
                        fontSize: '0.84rem',
                        fontWeight: 600,
                        color: isDark ? '#F8FAFC' : '#334155',
                        cursor: 'pointer',
                        outline: 'none',
                      }}
                    >
                      <option value="ALL">{isTutorRole ? t('studentPortal.calendar.allCohorts') : t('studentPortal.calendar.allCourses')}</option>
                      {availableCourses.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  {monthAgenda.length === 0 ? (
                    <div style={{ padding: '28px', textAlign: 'center', color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.88rem' }}>
                      {t('studentPortal.calendar.noUpcoming')}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {monthAgenda.map((ev) => {
                        const visuals = getEventVisuals(ev.category);
                        return (
                          <div
                            key={ev.id}
                            onClick={() => setSelectedEvent(ev)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '14px 18px',
                              borderRadius: '12px',
                              border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
                              borderLeft: `4px solid ${visuals.accent}`,
                              backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                              cursor: 'pointer',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                              <div
                                style={{
                                  width: '44px',
                                  height: '44px',
                                  borderRadius: '8px',
                                  backgroundColor: visuals.chipBg,
                                  color: visuals.chipText,
                                  border: `1px solid ${visuals.chipBorder}`,
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontWeight: 800,
                                  flexShrink: 0,
                                }}
                              >
                                <span style={{ fontSize: '0.62rem', textTransform: 'uppercase' }}>{currentMonthShort}</span>
                                <span style={{ fontSize: '1.08rem', lineHeight: 1 }}>{ev.day}</span>
                              </div>
                              <div>
                                <div style={{ fontSize: '0.94rem', fontWeight: 700, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                  {ev.title}
                                </div>
                                <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '2px' }}>
                                  <span>{ev.courseCode}</span> • <span>{ev.time}</span>
                                </div>
                              </div>
                            </div>

                            {ev.meetLink && (
                              <a
                                href={ev.meetLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                style={{
                                  border: '1.5px solid #2563EB',
                                  borderRadius: '9999px',
                                  color: '#2563EB',
                                  backgroundColor: '#FFFFFF',
                                  padding: '5px 16px',
                                  fontSize: '0.82rem',
                                  fontWeight: 700,
                                  textDecoration: 'none',
                                }}
                              >
                                {t('studentPortal.calendar.joinMeet')}
                              </a>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()
          )}
        </div>

        {/* ─── RIGHT: SIDEBAR (FILTERS & UPCOMING EVENTS) — Desktop inline, Mobile via Drawer ─── */}
        <div
          className="desktop-sidebar-panel"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '22px',
            position: 'sticky',
            top: '20px',
          }}
        >
          {/* 1. EVENT FILTERS CARD (ON TOP OF UPCOMING EVENTS) */}
          <div
            style={{
              backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
              borderRadius: '20px',
              border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
              padding: '22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              boxSizing: 'border-box',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: '12px',
                borderBottom: isDark ? '1px solid #334155' : '1px solid #F1F5F9',
              }}
            >
              <h3
                style={{
                  margin: 0,
                  fontSize: '1.05rem',
                  fontWeight: 700,
                  color: isDark ? '#F8FAFC' : '#0F172A',
                  fontFamily: "'Outfit', sans-serif",
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <Filter size={17} color="#2563EB" />
                <span>{t('studentPortal.calendar.eventFilters')}</span>
              </h3>

              <button
                type="button"
                onClick={() => {
                  const allOn = showLiveClasses && showQuizzes && showActivities && showExams;
                  setShowLiveClasses(!allOn);
                  setShowQuizzes(!allOn);
                  setShowActivities(!allOn);
                  setShowExams(!allOn);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: '#2563EB',
                  cursor: 'pointer',
                  padding: 0,
                  fontFamily: "'Outfit', sans-serif",
                }}
              >
                {showLiveClasses && showQuizzes && showActivities && showExams
                  ? t('studentPortal.calendar.deselectAll')
                  : t('studentPortal.calendar.selectAll')}
              </button>
            </div>

            {/* Filter Toggle List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {/* 1. Classes */}
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  backgroundColor: showLiveClasses
                    ? (isDark ? 'rgba(67, 56, 202, 0.15)' : '#EEF2FF')
                    : (isDark ? '#0F172A' : '#F8FAFC'),
                  border: `1px solid ${
                    showLiveClasses
                      ? (isDark ? 'rgba(99, 102, 241, 0.4)' : '#C7D2FE')
                      : (isDark ? '#334155' : '#E2E8F0')
                  }`,
                  cursor: 'pointer',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  color: isDark ? '#F8FAFC' : '#1E293B',
                  fontFamily: "'Outfit', sans-serif",
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input
                    type="checkbox"
                    checked={showLiveClasses}
                    onChange={(e) => setShowLiveClasses(e.target.checked)}
                    style={{ accentColor: '#4338CA', width: '15px', height: '15px', cursor: 'pointer' }}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: '#4338CA' }} />
                    <span>{t('studentPortal.calendar.classes')}</span>
                  </div>
                </div>
              </label>

              {/* 2. Quizzes */}
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  backgroundColor: showQuizzes
                    ? (isDark ? 'rgba(239, 68, 68, 0.15)' : '#FEF2F2')
                    : (isDark ? '#0F172A' : '#F8FAFC'),
                  border: `1px solid ${
                    showQuizzes
                      ? (isDark ? 'rgba(239, 68, 68, 0.4)' : '#FECACA')
                      : (isDark ? '#334155' : '#E2E8F0')
                  }`,
                  cursor: 'pointer',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  color: isDark ? '#F8FAFC' : '#1E293B',
                  fontFamily: "'Outfit', sans-serif",
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input
                    type="checkbox"
                    checked={showQuizzes}
                    onChange={(e) => setShowQuizzes(e.target.checked)}
                    style={{ accentColor: '#EF4444', width: '15px', height: '15px', cursor: 'pointer' }}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: '#EF4444' }} />
                    <span>{t('studentPortal.calendar.quizzes')}</span>
                  </div>
                </div>
              </label>

              {/* 3. Activities */}
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  backgroundColor: showActivities
                    ? (isDark ? 'rgba(16, 185, 129, 0.15)' : '#ECFDF5')
                    : (isDark ? '#0F172A' : '#F8FAFC'),
                  border: `1px solid ${
                    showActivities
                      ? (isDark ? 'rgba(16, 185, 129, 0.4)' : '#A7F3D0')
                      : (isDark ? '#334155' : '#E2E8F0')
                  }`,
                  cursor: 'pointer',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  color: isDark ? '#F8FAFC' : '#1E293B',
                  fontFamily: "'Outfit', sans-serif",
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input
                    type="checkbox"
                    checked={showActivities}
                    onChange={(e) => setShowActivities(e.target.checked)}
                    style={{ accentColor: '#10B981', width: '15px', height: '15px', cursor: 'pointer' }}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: '#10B981' }} />
                    <span>{t('studentPortal.calendar.activities')}</span>
                  </div>
                </div>
              </label>

              {/* 4. Virtual Office Hours */}
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  backgroundColor: showExams
                    ? (isDark ? 'rgba(245, 158, 11, 0.15)' : '#FFFBEB')
                    : (isDark ? '#0F172A' : '#F8FAFC'),
                  border: `1px solid ${
                    showExams
                      ? (isDark ? 'rgba(245, 158, 11, 0.4)' : '#FDE68A')
                      : (isDark ? '#334155' : '#E2E8F0')
                  }`,
                  cursor: 'pointer',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  color: isDark ? '#F8FAFC' : '#1E293B',
                  fontFamily: "'Outfit', sans-serif",
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input
                    type="checkbox"
                    checked={showExams}
                    onChange={(e) => setShowExams(e.target.checked)}
                    style={{ accentColor: '#F59E0B', width: '15px', height: '15px', cursor: 'pointer' }}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: '#F59E0B' }} />
                    <span>{t('studentPortal.calendar.exams')}</span>
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* 2. "UPCOMING EVENTS" CARD */}
          <div
            style={{
              backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
              borderRadius: '20px',
              border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
              boxSizing: 'border-box',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3
                style={{
                  margin: 0,
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  color: isDark ? '#F8FAFC' : '#0F172A',
                  fontFamily: "'Outfit', sans-serif",
                }}
              >
                {t('studentPortal.calendar.upcomingEvents')}
              </h3>
              <span
                style={{
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  color: isDark ? '#94A3B8' : '#64748B',
                  backgroundColor: isDark ? '#0F172A' : '#F1F5F9',
                  padding: '3px 10px',
                  borderRadius: '9999px',
                }}
              >
                {t('studentPortal.calendar.upcomingCount', { count: upcomingEvents.length })}
              </span>
            </div>

            {upcomingEvents.length === 0 ? (
              <div
                style={{
                  padding: '16px 14px',
                  borderRadius: '12px',
                  backgroundColor: isDark ? '#0F172A' : '#F8FAFC',
                  border: isDark ? '1px dashed #334155' : '1px dashed #CBD5E1',
                  fontSize: '0.84rem',
                  color: isDark ? '#94A3B8' : '#64748B',
                  textAlign: 'center',
                }}
              >
                {t('studentPortal.calendar.noUpcoming')}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {upcomingEvents.map((ev) => {
                  const visuals = getEventVisuals(ev.category);
                  const linkUrl = ev.meetLink || (ev.category === 'LIVE_CLASS' ? 'https://meet.google.com/new' : undefined);

                  return linkUrl ? (
                    <a
                      key={ev.id}
                      href={linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Open link for ${ev.title}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        padding: '12px 14px',
                        borderRadius: '12px',
                        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                        border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
                        borderLeft: `4px solid ${visuals.chipBg}`,
                        textDecoration: 'none',
                        color: isDark ? '#F8FAFC' : '#0F172A',
                        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.03)',
                        transition: 'all 0.15s ease',
                        cursor: 'pointer',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = isDark ? '#1E293B' : '#F8FAFC';
                        e.currentTarget.style.borderColor = visuals.chipBg;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = isDark ? '#0F172A' : '#FFFFFF';
                        e.currentTarget.style.borderColor = isDark ? '#334155' : '#E2E8F0';
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                        <span
                          style={{
                            fontSize: '0.92rem',
                            fontWeight: 600,
                            fontFamily: "'Outfit', sans-serif",
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {ev.title}
                        </span>
                      </div>
                      <ExternalLink size={15} color={visuals.accent} style={{ flexShrink: 0 }} />
                    </a>
                  ) : (
                    <div
                      key={ev.id}
                      onClick={() => setSelectedEvent(ev)}
                      title={`View ${ev.title}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        padding: '12px 14px',
                        borderRadius: '12px',
                        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                        border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
                        borderLeft: `4px solid ${visuals.chipBg}`,
                        color: isDark ? '#F8FAFC' : '#0F172A',
                        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.03)',
                        transition: 'all 0.15s ease',
                        cursor: 'pointer',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = isDark ? '#1E293B' : '#F8FAFC';
                        e.currentTarget.style.borderColor = visuals.chipBg;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = isDark ? '#0F172A' : '#FFFFFF';
                        e.currentTarget.style.borderColor = isDark ? '#334155' : '#E2E8F0';
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                        <span
                          style={{
                            fontSize: '0.92rem',
                            fontWeight: 600,
                            fontFamily: "'Outfit', sans-serif",
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {ev.title}
                        </span>
                      </div>
                      <Calendar size={15} color={visuals.accent} style={{ flexShrink: 0 }} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Slide-Over Drawer for Event Filters & Upcoming Events */}
      <MobileSideDrawer
        isOpen={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        title={t('studentPortal.calendar.eventFilters')}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              {t('studentPortal.calendar.eventFilters')}
            </span>
            <button
              type="button"
              onClick={() => {
                const allActive = showLiveClasses && showQuizzes && showActivities && showExams;
                setShowLiveClasses(!allActive);
                setShowQuizzes(!allActive);
                setShowActivities(!allActive);
                setShowExams(!allActive);
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#0055A5',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {showLiveClasses && showQuizzes && showActivities && showExams
                ? t('studentPortal.calendar.deselectAll')
                : t('studentPortal.calendar.selectAll')}
            </button>
          </div>

          {[
            { checked: showLiveClasses, onChange: setShowLiveClasses, label: t('studentPortal.calendar.classes'), dot: '#4338CA' },
            { checked: showQuizzes, onChange: setShowQuizzes, label: t('studentPortal.calendar.quizzes'), dot: '#EF4444' },
            { checked: showActivities, onChange: setShowActivities, label: t('studentPortal.calendar.activities'), dot: '#10B981' },
            { checked: showExams, onChange: setShowExams, label: t('studentPortal.calendar.exams'), dot: '#F59E0B' },
          ].map((item) => (
            <label
              key={item.label}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-surface-elevated)',
                cursor: 'pointer',
                fontSize: '0.84rem',
                fontWeight: 600,
                color: 'var(--text-primary)',
              }}
            >
              <input
                type="checkbox"
                checked={item.checked}
                onChange={(e) => item.onChange(e.target.checked)}
                style={{ accentColor: item.dot, width: '15px', height: '15px' }}
              />
              <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: item.dot }} />
              <span>{item.label}</span>
            </label>
          ))}
        </div>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              {t('studentPortal.calendar.upcomingEvents')}
            </span>
            <span style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              {t('studentPortal.calendar.upcomingCount', { count: upcomingEvents.length })}
            </span>
          </div>
          {upcomingEvents.length === 0 ? (
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', padding: '12px 0' }}>
              {t('studentPortal.calendar.noUpcoming')}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {upcomingEvents.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    setSelectedEvent(ev);
                  }}
                  style={{
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface)',
                    cursor: 'pointer',
                    color: 'var(--text-primary)',
                  }}
                >
                  <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{ev.title}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {ev.dateStr} • {ev.time}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </MobileSideDrawer>

      {/* ─────────────────────────────────────────────────────────────
          3. EVENT INSPECTOR MODAL DIALOG
         ───────────────────────────────────────────────────────────── */}
      {selectedEvent && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
          onClick={() => setSelectedEvent(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
              borderRadius: '20px',
              border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.16)',
              padding: 'clamp(18px, 4vw, 28px)',
              maxWidth: '480px',
              width: '100%',
              maxHeight: '88vh',
              overflowY: 'auto',
              position: 'relative',
              animation: 'fadeIn 0.15s ease',
            }}
          >
            <button
              type="button"
              onClick={() => setSelectedEvent(null)}
              style={{
                position: 'absolute',
                top: '18px',
                right: '18px',
                background: 'none',
                border: 'none',
                color: '#94A3B8',
                cursor: 'pointer',
                padding: '4px',
              }}
            >
              <X size={20} />
            </button>

            {/* Category tag */}
            <div style={{ marginBottom: '12px' }}>
              <span
                style={{
                  backgroundColor: getEventVisuals(selectedEvent.category).tagBg,
                  color: '#FFFFFF',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  padding: '4px 12px',
                  borderRadius: '6px',
                  fontFamily: "'Outfit', sans-serif",
                }}
              >
                {selectedEvent.courseCode || getEventVisuals(selectedEvent.category).label}
              </span>
            </div>

            <h3
              style={{
                fontSize: '1.25rem',
                fontWeight: 700,
                color: isDark ? '#F8FAFC' : '#0F172A',
                margin: '0 0 10px 0',
                fontFamily: "'Outfit', sans-serif",
                lineHeight: 1.3,
              }}
            >
              {selectedEvent.title}
            </h3>

            {/* Time badge */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: isDark ? '#0F172A' : '#F8FAFC',
                border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
                borderRadius: '8px',
                padding: '8px 14px',
                fontSize: '0.84rem',
                fontWeight: 600,
                color: isDark ? '#CBD5E1' : '#334155',
                marginBottom: '16px',
              }}
            >
              <Clock size={15} color="#0055A5" />
              <span>
                Day {selectedEvent.day} • {selectedEvent.time}
              </span>
            </div>

            {/* Description */}
            {selectedEvent.description && (
              <p
                style={{
                  fontSize: '0.88rem',
                  color: isDark ? '#94A3B8' : '#475569',
                  lineHeight: 1.55,
                  margin: '0 0 24px 0',
                }}
              >
                {selectedEvent.description}
              </p>
            )}

            {/* Action buttons */}
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                style={{
                  padding: '9px 20px',
                  borderRadius: '9999px',
                  border: '1px solid #CBD5E1',
                  backgroundColor: '#FFFFFF',
                  color: '#475569',
                  fontSize: '0.86rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: "'Outfit', sans-serif",
                }}
              >
                Close
              </button>

              {selectedEvent.meetLink ? (
                <a
                  href={selectedEvent.meetLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '9px 22px',
                    borderRadius: '9999px',
                    backgroundColor: '#0055A5',
                    color: '#FFFFFF',
                    fontSize: '0.86rem',
                    fontWeight: 700,
                    textDecoration: 'none',
                    fontFamily: "'Outfit', sans-serif",
                    boxShadow: '0 2px 6px rgba(0, 85, 165, 0.25)',
                  }}
                >
                  <Video size={16} />
                  <span>Join Session</span>
                </a>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
