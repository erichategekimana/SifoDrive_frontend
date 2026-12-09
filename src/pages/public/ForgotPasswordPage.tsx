import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Phone,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { AuthService } from '../../core/services/AuthService';
import { useToast } from '../../context/ToastContext';
import { useTranslation } from '../../context/I18nContext';
import { useTheme } from '../../context/ThemeContext';
import { Navbar } from '../../components/layout/Navbar';
import {
  AuthStripeBackground,
  AuthBrandWordmark,
  getAuthGlassCardStyle,
} from '../../components/layout/AuthStripeBackground';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { AppError } from '../../core/errors/AppError';

type ResetStep = 1 | 2 | 3;

function normalizeRwandaPhone(raw: string): string {
  const compact = raw.replace(/[\s\-()]/g, '').trim();
  if (compact.startsWith('07')) return `+250${compact.slice(1)}`;
  if (compact.startsWith('7') && compact.length === 9) return `+250${compact}`;
  if (compact.startsWith('250')) return `+${compact}`;
  return compact;
}

export const ForgotPasswordPage: React.FC = () => {
  const { success, error } = useToast();
  const { t } = useTranslation();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const navigate = useNavigate();
  const authService = AuthService.getInstance();

  const [step, setStep] = useState<ResetStep>(1);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [normalizedPhone, setNormalizedPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanPhone = normalizeRwandaPhone(phoneNumber);
    if (!cleanPhone) {
      setErrorMessage(`${t('auth.phoneNumber')} ${t('common.required')}`);
      return;
    }

    setIsLoading(true);
    try {
      const res = await authService.requestPasswordReset(cleanPhone);
      setNormalizedPhone(res?.phone_number || cleanPhone);
      setOtpCode('');
      setResendCooldown(45);
      setStep(2);
      success(t('auth.forgotPassword.otpSentSuccess'));
    } catch (err: any) {
      const msg = err instanceof AppError ? err.getFriendlyMessage() : err.message || t('common.errorOccurred');
      setErrorMessage(msg);
      error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || !normalizedPhone) return;
    setErrorMessage(null);
    setIsLoading(true);
    try {
      await authService.requestPasswordReset(normalizedPhone);
      setResendCooldown(45);
      success(t('auth.forgotPassword.otpSentSuccess'));
    } catch (err: any) {
      const msg = err instanceof AppError ? err.getFriendlyMessage() : err.message || t('common.errorOccurred');
      setErrorMessage(msg);
      error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const digits = otpCode.replace(/\D/g, '');
    if (digits.length !== 6) {
      setErrorMessage(t('auth.forgotPassword.otpInvalid'));
      return;
    }

    setIsLoading(true);
    try {
      const res = await authService.verifyPasswordResetOtp(normalizedPhone, digits);
      setResetToken(res.reset_token);
      setStep(3);
      success(t('auth.forgotPassword.otpVerifiedSuccess'));
    } catch (err: any) {
      const msg = err instanceof AppError ? err.getFriendlyMessage() : err.message || t('common.errorOccurred');
      setErrorMessage(msg);
      error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (newPassword.length < 8) {
      setErrorMessage(t('auth.forgotPassword.passwordTooShort'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage(t('auth.forgotPassword.passwordMismatch'));
      return;
    }

    setIsLoading(true);
    try {
      await authService.confirmPasswordReset(resetToken, newPassword, confirmPassword);
      success(t('auth.forgotPassword.resetSuccess'));
      navigate('/login');
    } catch (err: any) {
      const msg = err instanceof AppError ? err.getFriendlyMessage() : err.message || t('common.errorOccurred');
      setErrorMessage(msg);
      error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const stepMeta = {
    1: {
      title: t('auth.forgotPassword.step1Title'),
      subtitle: t('auth.forgotPassword.step1Subtitle'),
      icon: <Phone size={26} color="var(--primary)" />,
    },
    2: {
      title: t('auth.forgotPassword.step2Title'),
      subtitle: t('auth.forgotPassword.step2Subtitle', { phone: normalizedPhone }),
      icon: <KeyRound size={26} color="var(--primary)" />,
    },
    3: {
      title: t('auth.forgotPassword.step3Title'),
      subtitle: t('auth.forgotPassword.step3Subtitle'),
      icon: <ShieldCheck size={26} color="var(--primary)" />,
    },
  }[step];

  const steps: { num: ResetStep; label: string }[] = [
    { num: 1, label: t('auth.forgotPassword.stepPhone') },
    { num: 2, label: t('auth.forgotPassword.stepVerify') },
    { num: 3, label: t('auth.forgotPassword.stepReset') },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: 'var(--bg-base)' }}>
      <Navbar />

      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 'clamp(24px, 5vw, 40px) clamp(14px, 4vw, 24px)',
        }}
      >
        <AuthStripeBackground />
        <AuthBrandWordmark isDark={isDark} />

        <div
          className="card"
          style={{
            width: '100%',
            maxWidth: '440px',
            padding: 'clamp(20px, 4vw, 32px)',
            ...getAuthGlassCardStyle(isDark),
          }}
        >
          {/* Minimal 3-step indicator */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              marginBottom: '24px',
              paddingBottom: '16px',
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            {steps.map((s) => {
              const isDone = step > s.num;
              const isCurrent = step === s.num;
              return (
                <div
                  key={s.num}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.78rem',
                    fontWeight: isCurrent ? 700 : 500,
                    color: isCurrent || isDone ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  <span
                    style={{
                      width: '22px',
                      height: '22px',
                      borderRadius: '50%',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      background: isCurrent || isDone ? 'var(--primary)' : 'var(--bg-surface)',
                      color: isCurrent || isDone ? '#ffffff' : 'var(--text-muted)',
                      border: isCurrent || isDone ? 'none' : '1px solid var(--border-subtle)',
                      flexShrink: 0,
                    }}
                  >
                    {isDone ? <CheckCircle2 size={13} /> : s.num}
                  </span>
                  <span>{s.label}</span>
                </div>
              );
            })}
          </div>

          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <div
              style={{
                width: '54px',
                height: '54px',
                borderRadius: '50%',
                background: 'var(--primary-glow)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '14px',
              }}
            >
              {stepMeta.icon}
            </div>
            <h2>{stepMeta.title}</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginTop: '6px', lineHeight: 1.5 }}>
              {stepMeta.subtitle}
            </p>
          </div>

          {errorMessage && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '12px',
                background: 'var(--danger-bg)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--danger)',
                fontSize: '0.85rem',
                marginBottom: '20px',
              }}
            >
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* STEP 1: Ask for phone number */}
          {step === 1 && (
            <form onSubmit={handleRequestOtp} style={{ display: 'flex', flexDirection: 'column' }}>
              <Input
                label={t('auth.phoneNumber')}
                type="tel"
                placeholder={t('auth.phonePlaceholder')}
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                icon={<Phone size={18} />}
                required
                autoFocus
              />

              <Button
                type="submit"
                variant="primary"
                isLoading={isLoading}
                icon={<Send size={17} />}
                style={{ width: '100%', marginTop: '8px' }}
              >
                {t('auth.forgotPassword.sendOtpButton')}
              </Button>
            </form>
          )}

          {/* STEP 2: Verify 6-digit OTP */}
          {step === 2 && (
            <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column' }}>
              <Input
                label={t('auth.otpLabel')}
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder={t('auth.forgotPassword.otpPlaceholder')}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                icon={<KeyRound size={18} />}
                required
                autoFocus
              />

              <Button
                type="submit"
                variant="primary"
                isLoading={isLoading}
                icon={<CheckCircle2 size={17} />}
                style={{ width: '100%', marginTop: '8px' }}
              >
                {t('auth.forgotPassword.verifyOtpButton')}
              </Button>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: '14px',
                  fontSize: '0.84rem',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage(null);
                    setStep(1);
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    padding: 0,
                    fontSize: '0.84rem',
                  }}
                >
                  {t('auth.changePhone')}
                </button>

                <button
                  type="button"
                  disabled={resendCooldown > 0 || isLoading}
                  onClick={handleResendOtp}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: resendCooldown > 0 ? 'var(--text-muted)' : 'var(--primary-light)',
                    cursor: resendCooldown > 0 ? 'not-allowed' : 'pointer',
                    fontWeight: 600,
                    padding: 0,
                    fontSize: '0.84rem',
                  }}
                >
                  {resendCooldown > 0
                    ? t('auth.forgotPassword.resendIn', { seconds: String(resendCooldown) })
                    : t('auth.forgotPassword.resendOtp')}
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: New password + Confirm password */}
          {step === 3 && (
            <form onSubmit={handleConfirmReset} style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ position: 'relative' }}>
                <Input
                  label={t('auth.forgotPassword.newPasswordLabel')}
                  type={showNewPassword ? 'text' : 'password'}
                  placeholder={t('auth.forgotPassword.newPasswordPlaceholder')}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  icon={<Lock size={18} />}
                  required
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((v) => !v)}
                  aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '38px',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    padding: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <div style={{ position: 'relative' }}>
                <Input
                  label={t('auth.forgotPassword.confirmPasswordLabel')}
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder={t('auth.forgotPassword.confirmPasswordPlaceholder')}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  icon={<Lock size={18} />}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '38px',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    padding: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <Button
                type="submit"
                variant="primary"
                isLoading={isLoading}
                icon={<ShieldCheck size={17} />}
                style={{ width: '100%', marginTop: '8px' }}
              >
                {t('auth.forgotPassword.savePasswordButton')}
              </Button>
            </form>
          )}

          <div
            style={{
              marginTop: '24px',
              paddingTop: '16px',
              borderTop: '1px solid var(--border-subtle)',
              textAlign: 'center',
              fontSize: '0.85rem',
            }}
          >
            <Link
              to="/login"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                textDecoration: 'none',
              }}
            >
              <ArrowLeft size={15} />
              <span>{t('auth.forgotPassword.backToLogin')}</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
