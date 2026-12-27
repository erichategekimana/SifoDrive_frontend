import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Clock,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Maximize2,
  Minimize2,
  Camera,
  Mic,
  Wifi,
  FileCheck,
  Award,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ShieldAlert,
  Monitor,
  Lock,
} from 'lucide-react';
import {
  AdminService,
  type CandidateSessionItem,
  type CandidateExamQuestionItem,
} from '../../../../core/services/AdminService';
import { useToast } from '../../../../context/ToastContext';
import { useTranslation } from '../../../../context/I18nContext';
import {
  getPlatformConfigSnapshot,
  ensurePlatformConfigLoaded,
} from '../../../../utils/platformConfigStore';

// ────────────────────────────────────────────────────────────────────────────
// Flying Celebration Confetti Canvas
// ────────────────────────────────────────────────────────────────────────────
const ConfettiCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const colors = [
      '#f59e0b', // Gold / Amber
      '#10b981', // Emerald
      '#0284c7', // Brand Sky Blue
      '#ec4899', // Pink
      '#8b5cf6', // Violet
      '#ef4444', // Coral / Red
      '#06b6d4', // Cyan
      '#eab308', // Warm Yellow
    ];

    const particleCount = 160;
    const particles = Array.from({ length: particleCount }).map(() => ({
      x: width * 0.5 + (Math.random() - 0.5) * (width * 0.4),
      y: height * 0.4 + (Math.random() - 0.5) * 120,
      vx: (Math.random() - 0.5) * 22,
      vy: -Math.random() * 16 - 7,
      size: Math.random() * 9 + 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * 360,
      rotationSpeed: (Math.random() - 0.5) * 14,
      gravity: 0.38,
      friction: 0.985,
      wobble: Math.random() * 10,
      wobbleSpeed: 0.12,
      opacity: 1,
    }));

    let animationFrameId: number;
    const startTime = Date.now();

    const render = () => {
      const elapsed = Date.now() - startTime;
      ctx.clearRect(0, 0, width, height);

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= p.friction;
        p.rotation += p.rotationSpeed;
        p.wobble += p.wobbleSpeed;

        if (elapsed > 4500) {
          p.opacity = Math.max(0, p.opacity - 0.015);
        }

        ctx.save();
        ctx.translate(p.x + Math.sin(p.wobble) * 5, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.opacity;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      });

      if (elapsed < 8000) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 9999,
      }}
    />
  );
};

interface CandidateExamRunnerProps {
  sessionId?: string;
  examId?: string;
  isStudentProctored?: boolean;
  onClose?: (session?: CandidateSessionItem | null) => void;
  onCompleted?: (session: CandidateSessionItem) => void;
}

type RunnerStep = 'PREFLIGHT' | 'RUNNING' | 'SUBMITTING' | 'RESULTS';

export const CandidateExamRunner: React.FC<CandidateExamRunnerProps> = ({
  sessionId: initialSessionId,
  examId,
  isStudentProctored = true,
  onClose,
  onCompleted,
}) => {
  const adminService = AdminService.getInstance();
  const { warning, success, error: toastError } = useToast();
  const { language: globalLanguage, setLanguage: setGlobalLanguage, t } = useTranslation();

  const [step, setStep] = useState<RunnerStep>(isStudentProctored ? 'PREFLIGHT' : 'RUNNING');
  const [session, setSession] = useState<CandidateSessionItem | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isUnauthorized, setIsUnauthorized] = useState<boolean>(false);
  const [displayMode] = useState<'LIST' | 'ONE_BY_ONE'>(() => {
    const storageKey = initialSessionId ? `sifo_exam_display_mode_${initialSessionId}` : '';
    try {
      if (storageKey) {
        const locked = sessionStorage.getItem(storageKey);
        if (locked === 'LIST' || locked === 'ONE_BY_ONE') return locked;
      }
    } catch {}
    const initialMode: 'LIST' | 'ONE_BY_ONE' =
      getPlatformConfigSnapshot().publicExamDisplayMode === 'ONE_BY_ONE' ? 'ONE_BY_ONE' : 'LIST';
    try {
      if (storageKey) sessionStorage.setItem(storageKey, initialMode);
    } catch {}
    return initialMode;
  });
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);

  // Warm config cache for future sessions without mutating an already-running session
  useEffect(() => {
    if (!isStudentProctored) {
      ensurePlatformConfigLoaded().catch(() => {});
    }
  }, [isStudentProctored]);
  // Read initial language from URL or global UI language
  const [language, setLanguage] = useState<'EN' | 'RW' | 'FR'>(() => {
    try {
      const p = new URLSearchParams(window.location.search).get('lang')?.toUpperCase();
      if (p === 'EN' || p === 'FR' || p === 'RW') return p;
    } catch {}
    return globalLanguage === 'en' ? 'EN' : 'RW';
  });

  // Synchronize exam session token from URL if opened from Ready Room
  useEffect(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const urlToken = urlParams.get('token');
      if (urlToken) {
        sessionStorage.setItem('sifo_active_exam_token', urlToken);
        sessionStorage.setItem('sifo_exam_session_token', urlToken);
        if (initialSessionId) {
          sessionStorage.setItem(`sifo_exam_token_${initialSessionId}`, urlToken);
        }
        urlParams.delete('token');
        const cleanSearch = urlParams.toString();
        const cleanUrl = window.location.pathname + (cleanSearch ? `?${cleanSearch}` : '') + window.location.hash;
        window.history.replaceState({}, '', cleanUrl);
      }
    } catch {}
  }, [initialSessionId]);

  // Active runner state
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
  const [timeRemaining, setTimeRemaining] = useState<number>(1200);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState<boolean>(false);
  const [showScoreModal, setShowScoreModal] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Synchronized refs to avoid stale closure issues during countdown expiry
  const sessionRef = useRef<CandidateSessionItem | null>(session);
  sessionRef.current = session;
  const isSubmittingRef = useRef<boolean>(isSubmitting);
  isSubmittingRef.current = isSubmitting;

  // Pre-flight checks
  const [netStatus, setNetStatus] = useState<'PENDING' | 'PASS' | 'FAIL'>('PENDING');
  const [camStatus, setCamStatus] = useState<'PENDING' | 'PASS' | 'FAIL'>('PENDING');
  const [micStatus, setMicStatus] = useState<'PENDING' | 'PASS' | 'FAIL'>('PENDING');
  const [screenStatus, setScreenStatus] = useState<'PENDING' | 'PASS' | 'FAIL'>('PENDING');
  const [micLevel, setMicLevel] = useState<number>(0);
  const [isVerifyingCam, setIsVerifyingCam] = useState<boolean>(false);
  const [isTestingMic, setIsTestingMic] = useState<boolean>(false);
  const [isVerifyingIdentity, setIsVerifyingIdentity] = useState<boolean>(false);
  const [screenShareLost, setScreenShareLost] = useState<boolean>(false);
  const [selfieSnapshot, setSelfieSnapshot] = useState<string>('');
  const [integrityAccepted, setIntegrityAccepted] = useState<boolean>(false);
  const [preflightError, setPreflightError] = useState<string>('');
  const [isCheckingEligibility, setIsCheckingEligibility] = useState<boolean>(Boolean(isStudentProctored && examId));
  const [eligibilityBlocked, setEligibilityBlocked] = useState<string[] | null>(null);

  // Media references (kept alive across PREFLIGHT -> RUNNING; stopped on unmount or RESULTS)
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const timerIntervalRef = useRef<any>(null);
  const proctorIntervalRef = useRef<any>(null);
  const stepRef = useRef<RunnerStep>(step);
  stepRef.current = step;
  const lastAudioAlertRef = useRef<number>(0);
  const audioSpikeCountRef = useRef<number>(0);
  const lastCopyAlertRef = useRef<number>(0);

  const stopAllMedia = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((track) => track.stop());
      screenStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    analyserRef.current = null;
  }, []);

  // ────────────────────────────────────────────────────────────────────────────
  // Step 1: Initialize Camera, Mic & Network Diagnostics
  // ────────────────────────────────────────────────────────────────────────────
  const startCameraAndSensors = useCallback(async () => {
    try {
      // 1. Real Network reachability + latency check
      setNetStatus('PENDING');
      const start = performance.now();
      const netRes = await fetch('/api/v1/examinations/public/packages/', { method: 'HEAD' }).catch(() => null);
      const ping = Math.round(performance.now() - start);
      setNetStatus(netRes && netRes.ok && ping < 5000 ? 'PASS' : 'FAIL');

      // 2. Camera & Mic request (reuse existing live stream if already granted)
      if (streamRef.current && streamRef.current.getTracks().some((t) => t.readyState === 'live')) {
        if (videoRef.current) {
          videoRef.current.srcObject = streamRef.current;
          videoRef.current.play().catch(() => {});
        }
        return;
      }

      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 } },
          audio: true,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }

        // Setup audio analyser for live meter & anomaly detection
        try {
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioContextClass) {
            const audioCtx = new AudioContextClass();
            audioContextRef.current = audioCtx;
            const source = audioCtx.createMediaStreamSource(stream);
            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 256;
            source.connect(analyser);
            analyserRef.current = analyser;
          }
        } catch {}
      } else {
        setCamStatus('FAIL');
        setMicStatus('FAIL');
        setPreflightError('Camera or microphone hardware is not accessible on this device.');
      }
    } catch (err: any) {
      console.warn('Media hardware access error:', err);
      setCamStatus('FAIL');
      setMicStatus('FAIL');
      setPreflightError('Please grant camera and microphone permissions to proceed with proctored exam.');
    }
  }, []);

  const verifyCameraFrame = useCallback(async () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      setCamStatus('FAIL');
      setPreflightError('Camera feed is not active. Allow camera access and try again.');
      return;
    }
    setIsVerifyingCam(true);
    setPreflightError('');
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 160;
      canvas.height = 120;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let sum = 0;
      let sumSq = 0;
      const count = pixels.length / 4;
      for (let i = 0; i < pixels.length; i += 4) {
        const luma = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
        sum += luma;
        sumSq += luma * luma;
      }
      const mean = sum / count;
      const std = Math.sqrt(Math.max(0, sumSq / count - mean * mean));

      if (mean < 25 || std < 12) {
        setCamStatus('FAIL');
        setPreflightError('Camera appears covered or too dark. Uncover your camera and ensure clear lighting.');
        return;
      }
      if (mean > 245) {
        setCamStatus('FAIL');
        setPreflightError('Camera image is overexposed. Reduce glare and try again.');
        return;
      }

      let faceDetected = false;
      if ('FaceDetector' in window) {
        try {
          const detector = new (window as any).FaceDetector({ fastMode: true });
          const faces = await detector.detect(video);
          if (faces && faces.length > 0) {
            faceDetected = true;
          } else {
            setCamStatus('FAIL');
            setPreflightError('No face detected in frame. Center your face in the camera view.');
            return;
          }
        } catch {
          // Fall through to YCbCr center-oval face check below
        }
      }

      if (!faceDetected) {
        // Tight head-oval YCbCr skin-chroma + background separation + left/right symmetry check
        const isSkin = (r: number, g: number, b: number, luma: number) => {
          const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
          const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
          return luma > 35 && cb >= 77 && cb <= 127 && cr >= 133 && cr <= 176 && r > g * 0.95;
        };

        const x0 = Math.floor(canvas.width * 0.36);
        const x1 = Math.floor(canvas.width * 0.64);
        const xMid = Math.floor(canvas.width * 0.50);
        const y0 = Math.floor(canvas.height * 0.20);
        const y1 = Math.floor(canvas.height * 0.58);

        let headCount = 0;
        let headSkin = 0;
        let edgeSum = 0;
        let leftLuma = 0;
        let leftCount = 0;
        let rightLuma = 0;
        let rightCount = 0;

        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            const idx = (y * canvas.width + x) * 4;
            const r = pixels[idx];
            const g = pixels[idx + 1];
            const b = pixels[idx + 2];
            const luma = 0.299 * r + 0.587 * g + 0.114 * b;
            headCount++;
            if (isSkin(r, g, b, luma)) headSkin++;
            if (x < xMid) {
              leftLuma += luma;
              leftCount++;
            } else {
              rightLuma += luma;
              rightCount++;
            }
            if (x > x0 && y > y0) {
              const leftIdx = (y * canvas.width + (x - 1)) * 4;
              const topIdx = ((y - 1) * canvas.width + x) * 4;
              const lLuma = 0.299 * pixels[leftIdx] + 0.587 * pixels[leftIdx + 1] + 0.114 * pixels[leftIdx + 2];
              const tLuma = 0.299 * pixels[topIdx] + 0.587 * pixels[topIdx + 1] + 0.114 * pixels[topIdx + 2];
              edgeSum += Math.abs(luma - lLuma) + Math.abs(luma - tLuma);
            }
          }
        }

        // Compare against top-left & top-right outer corners (rejects uniform ceilings/walls)
        let outerCount = 0;
        let outerSkin = 0;
        const cornerW = Math.floor(canvas.width * 0.18);
        const cornerH = Math.floor(canvas.height * 0.45);
        for (let y = 0; y < cornerH; y++) {
          for (let x = 0; x < canvas.width; x++) {
            if (x >= cornerW && x < canvas.width - cornerW) continue;
            const idx = (y * canvas.width + x) * 4;
            const r = pixels[idx];
            const g = pixels[idx + 1];
            const b = pixels[idx + 2];
            const luma = 0.299 * r + 0.587 * g + 0.114 * b;
            outerCount++;
            if (isSkin(r, g, b, luma)) outerSkin++;
          }
        }

        const headSkinRatio = headCount > 0 ? headSkin / headCount : 0;
        const outerSkinRatio = outerCount > 0 ? outerSkin / outerCount : 0;
        const avgEdge = headCount > 0 ? edgeSum / headCount : 0;
        const leftMean = leftCount > 0 ? leftLuma / leftCount : 0;
        const rightMean = rightCount > 0 ? rightLuma / rightCount : 0;
        const symmetryDiff = Math.abs(leftMean - rightMean);

        if (headSkinRatio < 0.12 || headSkinRatio - outerSkinRatio < 0.06 || avgEdge < 3 || symmetryDiff > 55) {
          setCamStatus('FAIL');
          setPreflightError('No face detected inside the dashed frame. Fit your head and shoulders inside the guide.');
          return;
        }
      }

      setCamStatus('PASS');
    } catch {
      setCamStatus('FAIL');
      setPreflightError('Could not verify camera frame. Please try again.');
    } finally {
      setIsVerifyingCam(false);
    }
  }, []);

  const testMicrophoneSample = useCallback(async () => {
    const audioTrack = streamRef.current?.getAudioTracks()?.[0];
    if (!audioTrack || audioTrack.readyState !== 'live' || audioTrack.muted || !analyserRef.current) {
      setMicStatus('FAIL');
      setPreflightError('Microphone is muted or unavailable. Unmute your microphone and retry.');
      return;
    }
    setIsTestingMic(true);
    setPreflightError('');
    try {
      if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume().catch(() => {});
      }
      const buf = new Float32Array(analyserRef.current.fftSize);
      let peakRms = 0;
      for (let i = 0; i < 20; i++) {
        await new Promise((r) => setTimeout(r, 100));
        analyserRef.current.getFloatTimeDomainData(buf);
        let sq = 0;
        for (let j = 0; j < buf.length; j++) sq += buf[j] * buf[j];
        const rms = Math.sqrt(sq / buf.length);
        if (rms > peakRms) peakRms = rms;
      }
      if (peakRms < 0.015) {
        setMicStatus('FAIL');
        setPreflightError('No audio detected during sample check. Speak clearly into your microphone and retry.');
        return;
      }
      setMicStatus('PASS');
    } finally {
      setIsTestingMic(false);
    }
  }, []);

  const startScreenShare = useCallback(async () => {
    if (!navigator.mediaDevices || !('getDisplayMedia' in navigator.mediaDevices)) {
      setScreenStatus('FAIL');
      setPreflightError('Screen sharing is not supported in this browser. Please use a supported desktop browser.');
      return;
    }
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: 'monitor', width: { ideal: 1280 }, height: { ideal: 720 } } as any,
        audio: false,
      });
      const videoTrack = displayStream.getVideoTracks()[0];
      const surface = (videoTrack?.getSettings?.() as any)?.displaySurface;
      if (surface && surface !== 'monitor') {
        displayStream.getTracks().forEach((t) => t.stop());
        setScreenStatus('FAIL');
        setPreflightError('You must share your Entire Screen, not a browser tab or window.');
        return;
      }
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      screenStreamRef.current = displayStream;
      if (screenVideoRef.current) {
        screenVideoRef.current.srcObject = displayStream;
        screenVideoRef.current.play().catch(() => {});
      }
      if (videoTrack) {
        videoTrack.onended = () => {
          setScreenStatus('FAIL');
          if (stepRef.current === 'RUNNING') {
            setScreenShareLost(true);
            warning('Screen sharing stopped! Re-share your screen to continue.');
            captureProctorViolation('SCREEN_SHARE_STOPPED', { reason: 'track_ended' });
          }
        };
      }
      setPreflightError('');
      setScreenStatus('PASS');
      setScreenShareLost(false);
    } catch {
      setScreenStatus('FAIL');
      toastError('Entire screen sharing is required to proceed.');
    }
  }, [warning, toastError]);

  useEffect(() => {
    if (!isStudentProctored || step !== 'PREFLIGHT') return;
    if (!examId) {
      startCameraAndSensors();
      return;
    }
    let cancelled = false;
    setIsCheckingEligibility(true);
    adminService
      .getStudentAvailableExams()
      .then((list) => {
        if (cancelled) return;
        const target = list.find((e) => String(e.id) === String(examId)) as any;
        if (!target) {
          setEligibilityBlocked(['This examination is not available for your current cohort.']);
          return;
        }
        if (target.eligibility && !target.eligibility.eligible) {
          setEligibilityBlocked(target.eligibility.reasons || ['You do not meet the requirements to sit this examination.']);
          return;
        }
        if (!target.can_start) {
          setEligibilityBlocked(['This examination window is closed or already completed.']);
          return;
        }
        setEligibilityBlocked(null);
        startCameraAndSensors();
      })
      .catch(() => {
        if (!cancelled) {
          setEligibilityBlocked(['Unable to verify examination eligibility.']);
        }
      })
      .finally(() => {
        if (!cancelled) setIsCheckingEligibility(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isStudentProctored, step, examId, startCameraAndSensors]);

  // Stop all media streams only on unmount or when exam enters RESULTS
  useEffect(() => {
    if (step === 'RESULTS') {
      stopAllMedia();
    }
  }, [step, stopAllMedia]);

  useEffect(() => {
    return () => {
      stopAllMedia();
    };
  }, [stopAllMedia]);

  // Attach live streams whenever video elements mount across PREFLIGHT <-> RUNNING
  useEffect(() => {
    if (videoRef.current && streamRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
      }
      videoRef.current.play().catch(() => {});
    }
    if (screenVideoRef.current && screenStreamRef.current) {
      if (screenVideoRef.current.srcObject !== screenStreamRef.current) {
        screenVideoRef.current.srcObject = screenStreamRef.current;
      }
      screenVideoRef.current.play().catch(() => {});
    }
  }, [step, selfieSnapshot, screenStatus]);

  // Live microphone level bar during PREFLIGHT
  useEffect(() => {
    if (!isStudentProctored || step !== 'PREFLIGHT') return;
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
      setMicLevel(Math.min(100, Math.round(rms * 300)));
    }, 150);
    return () => window.clearInterval(id);
  }, [isStudentProctored, step]);

  // Capture and validate identity / ID photo (capped to 640x480 @ 0.72 JPEG)
  const handleCaptureSelfie = async () => {
    if (!videoRef.current) return;
    setIsVerifyingIdentity(true);
    setPreflightError('');
    try {
      const srcW = videoRef.current.videoWidth || 640;
      const srcH = videoRef.current.videoHeight || 480;
      const scale = Math.min(1, 640 / srcW, 480 / srcH);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(srcW * scale));
      canvas.height = Math.max(1, Math.round(srcH * scale));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
        await adminService.verifyStudentIdentityPhoto(dataUrl);
        setSelfieSnapshot(dataUrl);
        success('Identity photo verified.');
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Identity photo is not clear enough. Hold your ID steady in good lighting.';
      setPreflightError(msg);
      toastError(msg);
    } finally {
      setIsVerifyingIdentity(false);
    }
  };

  // ────────────────────────────────────────────────────────────────────────────
  // Launch / Resume Exam
  // ────────────────────────────────────────────────────────────────────────────
  const launchExamSession = async () => {
    try {
      setLoading(true);
      setPreflightError('');

      let activeSession: CandidateSessionItem;

      if (initialSessionId) {
        activeSession = await adminService.getCandidateSession(initialSessionId);
      } else if (examId) {
        activeSession = await adminService.startStudentExam(examId, {
          selfie_image: selfieSnapshot,
          preflight_checks: {
            network: netStatus === 'PASS',
            camera: camStatus === 'PASS',
            microphone: micStatus === 'PASS',
            screen_share: screenStatus === 'PASS',
          },
        });
      } else {
        // Fallback for public / guest without exam id
        activeSession = await adminService.startPublicPracticeExam();
      }

      setSession(activeSession);
      if (activeSession.session_token) {
        try {
          sessionStorage.setItem('sifo_active_exam_token', activeSession.session_token);
          sessionStorage.setItem('sifo_exam_session_token', activeSession.session_token);
          sessionStorage.setItem(`sifo_exam_token_${activeSession.id}`, activeSession.session_token);
        } catch {}
      }
      if (activeSession.time_remaining_seconds !== undefined) {
        setTimeRemaining(activeSession.time_remaining_seconds);
      }

      // Populate pre-selected answers if resumed
      const preSelected: Record<number, string> = {};
      activeSession.questions?.forEach((q) => {
        if (q.selected_option) {
          preSelected[q.sequence_number] = q.selected_option;
        }
      });
      setSelectedAnswers(preSelected);

      if (['BOARD_REVIEW', 'TRAINING_REVIEW', 'SYSTEM_REVIEW', 'APPROVED', 'PUBLISHED', 'FLAGGED', 'REJECTED'].includes(activeSession.status)) {
        setStep('RESULTS');
      } else {
        try {
          if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
            await document.documentElement.requestFullscreen();
            setIsFullscreen(true);
          }
        } catch {}
        setStep('RUNNING');
      }
    } catch (err: any) {
      if (err?.response?.status === 401 || err?.status === 401) {
        setIsUnauthorized(true);
        return;
      }
      const baseMsg = err?.response?.data?.error?.message || err?.response?.data?.message || err?.message || 'Failed to start examination session.';
      const reasons: string[] = err?.response?.data?.error?.details?.reasons || err?.response?.data?.details?.reasons || [];
      const msg = reasons.length > 0 ? `${baseMsg} (${reasons.join(' ')})` : baseMsg;
      toastError(msg);
      setPreflightError(msg);
    } finally {
      setLoading(false);
    }
  };

  // Automatic load for direct session runner (always load first so completed sessions skip preflight)
  useEffect(() => {
    if (initialSessionId) {
      adminService
        .getCandidateSession(initialSessionId)
        .then((s) => {
          setSession(s);
          if (s.session_token) {
            try {
              sessionStorage.setItem('sifo_active_exam_token', s.session_token);
              sessionStorage.setItem('sifo_exam_session_token', s.session_token);
              sessionStorage.setItem(`sifo_exam_token_${s.id}`, s.session_token);
            } catch {}
          }
          if (s.time_remaining_seconds !== undefined) {
            setTimeRemaining(s.time_remaining_seconds);
          }
          const preSelected: Record<number, string> = {};
          s.questions?.forEach((q) => {
            if (q.selected_option) preSelected[q.sequence_number] = q.selected_option;
          });
          setSelectedAnswers(preSelected);
          if (['BOARD_REVIEW', 'TRAINING_REVIEW', 'SYSTEM_REVIEW', 'APPROVED', 'PUBLISHED', 'FLAGGED', 'REJECTED'].includes(s.status)) {
            setStep('RESULTS');
          } else if (isStudentProctored && s.track === 'STUDENT') {
            setStep('PREFLIGHT');
          } else {
            setStep('RUNNING');
          }
        })
        .catch((err: any) => {
          if (err?.response?.status === 401 || err?.status === 401 || err?.statusCode === 401) {
            setIsUnauthorized(true);
          } else {
            toastError(err?.message || 'Could not load session.');
          }
        })
        .finally(() => setLoading(false));
    } else if (!isStudentProctored && step === 'RUNNING' && !session) {
      launchExamSession();
    } else {
      setLoading(false);
    }
  }, [initialSessionId]);

  // ────────────────────────────────────────────────────────────────────────────
  // Step 2: Live 20-Minute Timer
  // ────────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (step !== 'RUNNING') return;

    timerIntervalRef.current = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timerIntervalRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [step]);

  // Automatically submit exam immediately when countdown reaches zero
  useEffect(() => {
    if (step === 'RUNNING' && timeRemaining === 0 && !isSubmittingRef.current && sessionRef.current) {
      handleTimeExpiredAutoSubmit();
    }
  }, [timeRemaining, step]);

  // Auto-submit on countdown expiry
  const handleTimeExpiredAutoSubmit = async () => {
    if (isSubmittingRef.current || !sessionRef.current) return;
    warning(
      language === 'RW'
        ? 'Igihe cyatanzwe kirarangiye (Iminota 20). Ikizamini cyanyu kigiye gutangwa mu buryo bwikora...'
        : language === 'FR'
        ? 'Le temps imparti (20 minutes) est écoulé. Vos réponses sont soumises automatiquement...'
        : 'Examination time limit (20 minutes) has expired. Submitting your answers automatically...'
    );
    await performSubmit();
  };

  const captureFrame = (videoEl: HTMLVideoElement | null, width: number, height: number, quality = 0.6): string => {
    if (!videoEl || videoEl.readyState < 2) return '';
    try {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return '';
      ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', quality);
    } catch {
      return '';
    }
  };

  const captureProctorViolation = (eventType: string, metadata: any, isViolation = true) => {
    const activeId = sessionRef.current?.id || session?.id;
    if (!activeId) return;
    const isScreen = eventType === 'SCREEN_CAPTURE' || eventType === 'IDLE_SNAPSHOT';
    const snapshotBase64 =
      eventType === 'IDLE_ACTIVITY'
        ? ''
        : isScreen
        ? captureFrame(screenVideoRef.current, 640, 360, 0.55)
        : captureFrame(videoRef.current, 320, 240, 0.6);

    adminService
      .recordCandidateProctorEvent(activeId, eventType, snapshotBase64, metadata, isViolation)
      .then((res) => {
        if (res && typeof res.violation_count === 'number') {
          setSession((prev) => (prev ? { ...prev, violation_count: res.violation_count, integrity_score: res.integrity_score } : prev));
        }
      })
      .catch(() => {});

    // On violations, also capture a screen frame if screen sharing is active
    if (isViolation && !isScreen && eventType !== 'SCREEN_SHARE_STOPPED' && screenVideoRef.current && screenStreamRef.current) {
      const screenBase64 = captureFrame(screenVideoRef.current, 640, 360, 0.55);
      if (screenBase64) {
        adminService
          .recordCandidateProctorEvent(activeId, 'SCREEN_CAPTURE', screenBase64, { trigger: eventType }, false)
          .catch(() => {});
      }
    }
  };

  const initialAudioStartedRef = useRef<boolean>(false);
  const tabAudioRecordingRef = useRef<boolean>(false);
  const idleCycleActiveRef = useRef<boolean>(false);
  const idleCycleCountRef = useRef<number>(0);
  const lastUserActivityRef = useRef<number>(Date.now());

  const recordMediaClip = (
    kind: 'audio' | 'video',
    durationMs: number,
    eventType: string,
    metadata: Record<string, any>,
    isViolation: boolean,
    onDone?: () => void
  ) => {
    const activeId = sessionRef.current?.id || session?.id;
    const baseStream = streamRef.current;
    if (!activeId || !baseStream || typeof MediaRecorder === 'undefined') {
      onDone?.();
      return;
    }

    const tracks =
      kind === 'audio'
        ? baseStream.getAudioTracks().filter((t) => t.readyState === 'live')
        : baseStream.getVideoTracks().filter((t) => t.readyState === 'live');
    if (tracks.length === 0) {
      onDone?.();
      return;
    }

    try {
      const clipStream = new MediaStream(tracks);
      const mimeType =
        kind === 'audio'
          ? MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
            ? 'audio/webm;codecs=opus'
            : 'audio/webm'
          : MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
          ? 'video/webm;codecs=vp8'
          : 'video/webm';

      const recorder = new MediaRecorder(clipStream, mimeType ? { mimeType } : undefined);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: kind === 'audio' ? 'audio/webm' : 'video/webm' });
        if (blob.size > 0) {
          adminService
            .recordCandidateProctorEvent(
              activeId,
              eventType,
              '',
              { ...metadata, duration_seconds: Math.round(durationMs / 1000), source: kind === 'audio' ? 'mic' : 'webcam' },
              isViolation,
              { blob, filename: `${eventType.toLowerCase()}.webm` }
            )
            .catch(() => {});
        }
        onDone?.();
      };
      recorder.start();
      window.setTimeout(() => {
        if (recorder.state !== 'inactive') {
          try {
            recorder.stop();
          } catch {
            onDone?.();
          }
        }
      }, durationMs);
    } catch {
      onDone?.();
    }
  };

  // ────────────────────────────────────────────────────────────────────────────
  // Proctoring Telemetry Listeners (Focus, Fullscreen, Camera/Mic/Screen, Audio, Copy/Paste)
  // ────────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isStudentProctored || step !== 'RUNNING' || !session?.id) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        warning('Tab switch detected! Your official examination requires undivided window focus.');
        captureProctorViolation('TAB_SWITCH', { hidden: true });
        if (!tabAudioRecordingRef.current) {
          tabAudioRecordingRef.current = true;
          recordMediaClip('audio', 10000, 'TAB_SWITCH_AUDIO', { trigger: 'TAB_SWITCH' }, true, () => {
            tabAudioRecordingRef.current = false;
          });
        }
      }
    };

    const handleWindowBlur = () => {
      captureProctorViolation('WINDOW_BLUR', { blur: true });
    };

    const handleFullscreenChange = () => {
      const isFull = !!document.fullscreenElement;
      setIsFullscreen(isFull);
      if (!isFull) {
        warning('Fullscreen exited! Re-enter fullscreen immediately to continue.');
        captureProctorViolation('FULLSCREEN_EXIT', { fullscreen: false });
      }
    };

    const logCopyOrDevtools = (type: 'COPY_PASTE' | 'DEVTOOLS_OPEN', detail: string) => {
      const now = Date.now();
      if (now - lastCopyAlertRef.current < 4000) return;
      lastCopyAlertRef.current = now;
      warning(type === 'DEVTOOLS_OPEN' ? 'Developer tools are disabled during the examination.' : 'Copy/paste is disabled during the examination.');
      captureProctorViolation(type, { detail });
    };

    const handleBlockedClipboard = (e: Event) => {
      e.preventDefault();
      logCopyOrDevtools('COPY_PASTE', e.type);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (e.key === 'F12' || ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c'].includes(key))) {
        e.preventDefault();
        logCopyOrDevtools('DEVTOOLS_OPEN', e.key);
      } else if ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x', 'u', 's', 'p'].includes(key)) {
        e.preventDefault();
        logCopyOrDevtools('COPY_PASTE', `shortcut_${key}`);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('contextmenu', handleBlockedClipboard);
    document.addEventListener('copy', handleBlockedClipboard);
    document.addEventListener('cut', handleBlockedClipboard);
    document.addEventListener('paste', handleBlockedClipboard);
    document.addEventListener('dragstart', handleBlockedClipboard);
    window.addEventListener('keydown', handleKeyDown);

    // Monitor webcam & mic track disconnect/mute during exam
    const liveStream = streamRef.current;
    const trackCleanups: Array<() => void> = [];
    if (liveStream) {
      liveStream.getVideoTracks().forEach((track) => {
        const onEnded = () => captureProctorViolation('CAMERA_DISCONNECTED', { reason: 'track_ended' });
        track.addEventListener('ended', onEnded);
        trackCleanups.push(() => track.removeEventListener('ended', onEnded));
      });
      liveStream.getAudioTracks().forEach((track) => {
        const onMute = () => captureProctorViolation('MIC_MUTED', { reason: 'track_muted_or_ended' });
        track.addEventListener('ended', onMute);
        track.addEventListener('mute', onMute);
        trackCleanups.push(() => {
          track.removeEventListener('ended', onMute);
          track.removeEventListener('mute', onMute);
        });
      });
    }

    // Mandatory 30-second opening audio (logged once per exam start, not a flag)
    if (!initialAudioStartedRef.current) {
      initialAudioStartedRef.current = true;
      recordMediaClip('audio', 30000, 'INITIAL_AUDIO', { trigger: 'EXAM_START' }, false);
    }

    // Track user mouse/keyboard activity for 3-second idle detection
    lastUserActivityRef.current = Date.now();
    const markUserActive = () => {
      lastUserActivityRef.current = Date.now();
    };
    window.addEventListener('mousemove', markUserActive, { passive: true });
    window.addEventListener('mousedown', markUserActive, { passive: true });
    window.addEventListener('keydown', markUserActive, { passive: true });
    window.addEventListener('wheel', markUserActive, { passive: true });
    window.addEventListener('scroll', markUserActive, { passive: true });

    let idleScreenInterval: number | null = null;
    const idleCheckInterval = window.setInterval(() => {
      if (idleCycleActiveRef.current) return;
      if (Date.now() - lastUserActivityRef.current >= 3000) {
        idleCycleActiveRef.current = true;
        idleCycleCountRef.current += 1;
        const cycle = idleCycleCountRef.current;

        // Log Attention event (not a flag)
        captureProctorViolation('IDLE_ACTIVITY', { cycle, idle_seconds: 3 }, false);

        // Capture immediate screen screenshot, then every 3s for 10s
        let shotIdx = 0;
        const takeIdleShot = () => {
          if (screenVideoRef.current && screenStreamRef.current) {
            captureProctorViolation('IDLE_SNAPSHOT', { cycle, offset_seconds: shotIdx * 3 }, false);
          }
          shotIdx += 1;
        };
        takeIdleShot();
        idleScreenInterval = window.setInterval(takeIdleShot, 3000);

        // Record 10-second webcam video during idle cycle
        recordMediaClip('video', 10000, 'IDLE_VIDEO', { cycle }, false, () => {
          if (idleScreenInterval !== null) {
            clearInterval(idleScreenInterval);
            idleScreenInterval = null;
          }
          idleCycleActiveRef.current = false;
          lastUserActivityRef.current = Date.now();
        });
      }
    }, 1000);

    // Periodic webcam + screen capture + heartbeat every 10 seconds when active
    proctorIntervalRef.current = setInterval(() => {
      if (!idleCycleActiveRef.current) {
        captureProctorViolation('SNAPSHOT', { interval: '10s', source: 'webcam' }, false);
        if (screenVideoRef.current && screenStreamRef.current) {
          captureProctorViolation('SCREEN_CAPTURE', { interval: '10s', source: 'screen' }, false);
        }
      }
      captureProctorViolation('HEARTBEAT', { interval: '10s' }, false);
    }, 10000);

    // Microphone ambient noise / speech spike monitoring every 1.5s
    const audioInterval = window.setInterval(() => {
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
      if (rms > 0.16) {
        audioSpikeCountRef.current += 1;
        const now = Date.now();
        if (audioSpikeCountRef.current >= 3 && now - lastAudioAlertRef.current > 30000) {
          audioSpikeCountRef.current = 0;
          lastAudioAlertRef.current = now;
          warning('Sustained audio/speech detected. Please maintain a quiet environment.');
          captureProctorViolation('AUDIO_ANOMALY', { rms: Number(rms.toFixed(3)) });
        }
      } else {
        audioSpikeCountRef.current = 0;
      }
    }, 1500);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('contextmenu', handleBlockedClipboard);
      document.removeEventListener('copy', handleBlockedClipboard);
      document.removeEventListener('cut', handleBlockedClipboard);
      document.removeEventListener('paste', handleBlockedClipboard);
      document.removeEventListener('dragstart', handleBlockedClipboard);
      window.removeEventListener('keydown', handleKeyDown);
      trackCleanups.forEach((fn) => fn());
      window.removeEventListener('mousemove', markUserActive);
      window.removeEventListener('mousedown', markUserActive);
      window.removeEventListener('keydown', markUserActive);
      window.removeEventListener('wheel', markUserActive);
      window.removeEventListener('scroll', markUserActive);
      window.clearInterval(idleCheckInterval);
      if (idleScreenInterval !== null) clearInterval(idleScreenInterval);
      idleCycleActiveRef.current = false;
      if (proctorIntervalRef.current) clearInterval(proctorIntervalRef.current);
      window.clearInterval(audioInterval);
    };
  }, [isStudentProctored, step, session?.id]);

  // ────────────────────────────────────────────────────────────────────────────
  // Answer Selection & Auto-Save (with sessionStorage draft, offline pill & retry)
  // ────────────────────────────────────────────────────────────────────────────
  const pendingSavesRef = useRef<Map<number, 'A' | 'B' | 'C' | 'D'>>(new Map());
  const [unsavedCount, setUnsavedCount] = useState(0);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const draftStorageKey = session?.id ? `sifo_exam_draft_${session.id}` : '';

  const flushPendingAnswers = useCallback(async (sessionId: string) => {
    if (pendingSavesRef.current.size === 0) return;
    const entries = Array.from(pendingSavesRef.current.entries());
    await Promise.allSettled(
      entries.map(async ([seq, opt]) => {
        await adminService.recordCandidateAnswer(sessionId, seq, opt);
        if (pendingSavesRef.current.get(seq) === opt) {
          pendingSavesRef.current.delete(seq);
        }
      })
    );
    setUnsavedCount(pendingSavesRef.current.size);
  }, [adminService]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      const activeId = sessionRef.current?.id;
      if (activeId && pendingSavesRef.current.size > 0) {
        flushPendingAnswers(activeId);
      }
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    const retryTimer = window.setInterval(() => {
      const activeId = sessionRef.current?.id;
      if (activeId && navigator.onLine && pendingSavesRef.current.size > 0) {
        flushPendingAnswers(activeId);
      }
    }, 15_000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.clearInterval(retryTimer);
    };
  }, [flushPendingAnswers]);

  const persistDraftAnswer = (seq: number, optionKey: 'A' | 'B' | 'C' | 'D') => {
    if (!draftStorageKey) return;
    try {
      const raw = sessionStorage.getItem(draftStorageKey);
      const draft = raw ? JSON.parse(raw) : {};
      draft[seq] = optionKey;
      sessionStorage.setItem(draftStorageKey, JSON.stringify(draft));
    } catch {
      // ignore storage quota issues
    }
  };

  const handleSelectOption = async (seq: number, optionKey: 'A' | 'B' | 'C' | 'D') => {
    if (!session || step !== 'RUNNING') return;

    setSelectedAnswers((prev) => ({ ...prev, [seq]: optionKey }));
    persistDraftAnswer(seq, optionKey);
    pendingSavesRef.current.set(seq, optionKey);
    setUnsavedCount(pendingSavesRef.current.size);

    try {
      await adminService.recordCandidateAnswer(session.id, seq, optionKey);
      if (pendingSavesRef.current.get(seq) === optionKey) {
        pendingSavesRef.current.delete(seq);
        setUnsavedCount(pendingSavesRef.current.size);
      }
    } catch (err: any) {
      console.warn('Failed to auto-save answer (queued for retry/submit flush):', err);
    }
  };

  // ────────────────────────────────────────────────────────────────────────────
  // Submit Final Examination
  // ────────────────────────────────────────────────────────────────────────────
  const performSubmit = async () => {
    const activeSession = sessionRef.current || session;
    if (!activeSession || isSubmittingRef.current) return;
    setIsSubmitting(true);
    isSubmittingRef.current = true;
    setShowSubmitConfirm(false);

    try {
      // Flush any unsaved answers before final server-side grading
      if (pendingSavesRef.current.size > 0) {
        const entries = Array.from(pendingSavesRef.current.entries());
        await Promise.allSettled(
          entries.map(async ([seq, opt]) => {
            await adminService.recordCandidateAnswer(activeSession.id, seq, opt);
            if (pendingSavesRef.current.get(seq) === opt) {
              pendingSavesRef.current.delete(seq);
            }
          })
        );
      }
      const graded = await adminService.submitCandidateExam(activeSession.id);
      if (draftStorageKey) {
        try {
          sessionStorage.removeItem(draftStorageKey);
        } catch {}
      }
      setSession(graded);
      sessionRef.current = graded;
      setStep('RESULTS');
      setShowScoreModal(true); // Pop out the score modal immediately with celebration or failure
      success('Examination successfully submitted and graded!');
      if (onCompleted) onCompleted(graded);

      // Exit fullscreen if active
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    } catch (err: any) {
      toastError(err?.message || 'Submission error. Please check your network and retry.');
    } finally {
      setIsSubmitting(false);
      isSubmittingRef.current = false;
    }
  };

  // Formatting helpers
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const answeredCount = Object.keys(selectedAnswers).length;

  const getQuestionText = (q?: CandidateExamQuestionItem) => {
    if (!q) return '';
    if (language === 'RW' && q.question_text_kinyarwanda) return q.question_text_kinyarwanda;
    if (language === 'FR' && q.question_text_french) return q.question_text_french;
    return q.question_text;
  };

  const getOptionText = (q: CandidateExamQuestionItem, opt: 'a' | 'b' | 'c' | 'd') => {
    if (language === 'RW') {
      const rw = (q as any)[`option_${opt}_kinyarwanda`];
      if (rw) return rw;
    }
    if (language === 'FR') {
      const fr = (q as any)[`option_${opt}_french`];
      if (fr) return fr;
    }
    return (q as any)[`option_${opt}`] || '';
  };

  const getExplanationText = (q: CandidateExamQuestionItem) => {
    if (language === 'RW' && q.explanation_kinyarwanda) return q.explanation_kinyarwanda;
    if (language === 'FR' && q.explanation_french) return q.explanation_french;
    return q.explanation || 'Official explanation for this traffic regulation.';
  };

  // ════════════════════════════════════════════════════════════════════════════
  // RENDER 0: ACCESS DENIED / UNAUTHORIZED SESSION SCREEN
  // ════════════════════════════════════════════════════════════════════════════
  if (isUnauthorized) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#f8fafc',
          color: '#0f172a',
          padding: '24px',
        }}
      >
        <div
          style={{
            maxWidth: '500px',
            width: '100%',
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '20px',
            padding: '40px 32px',
            textAlign: 'center',
            boxShadow: '0 20px 40px rgba(15, 23, 42, 0.08)',
          }}
        >
          <div
            style={{
              width: '68px',
              height: '68px',
              margin: '0 auto 20px auto',
              borderRadius: '50%',
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#dc2626',
            }}
          >
            <ShieldAlert size={38} />
          </div>

          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, margin: '0 0 12px 0', color: '#0f172a' }}>
            {t('examLifecycle.readyRoom.accessDeniedSessionTitle')}
          </h2>

          <p style={{ fontSize: '0.95rem', color: '#475569', lineHeight: 1.6, margin: '0 0 28px 0' }}>
            {t('examLifecycle.readyRoom.accessDeniedSessionDesc')}
          </p>

          <button
            type="button"
            onClick={() => {
              if (onClose) {
                onClose(session);
              } else {
                window.location.href = '/practice-exams';
              }
            }}
            style={{
              width: '100%',
              backgroundColor: '#0284c7',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              padding: '14px 24px',
              fontSize: '1rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {t('examLifecycle.readyRoom.returnToReadyRoomBtn')}
          </button>
        </div>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════════
  // RENDER 1: PREFLIGHT AUDIT SCREEN (Students)
  // ════════════════════════════════════════════════════════════════════════════
  if (step === 'PREFLIGHT') {
    if (isCheckingEligibility) {
      return (
        <div
          style={{
            minHeight: '100vh',
            background: '#030712',
            color: '#f8fafc',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '24px',
          }}
        >
          <span style={{ color: '#94a3b8', fontSize: '0.95rem' }}>Checking eligibility...</span>
        </div>
      );
    }

    if (eligibilityBlocked) {
      return (
        <div
          style={{
            minHeight: '100vh',
            background: 'radial-gradient(ellipse at top, #0f172a 0%, #030712 100%)',
            color: '#f8fafc',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '24px',
          }}
        >
          <div
            style={{
              maxWidth: '520px',
              width: '100%',
              background: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: '20px',
              padding: '28px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#f59e0b', fontWeight: 700, fontSize: '1rem', marginBottom: '10px' }}>
              <AlertTriangle size={20} />
              <span>Exam Access Blocked</span>
            </div>
            <p style={{ color: '#cbd5e1', fontSize: '0.88rem', margin: '0 0 14px 0' }}>
              You cannot enter this examination until the following requirements are met:
            </p>
            <ul style={{ margin: '0 0 20px 0', paddingLeft: '18px', color: '#fca5a5', fontSize: '0.84rem', lineHeight: 1.6 }}>
              {eligibilityBlocked.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => onClose && onClose(session)}
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.18)',
                color: '#f8fafc',
                padding: '9px 18px',
                borderRadius: '10px',
                fontSize: '0.86rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {t('examLifecycle.proctoring.exitBtn')}
            </button>
          </div>
        </div>
      );
    }

    const canLaunch =
      netStatus === 'PASS' &&
      camStatus === 'PASS' &&
      micStatus === 'PASS' &&
      screenStatus === 'PASS' &&
      Boolean(selfieSnapshot) &&
      integrityAccepted;

    return (
      <div
        style={{
          minHeight: '100vh',
          background: 'radial-gradient(ellipse at top, #0f172a 0%, #030712 100%)',
          color: '#f8fafc',
          padding: 'clamp(16px, 4vw, 32px) clamp(12px, 3vw, 20px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            maxWidth: '840px',
            width: '100%',
            background: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(16px)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: 'clamp(16px, 3vw, 24px)',
            padding: 'clamp(18px, 4vw, 36px)',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '24px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <span
                  style={{
                    background: 'rgba(3, 116, 181, 0.18)',
                    color: '#38bdf8',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    letterSpacing: '0.05em',
                  }}
                >
                  {t('examLifecycle.proctoring.examBadge')}
                </span>
                <span style={{ color: 'rgba(255, 255, 255, 0.4)', fontSize: '0.8rem' }}>• {t('examLifecycle.proctoring.metaSummary')}</span>
              </div>
              <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginTop: '6px', marginBottom: 0 }}>
                {t('examLifecycle.proctoring.preflightSubtitle')}
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div
                style={{
                  display: 'inline-flex',
                  background: 'rgba(255, 255, 255, 0.06)',
                  border: '1px solid rgba(255, 255, 255, 0.16)',
                  borderRadius: '10px',
                  padding: '2px',
                }}
              >
                {(['EN', 'RW'] as const).map((code) => {
                  const active = language === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        setLanguage(code);
                        setGlobalLanguage(code.toLowerCase() as any);
                      }}
                      style={{
                        background: active ? '#0374b5' : 'transparent',
                        color: active ? '#ffffff' : '#94a3b8',
                        border: 'none',
                        borderRadius: '8px',
                        padding: '5px 10px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {code === 'EN' ? 'ENG' : 'RW'}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => onClose && onClose(session)}
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.18)',
                  color: '#f8fafc',
                  padding: '8px 16px',
                  borderRadius: '10px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {t('examLifecycle.proctoring.exitBtn')}
              </button>
            </div>
          </div>

          {preflightError && (
            <div
              style={{
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#fca5a5',
                padding: '12px 16px',
                borderRadius: '12px',
                marginBottom: '20px',
                fontSize: '0.88rem',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <AlertTriangle size={18} />
              <span>{preflightError}</span>
            </div>
          )}

          {/* Grid: Camera Preview on Left, Diagnostics on Right */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: 'clamp(16px, 3vw, 24px)', marginBottom: '24px' }}>
            {/* Live Camera View */}
            <div
              style={{
                background: 'rgba(0, 0, 0, 0.4)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '16px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <div
                style={{
                  width: '100%',
                  aspectRatio: '4/3',
                  background: '#020617',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  position: 'relative',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  border: selfieSnapshot ? '2px solid #10b981' : '1px solid rgba(255, 255, 255, 0.1)',
                }}
              >
                {selfieSnapshot ? (
                  <img
                    src={selfieSnapshot}
                    alt="Selfie"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    {/* Dashed Frame Guide: Head & Shoulders during camera test, National ID layout during ID capture */}
                    {!(netStatus === 'PASS' && camStatus === 'PASS' && micStatus === 'PASS' && screenStatus === 'PASS') ? (
                      <svg
                        viewBox="0 0 320 240"
                        preserveAspectRatio="none"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                          pointerEvents: 'none',
                        }}
                      >
                        <ellipse
                          cx="160"
                          cy="98"
                          rx="62"
                          ry="76"
                          fill="none"
                          stroke={camStatus === 'PASS' ? '#10b981' : camStatus === 'FAIL' ? '#f59e0b' : 'rgba(56, 189, 248, 0.9)'}
                          strokeWidth="2.6"
                          strokeDasharray="8 6"
                        />
                        <path
                          d="M 36 238 C 44 176, 98 158, 160 158 C 222 158, 276 176, 284 238"
                          fill="none"
                          stroke={camStatus === 'PASS' ? '#10b981' : camStatus === 'FAIL' ? '#f59e0b' : 'rgba(56, 189, 248, 0.9)'}
                          strokeWidth="2.6"
                          strokeDasharray="8 6"
                        />
                      </svg>
                    ) : (
                      <svg
                        viewBox="0 0 320 240"
                        preserveAspectRatio="none"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                          pointerEvents: 'none',
                        }}
                      >
                        {/* Outer ID Card Rectangle */}
                        <rect
                          x="14"
                          y="18"
                          width="292"
                          height="204"
                          rx="12"
                          fill="none"
                          stroke="rgba(56, 189, 248, 0.9)"
                          strokeWidth="2.5"
                          strokeDasharray="8 6"
                        />
                        {/* Left Photo Oval */}
                        <ellipse
                          cx="74"
                          cy="120"
                          rx="38"
                          ry="54"
                          fill="none"
                          stroke="rgba(56, 189, 248, 0.85)"
                          strokeWidth="2.2"
                          strokeDasharray="6 5"
                        />
                        {/* Top Header & Flag Box */}
                        <line x1="30" y1="40" x2="226" y2="40" stroke="rgba(56, 189, 248, 0.75)" strokeWidth="2" strokeDasharray="6 5" />
                        <rect x="244" y="30" width="46" height="28" rx="3" fill="none" stroke="rgba(56, 189, 248, 0.75)" strokeWidth="2" strokeDasharray="5 4" />
                        {/* Text Lines (Names, DOB, Sex) */}
                        <line x1="126" y1="84" x2="262" y2="84" stroke="rgba(56, 189, 248, 0.65)" strokeWidth="2" strokeDasharray="6 5" />
                        <line x1="126" y1="114" x2="246" y2="114" stroke="rgba(56, 189, 248, 0.65)" strokeWidth="2" strokeDasharray="6 5" />
                        <line x1="126" y1="144" x2="272" y2="144" stroke="rgba(56, 189, 248, 0.65)" strokeWidth="2" strokeDasharray="6 5" />
                        {/* Bottom National ID Number Line */}
                        <line x1="126" y1="196" x2="290" y2="196" stroke="rgba(56, 189, 248, 0.9)" strokeWidth="2.4" strokeDasharray="7 5" />
                      </svg>
                    )}
                  </>
                )}
                <div
                  style={{
                    position: 'absolute',
                    top: '10px',
                    right: '10px',
                    background: 'rgba(0, 0, 0, 0.7)',
                    padding: '4px 8px',
                    borderRadius: '6px',
                    fontSize: '0.72rem',
                    color: selfieSnapshot ? '#10b981' : '#38bdf8',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <span
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      background: selfieSnapshot ? '#10b981' : '#38bdf8',
                    }}
                  />
                  {selfieSnapshot ? t('examLifecycle.proctoring.photoCaptured') : t('examLifecycle.proctoring.liveCamera')}
                </div>
              </div>

              {netStatus === 'PASS' && camStatus === 'PASS' && micStatus === 'PASS' && screenStatus === 'PASS' && (
                <div style={{ display: 'flex', gap: '10px', width: '100%' }}>
                  {selfieSnapshot ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelfieSnapshot('');
                        startCameraAndSensors();
                      }}
                      className="btn btn-secondary btn-sm"
                      style={{ width: '100%', justifyContent: 'center' }}
                    >
                      <RefreshCw size={14} /> {t('examLifecycle.proctoring.retakePhotoBtn')}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleCaptureSelfie}
                      disabled={isVerifyingIdentity}
                      className="btn btn-primary btn-sm"
                      style={{ width: '100%', justifyContent: 'center', background: '#0374b5' }}
                    >
                      <Camera size={14} /> {isVerifyingIdentity ? t('examLifecycle.proctoring.verifyingBtn') : t('examLifecycle.proctoring.capturePhotoBtn')}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Diagnostic Checks Checklist */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 4px 0', color: '#f1f5f9' }}>
                {t('examLifecycle.proctoring.systemChecksTitle')}
              </h3>

              {/* Network */}
              <div
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Wifi size={18} color="#38bdf8" />
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{t('examLifecycle.proctoring.networkTitle')}</div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{t('examLifecycle.proctoring.networkDesc')}</div>
                  </div>
                </div>
                {netStatus === 'PASS' ? (
                  <CheckCircle2 size={18} color="#10b981" />
                ) : (
                  <span style={{ fontSize: '0.75rem', color: '#f59e0b' }}>{t('examLifecycle.proctoring.checkingStatus')}</span>
                )}
              </div>

              {/* Camera */}
              <div
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Camera size={18} color="#38bdf8" />
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{t('examLifecycle.proctoring.webcamTitle')}</div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{t('examLifecycle.proctoring.webcamDesc')}</div>
                  </div>
                </div>
                {camStatus === 'PASS' ? (
                  <CheckCircle2 size={18} color="#10b981" />
                ) : netStatus === 'PASS' ? (
                  <button
                    type="button"
                    onClick={verifyCameraFrame}
                    disabled={isVerifyingCam}
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.75rem', padding: '5px 10px' }}
                  >
                    {isVerifyingCam ? t('examLifecycle.proctoring.checkingStatus') : camStatus === 'FAIL' ? t('examLifecycle.proctoring.retryBtn') : t('examLifecycle.proctoring.verifyCameraBtn')}
                  </button>
                ) : (
                  <span style={{ fontSize: '0.75rem', color: '#64748b' }}>{t('examLifecycle.proctoring.waitingStatus')}</span>
                )}
              </div>

              {/* Mic */}
              <div
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Mic size={18} color="#38bdf8" />
                    <div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{t('examLifecycle.proctoring.micTitle')}</div>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{t('examLifecycle.proctoring.micDesc')}</div>
                    </div>
                  </div>
                  {micStatus === 'PASS' ? (
                    <CheckCircle2 size={18} color="#10b981" />
                  ) : camStatus === 'PASS' ? (
                    <button
                      type="button"
                      onClick={testMicrophoneSample}
                      disabled={isTestingMic}
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.75rem', padding: '5px 10px' }}
                    >
                      {isTestingMic ? t('examLifecycle.proctoring.listeningBtn') : micStatus === 'FAIL' ? t('examLifecycle.proctoring.retryBtn') : t('examLifecycle.proctoring.testMicBtn')}
                    </button>
                  ) : (
                    <span style={{ fontSize: '0.75rem', color: '#64748b' }}>{t('examLifecycle.proctoring.waitingStatus')}</span>
                  )}
                </div>
                {micStatus === 'PASS' && (
                  <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.08)', borderRadius: '99px', overflow: 'hidden' }}>
                    <div style={{ width: `${micLevel}%`, height: '100%', background: '#10b981', transition: 'width 0.12s ease' }} />
                  </div>
                )}
              </div>

              {/* Screen Sharing */}
              <div
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Monitor size={18} color="#38bdf8" />
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{t('examLifecycle.proctoring.screenShareTitle')}</div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{t('examLifecycle.proctoring.screenShareDesc')}</div>
                  </div>
                </div>
                {screenStatus === 'PASS' ? (
                  <CheckCircle2 size={18} color="#10b981" />
                ) : micStatus === 'PASS' ? (
                  <button
                    type="button"
                    onClick={startScreenShare}
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.75rem', padding: '5px 10px' }}
                  >
                    {t('examLifecycle.proctoring.shareScreenBtn')}
                  </button>
                ) : (
                  <span style={{ fontSize: '0.75rem', color: '#64748b' }}>{t('examLifecycle.proctoring.waitingStatus')}</span>
                )}
              </div>

              {/* Identity Snapshot status */}
              <div
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <ShieldCheck size={18} color="#38bdf8" />
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{t('examLifecycle.proctoring.identityTitle')}</div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{t('examLifecycle.proctoring.identityDesc')}</div>
                  </div>
                </div>
                {selfieSnapshot ? (
                  <CheckCircle2 size={18} color="#10b981" />
                ) : (
                  <span style={{ fontSize: '0.75rem', color: '#f59e0b' }}>{t('examLifecycle.proctoring.captureRequired')}</span>
                )}
              </div>
            </div>
          </div>

          {/* Academic Integrity Pledge */}
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.02)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '14px',
              padding: '16px',
              marginBottom: '28px',
            }}
          >
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={integrityAccepted}
                onChange={(e) => setIntegrityAccepted(e.target.checked)}
                style={{ width: '18px', height: '18px', marginTop: '2px', accentColor: '#0374b5' }}
              />
              <div style={{ fontSize: '0.85rem', color: '#cbd5e1', lineHeight: '1.4' }}>
                <strong style={{ color: '#ffffff' }}>{t('examLifecycle.proctoring.agreementLabel')}</strong>{' '}
                {t('examLifecycle.proctoring.agreementText')}
              </div>
            </label>
          </div>

          {/* Launch Action */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '14px' }}>
            <button
              onClick={launchExamSession}
              disabled={!canLaunch || loading}
              className="btn btn-primary btn-lg"
              style={{
                background: canLaunch ? 'linear-gradient(135deg, #0374b5 0%, #003366 100%)' : 'rgba(255, 255, 255, 0.08)',
                borderColor: canLaunch ? '#0374b5' : 'transparent',
                color: canLaunch ? '#ffffff' : '#64748b',
                padding: '12px 28px',
                borderRadius: '12px',
                fontWeight: 700,
                fontSize: '0.95rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                cursor: canLaunch ? 'pointer' : 'not-allowed',
              }}
            >
              <span>{t('examLifecycle.proctoring.startBtn')}</span>
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════════
  // RENDER 2: ACTIVE TIMED EXAMINATION RUNNER
  // ════════════════════════════════════════════════════════════════════════════
  if (step === 'RUNNING') {
    const isWarningTime = timeRemaining <= 180; // under 3 min

    return (
      <div
        className="exam-runner-shell"
        style={{
          minHeight: '100vh',
          backgroundColor: '#ffffff',
          color: '#111827',
          display: 'flex',
          flexDirection: 'column',
          fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
          overflowX: 'hidden',
        }}
      >
        <style>{`
          .exam-runner-header {
            min-height: 64px;
            background-color: #0284c7;
            border-bottom: 1px solid #0369a1;
            position: sticky;
            top: 0;
            z-index: 40;
            display: flex;
            align-items: center;
            padding: 10px 24px;
            color: #ffffff;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.08);
          }
          .exam-runner-header-inner {
            max-width: 960px;
            width: 100%;
            margin: 0 auto;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
          }
          .exam-runner-brand {
            display: flex;
            align-items: center;
            gap: 8px;
            min-width: 0;
            flex: 1 1 auto;
          }
          .exam-runner-title {
            font-size: 0.9rem;
            font-weight: 600;
            color: rgba(255, 255, 255, 0.95);
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .exam-runner-timer {
            display: flex;
            align-items: center;
            gap: 6px;
            padding: 6px 14px;
            border-radius: 999px;
            font-weight: 700;
            flex-shrink: 0;
          }
          .exam-runner-controls {
            display: flex;
            align-items: center;
            gap: 12px;
            flex-shrink: 0;
          }
          .exam-runner-question-indent {
            margin-left: 24px;
          }
          .exam-runner-option {
            display: flex;
            align-items: flex-start;
            gap: 10px;
            font-size: 0.96rem;
            font-weight: 400;
            line-height: 1.5;
            cursor: pointer;
            padding: 10px 12px;
            border-radius: 8px;
            transition: background-color 0.15s ease, border-color 0.15s ease;
            user-select: none;
            min-height: 44px;
            overflow-wrap: anywhere;
          }
          .exam-runner-pip {
            position: fixed;
            bottom: 20px;
            right: 20px;
            width: 180px;
          }
          @media (max-width: 768px) {
            .exam-runner-header {
              padding: 10px 14px;
            }
            .exam-runner-header-inner {
              flex-wrap: wrap;
              gap: 8px 10px;
            }
            .exam-runner-brand {
              flex: 1 1 calc(100% - 120px);
            }
            .exam-runner-controls {
              width: 100%;
              justify-content: space-between;
              padding-top: 8px;
              border-top: 1px solid rgba(255, 255, 255, 0.18);
              gap: 8px;
            }
            .exam-runner-question-indent {
              margin-left: 0;
            }
            .exam-runner-pip {
              width: 132px;
              bottom: 12px;
              right: 12px;
            }
          }
          @media (max-width: 480px) {
            .exam-runner-title {
              font-size: 0.82rem;
            }
            .exam-runner-timer {
              padding: 5px 11px;
              font-size: 0.92rem;
            }
            .exam-runner-nav-actions {
              width: 100%;
            }
            .exam-runner-nav-actions > button,
            .exam-runner-nav-actions > div {
              flex: 1 1 auto;
            }
            .exam-runner-nav-actions > div > button {
              width: 100%;
              justify-content: center;
            }
            .exam-runner-submit-modal-actions {
              flex-direction: column-reverse !important;
            }
            .exam-runner-submit-modal-actions > button {
              width: 100%;
              padding: 11px 16px !important;
            }
          }
        `}</style>

        {/* Top Sticky App Bar: Blue Header */}
        <header className="exam-runner-header">
          <div className="exam-runner-header-inner">
            {/* Left: Brand & Exam Title */}
            <div className="exam-runner-brand">
              <div
                style={{
                  background: '#ffffff',
                  padding: '2px 7px',
                  borderRadius: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '28px',
                  flexShrink: 0,
                }}
              >
                <img
                  src="/sifo-group-logo.png"
                  alt="Sifo Group"
                  style={{ height: '22px', width: 'auto', maxWidth: '84px', objectFit: 'contain', display: 'block' }}
                />
              </div>
              <span style={{ color: 'rgba(255, 255, 255, 0.6)', flexShrink: 0 }}>/</span>
              <span className="exam-runner-title">
                {session?.exam_title &&
                session.exam_title !== 'Official Rwanda Traffic Theory Examination' &&
                session.exam_title !== 'Official Driving Theory Examination' &&
                session.exam_title !== 'Sifo Drive Traffic Examination' &&
                session.exam_title !== 'Traffic Examination'
                  ? session.exam_title
                  : (language === 'RW' ? "Ikizamini Cy'Ubumenyi bw'Umuhanda" : language === 'FR' ? 'Examen Théorique du Code' : 'Traffic Examination')}
              </span>
            </div>

            {/* Center: Live Countdown Timer */}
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
                {formatTime(timeRemaining)}
              </span>
            </div>

            {/* Right: Sync Status, Answered Progress, Language Dropdown & Fullscreen Toggle */}
            <div className="exam-runner-controls">
              {(!isOnline || unsavedCount > 0) && (
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    padding: '3px 8px',
                    borderRadius: '999px',
                    backgroundColor: !isOnline ? '#fee2e2' : 'rgba(255, 255, 255, 0.22)',
                    color: !isOnline ? '#991b1b' : '#ffffff',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {!isOnline
                    ? (language === 'RW'
                        ? `Nta murongo • ${unsavedCount} bitarabikwa`
                        : `Offline • ${unsavedCount} unsaved`)
                    : (language === 'RW'
                        ? `Birimo kubikwa (${unsavedCount})...`
                        : `Syncing (${unsavedCount})…`)}
                </span>
              )}
              <span style={{ fontSize: '0.84rem', color: 'rgba(255, 255, 255, 0.92)', fontWeight: 600, whiteSpace: 'nowrap' }}>
                {answeredCount}/{session?.total_questions || session?.questions?.length || 20} {language === 'RW' ? 'byasubijwe' : language === 'FR' ? 'répondues' : 'answered'}
              </span>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {/* Language: locked during proctored student exam, selectable otherwise */}
              {isStudentProctored ? (
                <span
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.16)',
                    border: '1px solid rgba(255, 255, 255, 0.35)',
                    borderRadius: '6px',
                    padding: '6px 10px',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    color: '#ffffff',
                  }}
                >
                  {language === 'RW' ? 'RW' : 'ENG'}
                </span>
              ) : (
                <select
                  id="exam-runner-language-select"
                  value={language}
                  onChange={(e) => {
                    const newLang = e.target.value as 'EN' | 'RW' | 'FR';
                    setLanguage(newLang);
                    setGlobalLanguage(newLang.toLowerCase() as any);
                  }}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid rgba(255, 255, 255, 0.4)',
                    borderRadius: '6px',
                    padding: '6px 10px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    color: '#1e293b',
                    cursor: 'pointer',
                    outline: 'none',
                  }}
                >
                  <option value="RW">Kinyarwanda</option>
                  <option value="EN">English</option>
                  <option value="FR">Français</option>
                </select>
              )}

              {/* Fullscreen Toggle (disabled exit during proctored student exam) */}
              {(!isStudentProctored || !isFullscreen) && (
                <button
                  type="button"
                  onClick={() => {
                    if (!document.fullscreenElement) {
                      document.documentElement.requestFullscreen().catch(() => {});
                      setIsFullscreen(true);
                    } else if (!isStudentProctored) {
                      document.exitFullscreen().catch(() => {});
                      setIsFullscreen(false);
                    }
                  }}
                  style={{
                    background: 'rgba(255, 255, 255, 0.15)',
                    border: '1px solid rgba(255, 255, 255, 0.3)',
                    borderRadius: '6px',
                    padding: '6px',
                    color: '#ffffff',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                  title="Fullscreen"
                >
                  {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                </button>
              )}
              </div>
            </div>
          </div>
        </header>

        {/* Exam Document Body: List Mode OR One-by-One Mode (Strictly White Mode) */}
        <main
          style={{
            flex: 1,
            maxWidth: '960px',
            width: '100%',
            margin: '0 auto',
            padding: 'clamp(20px, 4vw, 36px) clamp(16px, 4vw, 24px) 80px clamp(16px, 4vw, 24px)',
            backgroundColor: '#ffffff',
            color: '#111827',
          }}
        >
          {(() => {
            const allQuestions = session?.questions || [];
            const useOneByOne = !isStudentProctored && displayMode === 'ONE_BY_ONE' && allQuestions.length > 0;
            const safeIndex = Math.min(currentQuestionIndex, Math.max(0, allQuestions.length - 1));
            const visibleQuestions = useOneByOne ? [allQuestions[safeIndex]] : allQuestions;

            return (
              <>
                {useOneByOne && (
                  <div
                    style={{
                      marginBottom: '28px',
                      paddingBottom: '18px',
                      borderBottom: '1px solid #e5e7eb',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                      <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1e293b' }}>
                        {language === 'RW'
                          ? `Ikibazo ${safeIndex + 1} kuri ${allQuestions.length}`
                          : language === 'FR'
                          ? `Question ${safeIndex + 1} sur ${allQuestions.length}`
                          : `Question ${safeIndex + 1} of ${allQuestions.length}`}
                      </span>
                      <span style={{ fontSize: '0.82rem', color: '#475569', fontWeight: 600 }}>
                        {answeredCount} / {allQuestions.length}{' '}
                        {language === 'RW' ? 'byasubijwe' : language === 'FR' ? 'répondues' : 'answered'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {allQuestions.map((item, qIdx) => {
                        const itemSeq = item.sequence_number || qIdx + 1;
                        const isCurrent = qIdx === safeIndex;
                        const isAnswered = Boolean(selectedAnswers[itemSeq]);
                        return (
                          <button
                            key={itemSeq}
                            type="button"
                            onClick={() => setCurrentQuestionIndex(qIdx)}
                            style={{
                              width: '34px',
                              height: '34px',
                              borderRadius: '8px',
                              fontSize: '0.82rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              border: isCurrent
                                ? '2px solid #0284c7'
                                : isAnswered
                                ? '1px solid #86efac'
                                : '1px solid #cbd5e1',
                              backgroundColor: isCurrent
                                ? '#0284c7'
                                : isAnswered
                                ? '#dcfce7'
                                : '#ffffff',
                              color: isCurrent
                                ? '#ffffff'
                                : isAnswered
                                ? '#166534'
                                : '#334155',
                              transition: 'all 0.15s ease',
                            }}
                          >
                            {itemSeq}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                  {visibleQuestions.map((q, idx) => {
                    const seq = q.sequence_number || (useOneByOne ? safeIndex + 1 : idx + 1);
                    const selectedOpt = selectedAnswers[seq];

                    return (
                      <div
                        key={seq}
                        id={`question-${seq}`}
                        style={{
                          paddingBottom: useOneByOne ? '16px' : '28px',
                          borderBottom: useOneByOne ? 'none' : '1px solid #f3f4f6',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '12px',
                        }}
                      >
                        {/* QUESTION HEADER (Bolded) */}
                        <div
                          style={{
                            fontSize: 'clamp(0.98rem, 2.5vw, 1.08rem)',
                            fontWeight: 800,
                            color: '#111827',
                            lineHeight: 1.5,
                            overflowWrap: 'anywhere',
                          }}
                        >
                          <span style={{ marginRight: '8px' }}>{seq}.</span>
                          <span>{getQuestionText(q)}</span>
                        </div>

                        {/* Question Image (Traffic diagram / sign if present) */}
                        {q.image && (
                          <div className="exam-runner-question-indent" style={{ marginTop: '4px', marginBottom: '4px' }}>
                            <img
                              src={q.image}
                              alt={`Question ${seq} diagram`}
                              style={{
                                maxHeight: '220px',
                                maxWidth: '100%',
                                width: 'auto',
                                height: 'auto',
                                objectFit: 'contain',
                                borderRadius: '6px',
                                border: '1px solid #e5e7eb',
                                backgroundColor: '#ffffff',
                              }}
                            />
                          </div>
                        )}

                        {/* ANSWERS (Indented under the question on desktop, full width on mobile) */}
                        <div
                          className="exam-runner-question-indent"
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                          }}
                        >
                          {(['A', 'B', 'C', 'D'] as const).map((optKey) => {
                            const optLower = optKey.toLowerCase() as 'a' | 'b' | 'c' | 'd';
                            const optText = getOptionText(q, optLower);
                            if (!optText) return null;

                            const isSelected = selectedOpt === optKey;

                            return (
                              <label
                                key={optKey}
                                className="exam-runner-option"
                                style={{
                                  color: isSelected ? '#0369a1' : '#374151',
                                  border: isSelected ? '1px solid #7dd3fc' : '1px solid #e5e7eb',
                                  backgroundColor: isSelected ? '#f0f9ff' : '#ffffff',
                                }}
                              >
                                <input
                                  type="radio"
                                  name={`q-${seq}`}
                                  checked={isSelected}
                                  onChange={() => handleSelectOption(seq, optKey)}
                                  style={{
                                    accentColor: '#0284c7',
                                    width: '18px',
                                    height: '18px',
                                    cursor: 'pointer',
                                    flexShrink: 0,
                                    marginTop: '3px',
                                  }}
                                />
                                <span style={{ fontWeight: 700, minWidth: '20px', flexShrink: 0 }}>{optKey}.</span>
                                <span style={{ flex: 1, minWidth: 0 }}>{optText}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {useOneByOne && (
                  <div
                    className="exam-runner-nav-actions"
                    style={{
                      marginTop: '24px',
                      paddingTop: '20px',
                      borderTop: '1px solid #e5e7eb',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '12px',
                    }}
                  >
                    <button
                      type="button"
                      disabled={safeIndex === 0}
                      onClick={() => setCurrentQuestionIndex((i) => Math.max(0, i - 1))}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '10px 18px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        backgroundColor: safeIndex === 0 ? '#f8fafc' : '#ffffff',
                        color: safeIndex === 0 ? '#94a3b8' : '#0f172a',
                        fontSize: '0.9rem',
                        fontWeight: 600,
                        cursor: safeIndex === 0 ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <ChevronLeft size={16} />
                      <span>{language === 'RW' ? 'Ikibanza' : language === 'FR' ? 'Précédent' : 'Previous'}</span>
                    </button>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      {safeIndex < allQuestions.length - 1 ? (
                        <button
                          type="button"
                          onClick={() => setCurrentQuestionIndex((i) => Math.min(allQuestions.length - 1, i + 1))}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '10px 22px',
                            borderRadius: '8px',
                            border: 'none',
                            backgroundColor: '#0284c7',
                            color: '#ffffff',
                            fontSize: '0.9rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          <span>{language === 'RW' ? 'Ikibazo Gikurikira' : language === 'FR' ? 'Suivant' : 'Next'}</span>
                          <ChevronRight size={16} />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowSubmitConfirm(true)}
                          style={{
                            backgroundColor: '#10b981',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '8px',
                            padding: '10px 24px',
                            fontSize: '0.95rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            boxShadow: '0 2px 8px rgba(16, 185, 129, 0.25)',
                          }}
                        >
                          <CheckCircle2 size={18} />
                          <span>
                            {language === 'RW'
                              ? 'Tanga Ikizamini'
                              : language === 'FR'
                              ? 'Soumettre l\'examen'
                              : 'Submit Exam'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Bottom Final Submit CTA for List Mode */}
                {!useOneByOne && (
                  <div
                    style={{
                      marginTop: '40px',
                      paddingTop: '28px',
                      borderTop: '2px solid #e5e7eb',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '14px',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: '0.92rem', color: '#475569' }}>
                      {language === 'RW'
                        ? `Wamaze gusubiza ibibazo ${answeredCount} kuri ${session?.total_questions || 20}.`
                        : language === 'FR'
                        ? `Vous avez répondu à ${answeredCount} questions sur ${session?.total_questions || 20}.`
                        : `You have answered ${answeredCount} of ${session?.total_questions || 20} questions.`}
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowSubmitConfirm(true)}
                      style={{
                        backgroundColor: '#10b981',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '8px',
                        padding: '12px 32px',
                        fontSize: '1rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        boxShadow: '0 2px 8px rgba(16, 185, 129, 0.25)',
                      }}
                    >
                      <CheckCircle2 size={18} />
                      <span>
                        {language === 'RW'
                          ? 'Tanga Ikizamini'
                          : language === 'FR'
                          ? 'Soumettre l\'examen'
                          : 'Submit Exam'}
                      </span>
                    </button>
                  </div>
                )}
              </>
            );
          })()}
        </main>

        {/* Proctoring PIP Feed + Hidden Screen Capture Video (student proctored exams only) */}
        {isStudentProctored && (
          <>
            <video ref={screenVideoRef} autoPlay playsInline muted style={{ display: 'none' }} />
            <div
              className="exam-runner-pip"
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                boxShadow: '0 4px 14px rgba(0,0,0,0.1)',
                overflow: 'hidden',
                zIndex: 50,
                padding: '8px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#10b981' }} />
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#374151' }}>
                    {language === 'RW' ? 'Ubugenzuzi burakora' : language === 'FR' ? 'Surveillance active' : 'Proctoring Active'}
                  </span>
                </div>
                {typeof session?.violation_count === 'number' && session.violation_count > 0 && (
                  <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#dc2626' }}>
                    {session.violation_count}
                  </span>
                )}
              </div>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{ width: '100%', height: '110px', objectFit: 'cover', borderRadius: '6px', backgroundColor: '#0f172a' }}
              />
            </div>

            {/* Blocking Proctoring Lockdown Overlay (Fullscreen exit or Screen share stopped) */}
            {(!isFullscreen || screenShareLost) && (
              <div
                style={{
                  position: 'fixed',
                  inset: 0,
                  backgroundColor: 'rgba(15, 23, 42, 0.92)',
                  backdropFilter: 'blur(8px)',
                  zIndex: 90,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '20px',
                }}
              >
                <div
                  style={{
                    maxWidth: '440px',
                    width: '100%',
                    backgroundColor: '#ffffff',
                    color: '#0f172a',
                    borderRadius: '16px',
                    padding: '28px',
                    textAlign: 'center',
                    boxShadow: '0 20px 40px rgba(0,0,0,0.35)',
                  }}
                >
                  <div
                    style={{
                      width: '52px',
                      height: '52px',
                      borderRadius: '50%',
                      backgroundColor: '#fef2f2',
                      color: '#dc2626',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 14px auto',
                    }}
                  >
                    <Lock size={24} />
                  </div>
                  <h3 style={{ margin: '0 0 8px 0', fontSize: '1.15rem', fontWeight: 800 }}>
                    {screenShareLost ? t('examLifecycle.proctoring.screenRequiredTitle') : t('examLifecycle.proctoring.fullscreenRequiredTitle')}
                  </h3>
                  <p style={{ margin: '0 0 20px 0', fontSize: '0.88rem', color: '#475569', lineHeight: 1.5 }}>
                    {screenShareLost
                      ? t('examLifecycle.proctoring.screenRequiredDesc')
                      : t('examLifecycle.proctoring.fullscreenRequiredDesc')}
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {screenShareLost && (
                      <button
                        type="button"
                        onClick={startScreenShare}
                        style={{
                          backgroundColor: '#0055a5',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '11px 18px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {t('examLifecycle.proctoring.reenableScreenBtn')}
                      </button>
                    )}
                    {!isFullscreen && (
                      <button
                        type="button"
                        onClick={() => {
                          document.documentElement
                            .requestFullscreen()
                            .then(() => setIsFullscreen(true))
                            .catch(() => {});
                        }}
                        style={{
                          backgroundColor: '#0f172a',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '11px 18px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {t('examLifecycle.proctoring.returnFullscreenBtn')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Submit Confirmation Modal (White Mode) */}
        {showSubmitConfirm && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.45)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 100,
              padding: '20px',
            }}
          >
            <div
              style={{
                maxWidth: '480px',
                width: '100%',
                backgroundColor: '#ffffff',
                border: '1px solid #e5e7eb',
                borderRadius: '16px',
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
                color: '#111827',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    backgroundColor: '#dcfce7',
                    color: '#15803d',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <FileCheck size={22} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, color: '#111827' }}>
                    {language === 'RW' ? 'Kwemeza Gutanga Ikizamini' : 'Confirm Exam Submission'}
                  </h3>
                  <div style={{ fontSize: '0.82rem', color: '#6b7280' }}>
                    {timeRemaining > 0
                      ? (language === 'RW' ? `Igihe gisigaye: ${formatTime(timeRemaining)}` : `${formatTime(timeRemaining)} remaining on timer`)
                      : (language === 'RW' ? 'Igihe cyarangiye' : 'Time expired')}
                  </div>
                </div>
              </div>

              <div
                style={{
                  backgroundColor: '#f9fafb',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  fontSize: '0.88rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6b7280' }}>{language === 'RW' ? 'Ibibazo Byose:' : 'Total Questions:'}</span>
                  <span style={{ fontWeight: 700, color: '#111827' }}>{session?.total_questions || 20}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6b7280' }}>{language === 'RW' ? 'Ibyasubijwe:' : 'Answered:'}</span>
                  <span style={{ fontWeight: 700, color: '#15803d' }}>{answeredCount}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6b7280' }}>{language === 'RW' ? 'Ibitarasubizwa:' : 'Unanswered:'}</span>
                  <span style={{ fontWeight: 700, color: answeredCount < (session?.total_questions || 20) ? '#dc2626' : '#15803d' }}>
                    {(session?.total_questions || 20) - answeredCount}
                  </span>
                </div>
              </div>

              <p style={{ fontSize: '0.82rem', color: '#6b7280', margin: 0 }}>
                {language === 'RW'
                  ? 'Iyo umaze gutanga ikizamini, amanota ahita abara ako kanya kandi ntiwabihindura.'
                  : 'Once submitted, your answers will be automatically graded and cannot be modified.'}
              </p>

              <div
                className="exam-runner-submit-modal-actions"
                style={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: '10px', marginTop: '6px' }}
              >
                <button
                  type="button"
                  onClick={() => setShowSubmitConfirm(false)}
                  disabled={isSubmitting}
                  style={{
                    backgroundColor: '#f3f4f6',
                    color: '#374151',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    padding: '8px 16px',
                    fontSize: '0.88rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {language === 'RW' ? 'Komeza Ikizamini' : 'Continue Test'}
                </button>
                <button
                  type="button"
                  onClick={performSubmit}
                  disabled={isSubmitting}
                  style={{
                    backgroundColor: '#10b981',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '8px 18px',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {isSubmitting
                    ? (language === 'RW' ? 'Gukosora...' : 'Grading Answers...')
                    : (language === 'RW' ? 'Tanga Ikizamini Ubu' : 'Submit Now')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Graded Exam Score Popup Modal */}
        {renderScoreModal()}
      </div>
    );
  }

  // ────────────────────────────────────────────────────────────────────────────
  // Graded Result Modal with Celebration Confetti
  // ────────────────────────────────────────────────────────────────────────────
  function renderScoreModal() {
    if (!showScoreModal || !session) return null;

    if (session.results_available === false) {
      return (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9990,
            padding: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              maxWidth: '460px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: 'clamp(22px, 5vw, 36px) clamp(18px, 4vw, 28px)',
              textAlign: 'center',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              position: 'relative',
              zIndex: 10000,
              border: '2px solid #0284c7',
              color: '#111827',
            }}
          >
            <div
              style={{
                width: '72px',
                height: '72px',
                borderRadius: '50%',
                margin: '0 auto 18px auto',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#e0f2fe',
                color: '#0284c7',
              }}
            >
              <ShieldCheck size={38} />
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 10px 0', color: '#0f172a' }}>
              {t('examLifecycle.proctoring.submittedReviewTitle')}
            </h2>
            <p style={{ margin: '0 0 24px 0', fontSize: '0.92rem', color: '#475569', lineHeight: 1.55 }}>
              {t('examLifecycle.proctoring.submittedReviewDesc')}
            </p>
            <button
              type="button"
              onClick={() => {
                setShowScoreModal(false);
                if (onClose) onClose(session);
                else window.location.href = '/dashboard';
              }}
              style={{
                backgroundColor: '#0284c7',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                padding: '13px 20px',
                fontSize: '0.95rem',
                fontWeight: 700,
                cursor: 'pointer',
                width: '100%',
              }}
            >
              {language === 'FR' ? 'Retourner à la page' : t('examLifecycle.scoreModal.returnToDashboard')}
            </button>
          </div>
        </div>
      );
    }

    const score = session.score ?? 0;
    const totalQuestions = session.total_questions || session.questions?.length || 20;
    const isPassed = session.passed ?? (score >= (session.passing_score ?? 12));
    const percentage = Math.round((score / totalQuestions) * 100);

    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.65)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9990,
          padding: '20px',
        }}
      >
        {isPassed && <ConfettiCanvas />}

        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            maxWidth: '460px',
            width: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: 'clamp(22px, 5vw, 36px) clamp(18px, 4vw, 28px)',
            textAlign: 'center',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            position: 'relative',
            zIndex: 10000,
            border: isPassed ? '2px solid #10b981' : '2px solid #ef4444',
            color: '#111827',
          }}
        >
          {/* Header Icon Badge */}
          <div
            style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              margin: '0 auto 18px auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: isPassed ? '#d1fae5' : '#fee2e2',
              color: isPassed ? '#059669' : '#dc2626',
              boxShadow: isPassed
                ? '0 10px 25px -5px rgba(16, 185, 129, 0.35)'
                : '0 10px 25px -5px rgba(239, 68, 68, 0.35)',
            }}
          >
            {isPassed ? <Award size={44} /> : <XCircle size={44} />}
          </div>

          {/* Title: 'Congratulations!' / 'Urakoze Cyane!' if passed, or 'Failed' / 'Ntabwo Watsinze' */}
          <h2
            style={{
              fontSize: 'clamp(1.5rem, 5vw, 2rem)',
              fontWeight: 900,
              margin: isPassed ? '0 0 8px 0' : '0 0 24px 0',
              color: isPassed ? '#059669' : '#dc2626',
              letterSpacing: '-0.02em',
            }}
          >
            {isPassed
              ? (language === 'FR' ? 'Félicitations !' : t('examLifecycle.scoreModal.congratulationsTitle'))
              : (language === 'FR' ? 'Échoué' : t('examLifecycle.scoreModal.failedTitle'))}
          </h2>

          {isPassed && (
            <p
              style={{
                margin: '0 0 24px 0',
                fontSize: '0.95rem',
                color: '#4b5563',
                lineHeight: 1.5,
              }}
            >
              {language === 'FR'
                ? "Vous avez réussi l'examen du code de la route !"
                : t('examLifecycle.scoreModal.passedSubtitle')}
            </p>
          )}

          {/* Score breakdown card */}
          <div
            style={{
              backgroundColor: '#f9fafb',
              border: '1px solid #e5e7eb',
              borderRadius: '14px',
              padding: isPassed ? '20px' : '28px 20px',
              marginBottom: '26px',
            }}
          >
            {isPassed && (
              <div
                style={{
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: '#6b7280',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  marginBottom: '8px',
                }}
              >
                {language === 'FR' ? 'Votre Score' : t('examLifecycle.scoreModal.yourExamScore')}
              </div>
            )}

            <div
              style={{
                fontSize: 'clamp(2.2rem, 8vw, 2.8rem)',
                fontWeight: 900,
                color: '#111827',
                lineHeight: 1,
                marginBottom: isPassed ? '8px' : 0,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {score}{' '}
              <span style={{ fontSize: '1.25rem', fontWeight: 600, color: '#6b7280' }}>
                / {totalQuestions}
              </span>
            </div>

            {isPassed && (
              <>
                <div
                  style={{
                    fontSize: '1.1rem',
                    fontWeight: 800,
                    color: '#059669',
                    marginBottom: '14px',
                  }}
                >
                  {percentage}%
                </div>

                {/* Status pill */}
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 16px',
                    borderRadius: '999px',
                    fontSize: '0.85rem',
                    fontWeight: 800,
                    letterSpacing: '0.04em',
                    backgroundColor: '#d1fae5',
                    color: '#065f46',
                    border: '1px solid #a7f3d0',
                  }}
                >
                  <CheckCircle2 size={16} />
                  <span>{language === 'FR' ? 'RÉUSSI' : t('examLifecycle.scoreModal.passedStatus')}</span>
                </div>
              </>
            )}
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              type="button"
              onClick={() => {
                setShowScoreModal(false);
                if (onClose) {
                  onClose(session);
                } else {
                  const candidatePhone =
                    session?.candidate_phone ||
                    localStorage.getItem('sifo_last_candidate_phone') ||
                    '';
                  if (candidatePhone) {
                    try {
                      localStorage.setItem('sifo_last_candidate_phone', candidatePhone);
                    } catch {}
                  }
                  window.location.href = '/practice-exams';
                }
              }}
              style={{
                backgroundColor: '#0284c7',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                padding: '13px 20px',
                fontSize: '0.95rem',
                fontWeight: 700,
                cursor: 'pointer',
                width: '100%',
                boxShadow: '0 4px 12px rgba(2, 132, 199, 0.25)',
              }}
            >
              {language === 'FR' ? 'Retourner à la page' : t('examLifecycle.scoreModal.returnToDashboard')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════════
  // RENDER 3: GRADED RESULTS & COMPREHENSIVE THEORY RATIONALE REVIEW
  // ════════════════════════════════════════════════════════════════════════════
  if (step === 'RESULTS') {
    const resultsPending = session?.results_available === false;
    const score = session?.score ?? 0;
    const passed = session?.passed ?? (score >= (session?.passing_score || 12));
    const totalQ = session?.total_questions || 20;

    return (
      <div
        style={{
          minHeight: '100vh',
          background: 'radial-gradient(ellipse at top, #0f172a 0%, #030712 100%)',
          color: '#f8fafc',
          padding: 'clamp(20px, 4vw, 40px) clamp(12px, 3vw, 20px)',
        }}
      >
        {/* Graded Exam Score Popup Modal */}
        {renderScoreModal()}
        <div style={{ maxWidth: '960px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'clamp(18px, 3vw, 28px)' }}>
          {/* Top Banner */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.75)',
              backdropFilter: 'blur(16px)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: 'clamp(16px, 3vw, 24px)',
              padding: 'clamp(20px, 4vw, 32px)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: '16px',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: resultsPending
                  ? 'rgba(3, 116, 181, 0.2)'
                  : passed
                  ? 'rgba(16, 185, 129, 0.2)'
                  : 'rgba(239, 68, 68, 0.2)',
                color: resultsPending ? '#38bdf8' : passed ? '#10b981' : '#ef4444',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {resultsPending ? <ShieldCheck size={36} /> : <Award size={36} />}
            </div>

            {resultsPending ? (
              <div>
                <div
                  style={{
                    display: 'inline-block',
                    background: 'rgba(3, 116, 181, 0.15)',
                    color: '#38bdf8',
                    padding: '4px 14px',
                    borderRadius: '999px',
                    fontSize: '0.8rem',
                    fontWeight: 800,
                    marginBottom: '10px',
                  }}
                >
                  {session?.status?.replace(/_/g, ' ') || 'UNDER REVIEW'}
                </div>
                <h1 style={{ fontSize: '1.85rem', fontWeight: 800, margin: '0 0 8px 0', color: '#ffffff' }}>
                  {t('examLifecycle.proctoring.examSubmittedTitle')}
                </h1>
                <p style={{ color: '#94a3b8', fontSize: '0.92rem', margin: 0, maxWidth: '600px' }}>
                  {t('examLifecycle.proctoring.submittedReviewDesc')}
                </p>
              </div>
            ) : (
              <div>
                <div
                  style={{
                    display: 'inline-block',
                    background: passed ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                    color: passed ? '#10b981' : '#ef4444',
                    padding: '4px 14px',
                    borderRadius: '999px',
                    fontSize: '0.8rem',
                    fontWeight: 800,
                    marginBottom: '10px',
                  }}
                >
                  {passed
                    ? (language === 'FR' ? 'EXAMEN RÉUSSI' : t('examLifecycle.results.examPassedBadge'))
                    : (language === 'FR' ? 'EXAMEN ÉCHOUÉ' : t('examLifecycle.results.examNotClearedBadge'))}
                </div>
                <h1 style={{ fontSize: 'clamp(1.35rem, 4.5vw, 2rem)', fontWeight: 800, margin: '0 0 8px 0', color: '#ffffff' }}>
                  {language === 'FR' ? 'Votre Note :' : `${t('examLifecycle.results.yourScore')}:`} {score} / {totalQ} ({Math.round((score / totalQ) * 100)}%)
                </h1>
                <p style={{ color: '#94a3b8', fontSize: '0.92rem', margin: 0, maxWidth: '600px' }}>
                  {language === 'FR'
                    ? `Note de passage : ${session?.passing_score || 12} / 20 points. Noté automatiquement.`
                    : t('examLifecycle.results.passingThreshold', { threshold: session?.passing_score || 12 })}
                </p>
              </div>
            )}

            {/* Student Stage Banner */}
            {session?.track === 'STUDENT' ? (
              <div
                style={{
                  background: 'rgba(3, 116, 181, 0.12)',
                  border: '1px solid rgba(3, 116, 181, 0.25)',
                  borderRadius: '12px',
                  padding: '12px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  fontSize: '0.85rem',
                  color: '#38bdf8',
                }}
              >
                <ShieldCheck size={20} />
                <span>
                  {t('examLifecycle.results.studentReviewNotice')}
                </span>
              </div>
            ) : (
              <div
                style={{
                  background: 'rgba(16, 185, 129, 0.12)',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                  borderRadius: '12px',
                  padding: '12px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  fontSize: '0.85rem',
                  color: '#10b981',
                }}
              >
                <CheckCircle2 size={20} />
                <span>
                  {language === 'FR'
                    ? 'Examen de pratique terminé ! Les explications officielles sont publiées ci-dessous.'
                    : t('examLifecycle.results.practiceCompletedNotice')}
                </span>
              </div>
            )}

            <div style={{ display: 'flex', gap: '14px', marginTop: '8px' }}>
              <button
                onClick={() => {
                  if (onClose) {
                    onClose(session);
                  } else {
                    const candidatePhone =
                      session?.candidate_phone ||
                      localStorage.getItem('sifo_last_candidate_phone') ||
                      '';
                    if (candidatePhone) {
                      try {
                        localStorage.setItem('sifo_last_candidate_phone', candidatePhone);
                      } catch {}
                    }
                    window.location.href = '/practice-exams';
                  }
                }}
                className="btn btn-primary btn-md"
              >
                {language === 'FR' ? 'Retourner à la page' : t('examLifecycle.results.returnToDashboardBtn')}
              </button>
            </div>
          </div>

          {/* Detailed Question Review Header */}
          {!resultsPending && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800, margin: '0 0 4px 0', color: '#ffffff' }}>
                {language === 'FR' ? 'Révision des Questions et Explications' : t('examLifecycle.results.questionReviewTitle')}
              </h2>
              <div style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
                {language === 'FR'
                  ? 'Examinez vos choix par rapport aux clés officielles de la police.'
                  : t('examLifecycle.results.questionReviewSubtitle')}
              </div>
            </div>

            {/* Language switch */}
            <div
              style={{
                display: 'flex',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '8px',
                overflow: 'hidden',
              }}
            >
              {(['EN', 'RW', 'FR'] as const).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setLanguage(lang)}
                  style={{
                    border: 'none',
                    background: language === lang ? '#0374b5' : 'transparent',
                    color: language === lang ? '#ffffff' : '#94a3b8',
                    padding: '5px 12px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          {/* List of All 20 Questions with Explanations */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {(session?.questions || []).map((q) => {
              const selected = q.selected_option?.trim().toUpperCase();
              const correct = q.correct_option?.trim().toUpperCase();
              const isCorrect = selected === correct && Boolean(selected);

              return (
                <div
                  key={q.sequence_number}
                  style={{
                    background: 'rgba(15, 23, 42, 0.65)',
                    border: isCorrect
                      ? '1px solid rgba(16, 185, 129, 0.3)'
                      : '1px solid rgba(239, 68, 68, 0.3)',
                    borderRadius: '18px',
                    padding: 'clamp(16px, 4vw, 24px)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                  }}
                >
                  {/* Question Title & Tag */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px 12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <span
                        style={{
                          background: isCorrect ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                          color: isCorrect ? '#10b981' : '#ef4444',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                        }}
                      >
                        {isCorrect
                          ? t('examLifecycle.results.questionBadgeCorrect', { num: q.sequence_number })
                          : t('examLifecycle.results.questionBadgeIncorrect', { num: q.sequence_number })}
                      </span>
                      <span
                        style={{
                          background: 'rgba(255, 255, 255, 0.05)',
                          color: '#94a3b8',
                          padding: '4px 8px',
                          borderRadius: '6px',
                          fontSize: '0.75rem',
                        }}
                      >
                        {`${t('examLifecycle.results.domainLabel')}: ${q.domain}`}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
                      {`${t('examLifecycle.results.yourAnswerLabel')}: `}
                      <strong style={{ color: isCorrect ? '#10b981' : '#ef4444' }}>
                        {selected || t('examLifecycle.results.noneSelected')}
                      </strong>{' '}
                      | {`${t('examLifecycle.results.correctLabel')}: `}
                      <strong style={{ color: '#10b981' }}>{correct}</strong>
                    </div>
                  </div>

                  {/* Question Image */}
                  {q.image && (
                    <div
                      style={{
                        maxHeight: '220px',
                        overflow: 'hidden',
                        borderRadius: '10px',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        background: '#020617',
                        display: 'flex',
                        justifyContent: 'center',
                      }}
                    >
                      <img src={q.image} alt="Traffic sign" style={{ maxHeight: '220px', maxWidth: '100%', objectFit: 'contain' }} />
                    </div>
                  )}

                  {/* Question Text */}
                  <h3 style={{ fontSize: 'clamp(0.96rem, 2.5vw, 1.05rem)', fontWeight: 700, margin: 0, color: '#f8fafc', lineHeight: '1.45', overflowWrap: 'anywhere' }}>
                    {getQuestionText(q)}
                  </h3>

                  {/* Options List */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))', gap: '10px' }}>
                    {(['A', 'B', 'C', 'D'] as const).map((optKey) => {
                      const optText = getOptionText(q, optKey.toLowerCase() as any);
                      if (!optText) return null;

                      const isThisSelected = selected === optKey;
                      const isThisCorrect = correct === optKey;

                      let optBg = 'rgba(255, 255, 255, 0.03)';
                      let optBorder = 'rgba(255, 255, 255, 0.06)';
                      let optColor = '#cbd5e1';

                      if (isThisCorrect) {
                        optBg = 'rgba(16, 185, 129, 0.15)';
                        optBorder = '#10b981';
                        optColor = '#ffffff';
                      } else if (isThisSelected && !isThisCorrect) {
                        optBg = 'rgba(239, 68, 68, 0.15)';
                        optBorder = '#ef4444';
                        optColor = '#ffffff';
                      }

                      return (
                        <div
                          key={optKey}
                          style={{
                            background: optBg,
                            border: `1px solid ${optBorder}`,
                            borderRadius: '10px',
                            padding: '10px 14px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            fontSize: '0.88rem',
                            color: optColor,
                          }}
                        >
                          <strong style={{ minWidth: '20px' }}>{optKey}.</strong>
                          <span>{optText}</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Official Explanation / Theory Rationale */}
                  <div
                    style={{
                      background: 'rgba(3, 116, 181, 0.08)',
                      border: '1px solid rgba(3, 116, 181, 0.2)',
                      borderRadius: '12px',
                      padding: '14px 18px',
                      fontSize: '0.88rem',
                      lineHeight: '1.5',
                      color: '#e2e8f0',
                    }}
                  >
                    <div style={{ fontWeight: 700, color: '#38bdf8', marginBottom: '4px', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      {t('examLifecycle.results.explanationTitle')}
                    </div>
                    {getExplanationText(q)}
                  </div>
                </div>
              );
            })}
          </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return null;
};
