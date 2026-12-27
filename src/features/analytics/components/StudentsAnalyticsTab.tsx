import React from 'react';
import type { AnalyticsStudents } from '../types';
import {
  SectionCard,
  StatCard,
  BarList,
  DonutChart,
  SEMANTIC_COLORS,
} from './AnalyticsPrimitives';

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
          accent={SEMANTIC_COLORS.blue}
        />
        <StatCard
          label="Exam Pass Rate"
          value={`${students.exams.pass_rate}%`}
          sub={`${students.exams.passed} passed / ${students.exams.submitted} submitted`}
          accent={SEMANTIC_COLORS.emerald}
        />
        <StatCard
          label="Avg Score"
          value={`${students.exams.avg_score}`}
          sub={`Integrity: ${students.exams.avg_integrity}% • ${students.exams.total_violations} violations`}
          accent={SEMANTIC_COLORS.violet}
        />
        <StatCard
          label="Attendance Rate"
          value={`${students.attendance.attendance_rate}%`}
          sub={`${students.attendance.present + students.attendance.late}/${students.attendance.total_records} attended`}
          accent={SEMANTIC_COLORS.teal}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        <SectionCard title="Exam Pass vs Fail" subtitle={`${students.exams.total_attempts} total attempts`}>
          <DonutChart
            centerLabel="Submitted"
            centerValue={formatNumber(students.exams.submitted)}
            segments={[
              { label: 'Passed', value: students.exams.passed, color: SEMANTIC_COLORS.emerald },
              { label: 'Failed', value: students.exams.failed, color: SEMANTIC_COLORS.rose },
            ]}
          />
        </SectionCard>

        <SectionCard title="Tuition Status">
          <DonutChart
            centerLabel="Total"
            centerValue={formatNumber(students.tuition.paid + students.tuition.conditional + students.tuition.unpaid)}
            segments={[
              { label: 'Paid', value: students.tuition.paid, color: SEMANTIC_COLORS.emerald },
              { label: 'Conditional', value: students.tuition.conditional, color: SEMANTIC_COLORS.amber },
              { label: 'Unpaid', value: students.tuition.unpaid, color: SEMANTIC_COLORS.rose },
            ]}
          />
        </SectionCard>

        <SectionCard title="Live Class Attendance">
          <DonutChart
            centerLabel="Records"
            centerValue={formatNumber(students.attendance.total_records)}
            segments={[
              { label: 'Present', value: students.attendance.present, color: SEMANTIC_COLORS.emerald },
              { label: 'Late', value: students.attendance.late, color: SEMANTIC_COLORS.amber },
              { label: 'Absent', value: students.attendance.absent, color: SEMANTIC_COLORS.rose },
            ]}
          />
        </SectionCard>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
        <SectionCard title="Exam Review Pipeline" subtitle={`${students.exams.certificates_issued} certificates issued`}>
          <BarList
            items={[
              { label: 'Stage 1: Board Review', value: students.exams.pipeline.board_review, color: SEMANTIC_COLORS.amber },
              { label: 'Stage 2: Training Audit', value: students.exams.pipeline.training_review, color: SEMANTIC_COLORS.blue },
              { label: 'Stage 3: System Approval', value: students.exams.pipeline.system_review, color: SEMANTIC_COLORS.violet },
              { label: 'Approved', value: students.exams.pipeline.approved, color: SEMANTIC_COLORS.teal },
              { label: 'Published', value: students.exams.pipeline.published, color: SEMANTIC_COLORS.emerald },
              { label: 'Rejected', value: students.exams.pipeline.rejected, color: SEMANTIC_COLORS.rose },
            ]}
          />
        </SectionCard>

        <SectionCard title="LMS Submissions">
          <BarList
            showShare={false}
            items={[
              { label: 'Submissions Total', value: students.lms.submissions_total, color: SEMANTIC_COLORS.blue },
              { label: 'Submissions Graded', value: students.lms.submissions_graded, meta: `Avg score ${students.lms.avg_submission_score}`, color: SEMANTIC_COLORS.emerald },
              { label: 'Avg Attendance Minutes', value: students.attendance.avg_minutes, displayValue: `${students.attendance.avg_minutes} min`, color: SEMANTIC_COLORS.teal },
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
                    <td style={{ padding: '10px 12px', color: c.is_active ? SEMANTIC_COLORS.emerald : 'var(--text-muted)', fontWeight: 600 }}>{c.status}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-primary)' }}>{c.exam_count}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: c.pass_rate >= 60 ? SEMANTIC_COLORS.emerald : SEMANTIC_COLORS.amber, fontWeight: 700 }}>{c.pass_rate}%</td>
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
