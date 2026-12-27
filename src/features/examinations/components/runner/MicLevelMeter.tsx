import React, { useEffect, useState } from 'react';

interface MicLevelMeterProps {
  analyserRef: React.MutableRefObject<AnalyserNode | null>;
  active: boolean;
}

/**
 * Isolated 150ms microphone level meter so audio sampling during preflight
 * never re-renders the entire CandidateExamRunner tree.
 */
export const MicLevelMeter: React.FC<MicLevelMeterProps> = React.memo(({ analyserRef, active }) => {
  const [level, setLevel] = useState(0);

  useEffect(() => {
    if (!active) {
      setLevel(0);
      return;
    }
    const id = window.setInterval(() => {
      const analyser = analyserRef.current;
      if (!analyser) return;
      const buf = new Uint8Array(analyser.fftSize);
      analyser.getByteTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) {
        const v = (buf[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / buf.length);
      setLevel(Math.min(100, Math.round(rms * 300)));
    }, 150);
    return () => window.clearInterval(id);
  }, [analyserRef, active]);

  return (
    <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.08)', borderRadius: '99px', overflow: 'hidden' }}>
      <div style={{ width: `${level}%`, height: '100%', background: '#10b981', transition: 'width 0.12s ease' }} />
    </div>
  );
});

MicLevelMeter.displayName = 'MicLevelMeter';
