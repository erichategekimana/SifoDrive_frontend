import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  User as UserIcon,
  LayoutDashboard,
  BookOpen,
  Users,
  Calendar,
  HelpCircle,
  Clock,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useTranslation } from '../../context/I18nContext';
import { CanvasChildSidebar, type ChildSidebarItem } from './CanvasChildSidebar';
import { CanvasHistoryDrawer } from './CanvasHistoryDrawer';
import { CanvasTopBar } from './CanvasTopBar';
import { ZigzagPatternOverlay } from '../layout/AuthStripeBackground';
import { ConsentModal } from '../legal/ConsentModal';

import { LmsService } from '../../core/services/LmsService';
import { CourseGroupService } from '../../core/services/CourseGroupService';
import { RecentHistoryService } from '../../core/services/RecentHistoryService';

export const CanvasLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme } = useTheme();
  const { t, language } = useTranslation();
  const isRw = language === 'rw';
  const navigate = useNavigate();
  const location = useLocation();

  const isDark = theme === 'dark';
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.profilePhoto]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Child-sidebar drawer state
  const [activeDrawer, setActiveDrawer] = useState<'courses' | 'groups' | 'history' | null>(null);

  const isGuest = user?.role === 'GUEST';
  const isPreActiveStudent =
    user?.role === 'STUDENT' &&
    (user.enrollmentStatus !== 'ENROLLED' || user.cohortPhase === 'UPCOMING');
  const isEndedCohort =
    user?.role === 'STUDENT' &&
    user.enrollmentStatus === 'ENROLLED' &&
    user.cohortPhase === 'ENDED';

  // Real published course items loaded dynamically from database
  const [coursesList, setCoursesList] = useState<ChildSidebarItem[]>([]);
  // Real study groups across courses loaded dynamically
  const [groupsList, setGroupsList] = useState<ChildSidebarItem[]>([]);

  useEffect(() => {
    if (isPreActiveStudent) {
      setCoursesList([]);
      setGroupsList([]);
      return;
    }
    let isMounted = true;
    const fetchDrawerData = async () => {
      try {
        const [courses, groups] = await Promise.all([
          LmsService.getInstance().getCourses().catch(() => []),
          CourseGroupService.getInstance().getAllGroups().catch(() => []),
        ]);
        if (!isMounted) return;

        setCoursesList(
          courses.map((c) => ({
            id: c.id,
            code: c.code || 'THEORY',
            title: c.title,
            subtitle: c.description || '',
            progress: c.progressPercentage || 0,
            badge: c.modulesCount > 0 ? `${c.modulesCount} Modules` : undefined,
            path: `/courses/${c.id}`,
          }))
        );

        setGroupsList(
          groups.map((g) => ({
            id: g.id,
            code: g.category?.slice(0, 5).toUpperCase() || 'GRP',
            title: g.name,
            subtitle: g.course_title ? `${g.course_title} • ${g.creator_name}` : g.description || 'Study Group',
            badge: `${g.members_count || 1} Members`,
            path: `/groups/${g.id}`,
          }))
        );
      } catch (err) {
        console.error('Failed to load drawer data from DB:', err);
      }
    };
    fetchDrawerData();
    return () => {
      isMounted = false;
    };
  }, [isPreActiveStudent]);

  // Automatically log meaningful student/tutor visits into Recent History
  useEffect(() => {
    if (!user?.id || isGuest) return;
    const path = location.pathname;
    const history = RecentHistoryService.getInstance();

    if (path.startsWith('/courses/') && path !== '/courses') {
      const rest = path.slice('/courses/'.length).split('/');
      const courseId = rest[0];
      const matchedCourse = coursesList.find((c) => c.id === courseId);
      const courseName = matchedCourse?.title || (isRw ? 'Isomo' : 'Course');

      if (rest[1] === 'lessons' && rest[2]) {
        history.record(user.id, {
          path,
          title: isRw ? 'Isomo ry\'Umunsi' : 'Lesson Material',
          subtitle: courseName,
          kind: 'lesson',
        });
      } else if (rest[1] === 'quiz' && rest[3] === 'review') {
        history.record(user.id, {
          path,
          title: isRw ? 'Isuzuma ry\'Ikizamini' : 'Quiz Review',
          subtitle: courseName,
          kind: 'quiz',
        });
      } else if (rest[1] === 'activity' && rest[3] === 'review') {
        history.record(user.id, {
          path,
          title: isRw ? 'Isuzuma ry\'Umwitozo' : 'Activity Review',
          subtitle: courseName,
          kind: 'activity',
        });
      } else if (rest.length === 1 && matchedCourse) {
        history.record(user.id, {
          path,
          title: matchedCourse.title,
          subtitle: matchedCourse.code || (isRw ? 'Isomo' : 'Course'),
          kind: 'course',
        });
      }
      return;
    }

    if (path.startsWith('/lesson/')) {
      history.record(user.id, {
        path,
        title: isRw ? 'Isomo ry\'Umunsi' : 'Lesson Material',
        subtitle: isRw ? 'Amasomo' : 'Courses',
        kind: 'lesson',
      });
    } else if (path.startsWith('/quiz/') && path.endsWith('/review')) {
      history.record(user.id, {
        path,
        title: isRw ? 'Isuzuma ry\'Ikizamini' : 'Quiz Review',
        subtitle: isRw ? 'Ibizamini' : 'Assessments',
        kind: 'quiz',
      });
    } else if (path.startsWith('/activity/') && path.endsWith('/review')) {
      history.record(user.id, {
        path,
        title: isRw ? 'Isuzuma ry\'Umwitozo' : 'Activity Review',
        subtitle: isRw ? 'Imyitozo' : 'Activities',
        kind: 'activity',
      });
    } else if (path.startsWith('/groups/') && path !== '/groups') {
      const groupId = path.slice('/groups/'.length).split('/')[0];
      const matchedGroup = groupsList.find((g) => g.id === groupId);
      history.record(user.id, {
        path,
        title: matchedGroup?.title || (isRw ? 'Itsinda ryo Kwiga' : 'Study Group'),
        subtitle: isRw ? 'Amatsinda' : 'Groups',
        kind: 'group',
      });
    } else if (path === '/calendar') {
      history.record(user.id, {
        path,
        title: isRw ? 'Kalendari y\'Amasomo' : 'Class Calendar',
        subtitle: isRw ? 'Gahunda' : 'Schedule',
        kind: 'calendar',
      });
    }
  }, [location.pathname, user?.id, isGuest, coursesList, groupsList, isRw]);

  // Base 3 tabs for Guest; Full 6 tabs for Student & Tutor
  const tabs = [
    {
      id: 'account',
      label: t('canvas.account'),
      icon: <UserIcon size={26} className="rail-icon" />,
      path: '/account',
      hasDrawer: false,
    },
    {
      id: 'dashboard',
      label: t('canvas.dashboard'),
      icon: <LayoutDashboard size={26} className="rail-icon" />,
      path: '/dashboard',
      hasDrawer: false,
    },
    ...(!isPreActiveStudent
      ? [
          {
            id: 'courses',
            label: t('canvas.courses'),
            icon: <BookOpen size={26} className="rail-icon" />,
            path: '/courses',
            hasDrawer: true,
            drawerType: 'courses' as const,
          },
        ]
      : []),
    // Groups, Calendar & History are hidden for Guests and for Unpaid/Upcoming students
    ...(!isGuest && !isPreActiveStudent
      ? [
          {
            id: 'groups',
            label: t('canvas.groups'),
            icon: <Users size={26} className="rail-icon" />,
            path: '/groups',
            hasDrawer: true,
            drawerType: 'groups' as const,
          },
          {
            id: 'calendar',
            label: t('canvas.calendar'),
            icon: <Calendar size={26} className="rail-icon" />,
            path: '/calendar',
            hasDrawer: false,
          },
        ]
      : []),
    ...(!isGuest
      ? [
          {
            id: 'help',
            label: t('canvas.help'),
            icon: (
              <div style={{ position: 'relative', display: 'inline-flex' }}>
                <HelpCircle size={26} className="rail-icon" />
                <span
                  style={{
                    position: 'absolute',
                    top: '-4px',
                    right: '-8px',
                    fontSize: '10px',
                    fontWeight: 800,
                    backgroundColor: '#FFFFFF',
                    color: '#0055A5',
                    borderRadius: '50%',
                    width: '16px',
                    height: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    lineHeight: 1,
                  }}
                >
                  1
                </span>
              </div>
            ),
            path: '/help',
            hasDrawer: false,
          },
          ...(!isPreActiveStudent
            ? [
                {
                  id: 'history',
                  label: isRw ? 'Amateka' : 'History',
                  icon: <Clock size={26} className="rail-icon" />,
                  path: '#history',
                  hasDrawer: true,
                  drawerType: 'history' as const,
                },
              ]
            : []),
        ]
      : []),
  ];

  const handleTabClick = (tab: typeof tabs[0]) => {
    if (tab.hasDrawer && tab.drawerType) {
      if (activeDrawer === tab.drawerType) {
        setActiveDrawer(null);
      } else {
        setActiveDrawer(tab.drawerType);
      }
    } else {
      setActiveDrawer(null);
      navigate(tab.path);
    }
  };

  const getBreadcrumbs = () => {
    const path = location.pathname;
    if (path.startsWith('/account')) {
      return [{ label: t('canvas.account'), href: '/account' }];
    }
    if (path.startsWith('/courses')) {
      const courseId = path.split('/courses/')[1]?.split('/')[0];
      const matchedCourse = coursesList.find((c) => c.id === courseId);
      return [
        { label: t('canvas.courses'), href: '/courses' },
        ...(matchedCourse ? [{ label: matchedCourse.title, href: `/courses/${matchedCourse.id}` }] : []),
      ];
    }
    if (path.startsWith('/lesson')) {
      return [
        { label: t('canvas.courses'), href: '/courses' },
        { label: isRw ? 'Isomo' : 'Lesson' },
      ];
    }
    if (path.startsWith('/groups')) {
      return [
        { label: t('canvas.groups'), href: '/groups' },
        ...(path !== '/groups' ? [{ label: 'Kigali Cohort Alpha' }] : []),
      ];
    }
    if (path.startsWith('/calendar')) {
      return [{ label: t('canvas.calendar'), href: '/calendar' }];
    }
    if (path.startsWith('/help')) {
      return [{ label: t('canvas.help'), href: '/help' }];
    }
    return [{ label: t('canvas.dashboard'), href: '/dashboard' }];
  };

  return (
    <div className="canvas-root" style={{ display: 'flex', minHeight: '100vh', overflow: 'hidden' }}>
      <ConsentModal />

      {/* 1. Leftmost Canvas Blue Rail (86px) */}
      <nav
        className="canvas-primary-rail"
        aria-label="Main Navigation"
        style={{ position: 'relative', overflow: 'hidden' }}
      >
        <ZigzagPatternOverlay id="canvas-rail-zigzag" opacity={0.11} />
        {/* Sifo Group Brand Logo */}
        <div
          className="canvas-rail-brand"
          onClick={() => navigate('/dashboard')}
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            padding: '10px 6px 12px 6px',
            width: '100%',
            borderBottom: '1px solid rgba(255,255,255,0.18)',
            marginBottom: '6px',
          }}
          title="Sifo Drive - Sifo Group Ltd"
        >
          <div
            style={{
              width: '72px',
              height: '38px',
              backgroundColor: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '6px',
              boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
              padding: '2px 4px',
            }}
          >
            <img
              src="/sifo-group-logo.png"
              alt="Sifo Group Ltd"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                display: 'block',
              }}
            />
          </div>
        </div>

        {/* Tab Icons with labels directly beneath icons */}
        <div className="canvas-rail-tabs" style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', width: '100%', gap: '2px' }}>
          {tabs.map((tab) => {
            const isTabActive =
              activeDrawer === tab.id ||
              (!activeDrawer && (
                location.pathname.startsWith(tab.path) ||
                (tab.id === 'courses' && location.pathname.startsWith('/lesson'))
              ));

            return (
              <button
                key={tab.id}
                onClick={() => handleTabClick(tab)}
                className={`canvas-rail-tab ${isTabActive ? 'active' : ''}`}
                title={tab.label}
              >
                {tab.id === 'account' ? (
                  <div
                    style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '50%',
                      border: isTabActive ? (isDark ? '2px solid #38BDF8' : '2px solid #0055A5') : '2px solid #FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isTabActive ? (isDark ? '#1E293B' : '#FFFFFF') : 'rgba(255,255,255,0.12)',
                      color: isTabActive ? (isDark ? '#38BDF8' : '#0055A5') : '#FFFFFF',
                      fontSize: '14px',
                      fontWeight: 700,
                      marginBottom: '5px',
                      overflow: 'hidden',
                      flexShrink: 0,
                    }}
                  >
                    {user?.profilePhoto && !avatarError ? (
                      <img
                        src={user.profilePhoto}
                        alt={user.fullName || 'Account'}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                        }}
                        onError={() => setAvatarError(true)}
                      />
                    ) : user?.fullName ? (
                      user.fullName.charAt(0).toUpperCase()
                    ) : (
                      <UserIcon size={19} />
                    )}
                  </div>
                ) : (
                  tab.icon
                )}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Bottom indicator for Guest / Student status & Logout Button */}
        <div
          className="canvas-rail-footer"
          style={{
            position: 'relative',
            zIndex: 1,
            marginTop: 'auto',
            textAlign: 'center',
            padding: '12px 4px 14px 4px',
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            borderTop: '1px solid rgba(255, 255, 255, 0.15)',
          }}
        >
          {/* Compact Role Tag — fits comfortably within 86px sidebar across EN & RW */}
          <div
            style={{
              width: '100%',
              maxWidth: '74px',
              padding: '2px 4px',
              borderRadius: '2px',
              backgroundColor: isGuest ? 'rgba(252, 211, 77, 0.22)' : 'rgba(191, 219, 254, 0.22)',
              border: isGuest ? '1px solid rgba(252, 211, 77, 0.45)' : '1px solid rgba(191, 219, 254, 0.45)',
              marginBottom: '6px',
              textAlign: 'center',
              boxSizing: 'border-box',
            }}
          >
            <span
              style={{
                fontSize: '0.62rem',
                fontWeight: 700,
                color: isGuest ? '#FDE68A' : '#DBEAFE',
                textTransform: 'uppercase',
                letterSpacing: '0.03em',
                display: 'block',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                lineHeight: 1.25,
              }}
              title={isGuest ? t('canvas.guestRole') : user?.isTutor() ? t('canvas.tutorRole') : t('canvas.studentRole')}
            >
              {isGuest ? t('canvas.guestRole') : user?.isTutor() ? t('canvas.tutorRole') : t('canvas.studentRole')}
            </span>
          </div>

          {/* Working Canvas Logout Button */}
          <button
            onClick={handleLogout}
            className="canvas-rail-tab"
            style={{
              padding: '6px 4px 8px 4px',
              width: '100%',
              borderRadius: '0px',
            }}
            title={t('canvas.logout')}
            aria-label={t('canvas.logout')}
          >
            <LogOut size={22} className="rail-icon" style={{ marginBottom: '3px' }} />
            <span style={{ fontSize: '11px', fontWeight: 600 }}>{t('canvas.logout')}</span>
          </button>
        </div>
      </nav>

      {/* 2. Slide-out Child-Sidebar (Drawer) for Courses, Groups, or History */}
      {activeDrawer === 'courses' && (
        <CanvasChildSidebar
          type="courses"
          onClose={() => setActiveDrawer(null)}
          items={isEndedCohort ? [] : coursesList}
        />
      )}

      {activeDrawer === 'groups' && !isGuest && (
        <CanvasChildSidebar
          type="groups"
          onClose={() => setActiveDrawer(null)}
          items={groupsList}
        />
      )}

      {activeDrawer === 'history' && !isGuest && (
        <CanvasHistoryDrawer
          userId={user?.id || ''}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {/* 3. Main Canvas Content Workspace */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, height: '100vh', overflow: 'hidden' }}>
        {/* Always render top blue stripe just as in all other tabs */}
        <CanvasTopBar breadcrumbs={getBreadcrumbs()} />
        <main
          className="canvas-main-content"
          style={{
            flex: 1,
            overflowY: 'auto',
            backgroundColor:
              ((location.pathname.startsWith('/courses/') && location.pathname !== '/courses') ||
               location.pathname.startsWith('/lesson'))
                ? '#FFFFFF'
                : 'var(--canvas-bg-root)',
            padding:
              ((location.pathname.startsWith('/courses/') && location.pathname !== '/courses') ||
               location.pathname.startsWith('/lesson') ||
               location.pathname.startsWith('/account'))
                ? 0
                : '28px 36px',
          }}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
};
