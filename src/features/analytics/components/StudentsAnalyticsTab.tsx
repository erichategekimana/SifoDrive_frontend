import React from 'react';
import type { AnalyticsStudents } from '../types';
import { SectionCard, StatCard, BarList } from './AnalyticsPrimitives';

interface StudentsAnalyticsTabProps {
  students?: AnalyticsStudents | null;
  formatNumber: (val: number) => string;
}

export const StudentsAnalyticsTab: React.FC<StudentsAnalyticsTabProps> = ({
  students,
  formatNumber,
}) => {
  if (!students) {
    return (
      <SectionCard title="Students">
        <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>No student data available.</div>
      </SectionCard>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
        <StatCard
          label="Students"
          value={formatNumber(students.total_students)}
          sub={`${formatNumber(students.new_students)} new in period`}
        />
        <StatCard
          label="Exam Pass Rate"
          value={`${students.exams.pass_rate}%`}
          sub={`${students.exams.passed}/${students.exams.submitted} passed`}
        />
        <StatCard
          label="Avg Score"
          value={`${students.exams.avg_score}`}
          sub={`Integrity: ${students.exams.avg_integrity}%`}
        />
        <StatCard
          label="Attendance Rate"
          value={`${students.attendance.attendance_rate}%`}
          sub={`Avg ${students.attendance.avg_minutes} min`}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        <SectionCard title="Exam Review Pipeline" subtitle={`${students.exams.total_attempts} attempts • ${students.exams.total_violations} violations`}>
          <BarList
            items={[
              { label: 'Stage 1: Board Review', value: students.exams.pipeline.board_review },
              { label: 'Stage 2: Training Audit', value: students.exams.pipeline.training_review },
              { label: 'Stage 3: System Approval', value: students.exams.pipeline.system_review },
              { label: 'Approved', value: students.exams.pipeline.approved },
              { label: 'Published', value: students.exams.pipeline.published },
              { label: 'Rejected', value: students.exams.pipeline.rejected },
            ]}
          />
        </SectionCard>

        <SectionCard title="Tuition Status">
          <BarList
            items={[
              { label: 'Paid', value: students.tuition.paid },
              { label: 'Conditional', value: students.tuition.conditional },
              { label: 'Unpaid', value: students.tuition.unpaid },
              { label: 'Sponsored', value: students.tuition.sponsored },
            ]}
          />
        </SectionCard>

        <SectionCard title="LMS & Attendance">
          <BarList
            items={[
              { label: 'Submissions Total', value: students.lms.submissions_total },
              { label: 'Submissions Graded', value: students.lms.submissions_graded, meta: `Avg ${students.lms.avg_submission_score}` },
              { label: 'Present', value: students.attendance.present },
              { label: 'Late', value: students.attendance.late },
              { label: 'Absent', value: students.attendance.absent },
            ]}
          />
        </SectionCard>
      </div>

      <SectionCard title="Cohorts Performance">
        {students.cohorts.length === 0 ? (
          <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>No cohorts found.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.74rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 12px' }}>Cohort</th>
                  <th style={{ padding: '10px 12px' }}>Code</th>
                  <th style={{ padding: '10px 12px' }}>Status</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Exams</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Pass Rate</th>
                </tr>
              </thead>
              <tbody>
                {students.cohorts.map((c) => (
                  <tr key={c.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-primary)' }}>{c.name}</td>
                    <td style={{ padding: '10px 12px', color: 'var(--text-secondary)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontSize: '0.78rem' }}>{c.code}</td>
                    <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>{c.status}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-primary)' }}>{c.exam_count}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-primary)', fontWeight: 600 }}>{c.pass_rate}%</td>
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
