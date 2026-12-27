import React from 'react';
import type { AnalyticsLms } from '../types';
import {
  SectionCard,
  StatCard,
  BarList,
  DonutChart,
  SEMANTIC_COLORS,
} from './AnalyticsPrimitives';

interface LmsAnalyticsTabProps {
  lms?: AnalyticsLms | null;
  formatNumber: (val: number) => string;
}

export const LmsAnalyticsTab: React.FC<LmsAnalyticsTabProps> = ({
  lms,
  formatNumber,
}) => {
  if (!lms) {
    return (
      <SectionCard title="LMS & Studies">
        <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>No LMS analytics data available.</div>
      </SectionCard>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Clean uncolored summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px' }}>
        <StatCard
          label="Courses"
          value={formatNumber(lms.summary.courses_total)}
          sub={`${lms.summary.modules_total} modules • ${lms.summary.lessons_total} lessons`}
        />
        <StatCard
          label="Cohorts"
          value={`${lms.summary.cohorts_active}/${lms.summary.cohorts_total}`}
          sub="active cohorts"
        />
        <StatCard
          label="Exam Pass Rate"
          value={`${lms.exams.pass_rate}%`}
          sub={`${lms.exams.passed}/${lms.exams.submitted} passed`}
        />
        <StatCard
          label="Certificates"
          value={formatNumber(lms.exams.certificates_issued)}
          sub="issued in period"
        />
        <StatCard
          label="Submissions"
          value={formatNumber(lms.submissions.total)}
          sub={`${lms.submissions.graded} graded • avg ${lms.submissions.avg_score}`}
        />
        <StatCard
          label="Attendance"
          value={`${lms.attendance.attendance_rate}%`}
          sub={`avg ${lms.attendance.avg_minutes} min`}
        />
      </div>

      {/* Colored Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        <SectionCard title="Exam Pass vs Fail" subtitle={`${lms.exams.total_attempts} student attempts`}>
          <DonutChart
            centerLabel="Submitted"
            centerValue={formatNumber(lms.exams.submitted)}
            segments={[
              { label: 'Passed', value: lms.exams.passed, color: SEMANTIC_COLORS.emerald },
              { label: 'Failed', value: lms.exams.failed, color: SEMANTIC_COLORS.rose },
            ]}
          />
        </SectionCard>

        <SectionCard title="Live Classes by Status">
          <DonutChart
            centerLabel="Classes"
            centerValue={formatNumber(lms.live_classes.total)}
            segments={[
              { label: 'Scheduled', value: lms.live_classes.scheduled, color: SEMANTIC_COLORS.blue },
              { label: 'Live Now', value: lms.live_classes.live, color: SEMANTIC_COLORS.amber },
              { label: 'Completed', value: lms.live_classes.completed, color: SEMANTIC_COLORS.emerald },
              { label: 'Cancelled', value: lms.live_classes.cancelled, color: SEMANTIC_COLORS.rose },
            ]}
          />
        </SectionCard>

        <SectionCard title="Activity Submissions">
          <DonutChart
            centerLabel="Submissions"
            centerValue={formatNumber(lms.submissions.total)}
            segments={[
              { label: 'Graded', value: lms.submissions.graded, color: SEMANTIC_COLORS.emerald },
              { label: 'Pending Review', value: lms.submissions.pending, color: SEMANTIC_COLORS.amber },
            ]}
          />
        </SectionCard>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
        <SectionCard title="Exam Review Pipeline">
          <BarList
            items={[
              { label: 'Stage 1: Board Review', value: lms.exams.pipeline.board_review, color: SEMANTIC_COLORS.amber },
              { label: 'Stage 2: Training Audit', value: lms.exams.pipeline.training_review, color: SEMANTIC_COLORS.blue },
              { label: 'Stage 3: System Approval', value: lms.exams.pipeline.system_review, color: SEMANTIC_COLORS.violet },
              { label: 'Approved', value: lms.exams.pipeline.approved, color: SEMANTIC_COLORS.teal },
              { label: 'Published', value: lms.exams.pipeline.published, color: SEMANTIC_COLORS.emerald },
              { label: 'Rejected', value: lms.exams.pipeline.rejected, color: SEMANTIC_COLORS.rose },
            ]}
          />
        </SectionCard>

        <SectionCard title="LMS Content & Engagement">
          <BarList
            showShare={false}
            items={[
              { label: 'Courses', value: lms.summary.courses_total, color: SEMANTIC_COLORS.blue },
              { label: 'Modules', value: lms.summary.modules_total, color: SEMANTIC_COLORS.violet },
              { label: 'Lessons', value: lms.summary.lessons_total, color: SEMANTIC_COLORS.teal },
              { label: 'Activities', value: lms.summary.activities_total, color: SEMANTIC_COLORS.amber },
              { label: 'Study Groups', value: lms.summary.groups_total, color: SEMANTIC_COLORS.emerald },
              { label: 'Announcements', value: lms.summary.announcements_count, color: SEMANTIC_COLORS.blue },
              { label: 'Discussion Topics', value: lms.summary.discussions_count, color: SEMANTIC_COLORS.violet },
              { label: 'Discussion Replies', value: lms.summary.replies_count, color: SEMANTIC_COLORS.rose },
            ]}
          />
        </SectionCard>
      </div>

      {/* Cohorts Analytics Table */}
      <SectionCard title="Cohorts Analytics">
        {lms.cohorts.length === 0 ? (
          <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>No cohorts found.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.74rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 12px' }}>Cohort</th>
                  <th style={{ padding: '10px 12px' }}>Code</th>
                  <th style={{ padding: '10px 12px' }}>Status</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Live Classes</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Activities</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Exams</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Passed</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Pass Rate</th>
                </tr>
              </thead>
              <tbody>
                {lms.cohorts.map((c) => (
                  <tr key={c.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-primary)' }}>{c.name}</td>
                    <td style={{ padding: '10px 12px', color: 'var(--text-secondary)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontSize: '0.78rem' }}>{c.code}</td>
                    <td style={{ padding: '10px 12px', color: c.is_active ? SEMANTIC_COLORS.emerald : 'var(--text-muted)', fontWeight: 600 }}>{c.status}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-primary)' }}>{c.live_class_count}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-primary)' }}>{c.activity_count}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-primary)' }}>{c.exam_count}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-primary)' }}>{c.passed_count}/{c.submitted_count}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 700, color: c.pass_rate >= 60 ? SEMANTIC_COLORS.emerald : SEMANTIC_COLORS.amber }}>{c.pass_rate}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {/* Courses Breakdown Table */}
      <SectionCard title="Courses Breakdown">
        {lms.courses.length === 0 ? (
          <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>No courses found.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.74rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 12px' }}>Course</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Modules</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Lessons</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Quizzes</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Activities</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Announcements</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Discussions</th>
                </tr>
              </thead>
              <tbody>
                {lms.courses.map((c) => (
                  <tr key={c.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-primary)' }}>{c.title}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-primary)' }}>{c.modules}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-primary)' }}>{c.lessons}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-primary)' }}>{c.quizzes}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-primary)' }}>{c.activities}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-primary)' }}>{c.announcements}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-primary)' }}>{c.discussions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
};
