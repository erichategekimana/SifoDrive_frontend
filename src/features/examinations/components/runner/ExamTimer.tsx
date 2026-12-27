import React, { useEffect, useRef, useState } from 'react';
import { Clock } from 'lucide-react';

interface ExamTimerProps {
  initialSeconds: number;
  active: boolean;
  onExpire: () => void;
  /** Updated every tick without triggering parent re-renders. */
  timeRemainingRef: React.MutableRefObject<number>;
}

export function formatExamTime(secs: number): string {
  const m = Math.floor(Math.max(0, secs) / 60);
  const s = Math.max(0, secs) % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

/**
 * Isolated 1-second exam countdown timer so ticking never re-renders the
 * 20-question exam runner tree on low-end mobile devices.
 */
export const ExamTimer: React.FC<ExamTimerProps> = React.memo(
  ({ initialSeconds, active, onExpire, timeRemainingRef }) => {
    const [seconds, setSeconds] = useState<number>(initialSeconds);
    const onExpireRef = useRef(onExpire);
    onExpireRef.current = onExpire;

    useEffect(() => {
      setSeconds(initialSeconds);
      timeRemainingRef.current = initialSeconds;
    }, [initialSeconds, timeRemainingRef]);

    useEffect(() => {
      if (!active) return;

      const id = window.setInterval(() => {
        setSeconds((prev) => {
          const next = prev <= 1 ? 0 : prev - 1;
          timeRemainingRef.current = next;
          if (next === 0) {
            window.clearInterval(id);
            onExpireRef.current();
          }
          return next;
        });
      }, 1000);

      return () => window.clearInterval(id);
    }, [active, timeRemainingRef]);

    const isWarningTime = seconds <= 180;

    return (
      <div
        className="exam-runner-timer"
        style={{
          backgroundColor: isWarningTime ? '#fee2e2' : 'rgba(255, 255, 255, 0.2)',
          border: isWarningTime ? '1px solid #f87171' : '1px solid rgba(255, 255, 255, 0.3)',
          color: isWarningTime ? '#dc2626' : '#ffffff',
          animation: isWarningTime ? 'pulse 1.5s infinite' : 'none',
        }}
      >
        <Clock size={15} />
        <span style={{ fontSize: '0.95rem', fontVariantNumeric: 'tabular-nums' }}>
          {formatExamTime(seconds)}
        </span>
      </div>
    );
  }
);

ExamTimer.displayName = 'ExamTimer';
