import React from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { CandidateExamRunner } from '../../features/examinations/components/runner/CandidateExamRunner';
import { type CandidateSessionItem } from '../../core/services/AdminService';

export const CandidateExamPage: React.FC = () => {
  const { examId, sessionId } = useParams<{ examId?: string; sessionId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const isStudent = user?.role === 'STUDENT' && (Boolean(examId) || !searchParams.get('phone'));

  const handleClose = (sessionItem?: CandidateSessionItem | null) => {
    if (isStudent) {
      navigate('/dashboard');
      return;
    }
    const candidatePhone =
      sessionItem?.candidate_phone ||
      searchParams.get('phone') ||
      localStorage.getItem('sifo_last_candidate_phone') ||
      user?.phoneNumber ||
      '';
    if (candidatePhone) {
      try {
        localStorage.setItem('sifo_last_candidate_phone', candidatePhone);
      } catch {}
    }
    const lang = searchParams.get('lang') || 'rw';
    const theme = searchParams.get('theme') || 'light';

    const params = new URLSearchParams();
    if (lang) params.set('lang', lang);
    if (theme) params.set('theme', theme);

    const queryString = params.toString();
    const readyRoomUrl = `/practice-exams${queryString ? `?${queryString}` : ''}`;

    // Check if the Ready Room tab is still open before closing this tab; otherwise redirect here
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      let resolved = false;
      const channel = new BroadcastChannel('sifo_ready_room_presence');
      const timer = window.setTimeout(() => {
        if (resolved) return;
        resolved = true;
        channel.close();
        navigate(readyRoomUrl);
      }, 150);

      channel.onmessage = (event) => {
        if (event?.data?.type === 'PONG' && !resolved) {
          resolved = true;
          window.clearTimeout(timer);
          channel.postMessage({ type: 'REFRESH' });
          channel.close();
          try {
            window.close();
          } catch {}
          // Fallback if browser blocks window.close()
          setTimeout(() => navigate(readyRoomUrl), 100);
        }
      };

      channel.postMessage({ type: 'PING' });
      return;
    }

    navigate(readyRoomUrl);
  };

  return (
    <CandidateExamRunner
      examId={examId}
      sessionId={sessionId}
      isStudentProctored={isStudent}
      onClose={handleClose}
      onCompleted={(_gradedSession) => {
        // The modal with score and confetti is displayed directly inside CandidateExamRunner
      }}
    />
  );
};

export default CandidateExamPage;
