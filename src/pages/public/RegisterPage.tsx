import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { UserPlus, Phone, Lock, User as UserIcon, KeyRound, ArrowRight, AlertCircle, RotateCcw, Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { HttpClient } from '../../core/api/HttpClient';
import { ApiEndpoints } from '../../core/api/ApiEndpoints';
import { useToast } from '../../context/ToastContext';
import { useTranslation } from '../../context/I18nContext';
import { useTheme } from '../../context/ThemeContext';
import { Navbar } from '../../components/layout/Navbar';
import { AuthStripeBackground, AuthBrandWordmark, getAuthGlassCardStyle } from '../../components/layout/AuthStripeBackground';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { AppError } from '../../core/errors/AppError';

export const RegisterPage: React.FC = () => {
  const { registerGuest, registerStudent, verifyOtp, requestOtp, isAuthenticated, user: currentUser } = useAuth();
  const isAgentUser = currentUser?.isAgent() ?? false;
  const { success, error } = useToast();
  const { t } = useTranslation();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated && !isAgentUser) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, isAgentUser, navigate]);

  const [accountType, setAccountType] = useState<'GUEST' | 'STUDENT'>('STUDENT');
  const [step, setStep] = useState<'FORM' | 'OTP'>('FORM');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!termsAccepted) {
      setErrorMessage(t('auth.termsRequired'));
      return;
    }

    if (accountType === 'STUDENT' && !privacyAccepted) {
      setErrorMessage(t('auth.privacyRequired'));
      return;
    }

    let cleanPhone = phoneNumber.replace(/[\s\-()]/g, '').trim();
    if (cleanPhone.startsWith('07')) {
      cleanPhone = `+250${cleanPhone.slice(1)}`;
    } else if (cleanPhone.startsWith('7')) {
      cleanPhone = `+250${cleanPhone}`;
    } else if (cleanPhone.startsWith('2507')) {
      cleanPhone = `+${cleanPhone}`;
    }

    setIsLoading(true);
    try {
      if (accountType === 'GUEST') {
        await registerGuest({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          phone_number: cleanPhone,
          password: password || undefined,
          terms_of_service_accepted: true,
        });
      } else {
        await registerStudent({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          phone_number: cleanPhone,
          email: email.trim() || undefined,
          password: password || undefined,
          terms_of_service_accepted: true,
          privacy_policy_accepted: true,
          national_id: undefined,
        });
      }

      setPhoneNumber(cleanPhone);
      setResendCooldown(60);
      setStep('OTP');
      success(t('auth.loginSubtitleOtp'));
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

    if (otpCode.trim().length !== 6) {
      setErrorMessage(t('auth.otpLabel'));
      return;
    }

    setIsLoading(true);
    try {
      if (isAgentUser) {
        await HttpClient.getInstance().post(
          ApiEndpoints.AUTH.OTP_VERIFY,
          { phone_number: phoneNumber, otp_code: otpCode.trim(), purpose: 'REGISTRATION' },
        );
        success(`${firstName.trim() || phoneNumber} verified & logged.`);
        setStep('FORM');
        setFirstName('');
        setLastName('');
        setPhoneNumber('');
        setPassword('');
        setEmail('');
        setOtpCode('');
        setTermsAccepted(false);
        setPrivacyAccepted(false);
      } else {
        const user = await verifyOtp(phoneNumber, otpCode.trim(), 'REGISTRATION');
        success(`${t('dashboard.greeting')} ${user.fullName}!`);
        navigate('/dashboard');
      }
    } catch (err: any) {
      const msg = err instanceof AppError ? err.getFriendlyMessage() : err.message || t('common.errorOccurred');
      setErrorMessage(msg);
      error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isLoading) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await requestOtp(phoneNumber, 'REGISTRATION');
      setResendCooldown(60);
      success(t('auth.resendSuccess') || 'A new verification code has been sent.');
    } catch (err: any) {
      const msg = err instanceof AppError ? err.getFriendlyMessage() : err.message || t('common.errorOccurred');
      setErrorMessage(msg);
      error(msg);
    } finally {
      setIsLoading(false);
    }
  };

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
            maxWidth: '520px',
            padding: 'clamp(20px, 4vw, 32px)',
            ...getAuthGlassCardStyle(isDark),
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                background: 'var(--primary-glow)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '16px',
              }}
            >
              <UserPlus size={28} color="var(--primary)" />
            </div>
            <h2>{t('auth.registerTitle')}</h2>
            {step !== 'FORM' && (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '6px' }}>
                {`${t('auth.loginSubtitleOtp')}: ${phoneNumber}`}
              </p>
            )}
          </div>

          {step === 'FORM' && (
            <div
              style={{
                display: 'flex',
                background: 'var(--bg-surface-elevated)',
                borderRadius: 'var(--radius-lg)',
                padding: '4px',
                marginBottom: '24px',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <button
                type="button"
                onClick={() => setAccountType('STUDENT')}
                style={{
                  flex: 1,
                  padding: '8px',
                  borderRadius: 'var(--radius-md)',
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  background: accountType === 'STUDENT' ? 'var(--primary)' : 'transparent',
                  color: accountType === 'STUDENT' ? '#ffffff' : 'var(--text-secondary)',
                  transition: 'all var(--transition-fast)',
                }}
              >
                {t('auth.fullStudentTab')}
              </button>
              <button
                type="button"
                onClick={() => setAccountType('GUEST')}
                style={{
                  flex: 1,
                  padding: '8px',
                  borderRadius: 'var(--radius-md)',
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  background: accountType === 'GUEST' ? 'var(--primary)' : 'transparent',
                  color: accountType === 'GUEST' ? '#ffffff' : 'var(--text-secondary)',
                  transition: 'all var(--transition-fast)',
                }}
              >
                {t('auth.guestTab')}
              </button>
            </div>
          )}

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

          {step === 'FORM' ? (
            <form onSubmit={handleRegister}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(180px, 100%), 1fr))', gap: '12px' }}>
                <Input
                  label={t('auth.firstName')}
                  placeholder="Jean"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  icon={<UserIcon size={16} />}
                  required
                />
                <Input
                  label={t('auth.lastName')}
                  placeholder="Mugisha"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  icon={<UserIcon size={16} />}
                  required
                />
              </div>

              <Input
                label={t('auth.phoneNumber')}
                type="tel"
                placeholder={t('auth.phonePlaceholder')}
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                icon={<Phone size={16} />}
                required
              />

              {accountType === 'STUDENT' && (
                <Input
                  label={t('auth.email') || 'Email (Optional)'}
                  type="email"
                  placeholder={t('auth.emailPlaceholder') || 'example@email.com'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  icon={<Mail size={16} />}
                  hint={t('auth.emailHint') || 'Optional: To receive official notifications and updates'}
                />
              )}

              <Input
                label={t('auth.password')}
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                icon={<Lock size={16} />}
                minLength={8}
                required
              />

              {/* Legal Consents */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '4px', marginBottom: '20px' }}>
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', cursor: 'pointer', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    style={{ marginTop: '3px', accentColor: 'var(--primary)' }}
                    required
                  />
                  <span>{t('auth.acceptTerms')}</span>
                </label>

                {accountType === 'STUDENT' && (
                  <label style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', cursor: 'pointer', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    <input
                      type="checkbox"
                      checked={privacyAccepted}
                      onChange={(e) => setPrivacyAccepted(e.target.checked)}
                      style={{ marginTop: '3px', accentColor: 'var(--primary)' }}
                      required
                    />
                    <span>{t('auth.acceptPrivacy')}</span>
                  </label>
                )}
              </div>

              <Button
                type="submit"
                variant="primary"
                isLoading={isLoading}
                icon={<ArrowRight size={18} />}
                style={{ width: '100%' }}
              >
                {t('auth.createAccount')}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column' }}>
              <Input
                label={t('auth.otpLabel')}
                type="text"
                placeholder="123456"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                icon={<KeyRound size={18} />}
                required
                autoFocus
                style={{ letterSpacing: '0.25em', fontSize: '1.2rem', textAlign: 'center' }}
              />

              <Button
                type="submit"
                variant="primary"
                isLoading={isLoading}
                style={{ width: '100%', marginTop: '4px' }}
              >
                {t('auth.verifyAndActivate')}
              </Button>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px 16px',
                  marginTop: '16px',
                  fontSize: '0.85rem',
                }}
              >
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resendCooldown > 0 || isLoading}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: resendCooldown > 0 ? 'var(--text-muted)' : 'var(--primary-light)',
                    cursor: resendCooldown > 0 ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontWeight: 500,
                    padding: 0,
                  }}
                >
                  <RotateCcw size={14} />
                  {resendCooldown > 0 ? `${t('auth.resendOtp')} (${resendCooldown}s)` : t('auth.resendOtp')}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStep('FORM');
                    setOtpCode('');
                    setErrorMessage(null);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    padding: 0,
                  }}
                >
                  {t('auth.changePhone')}
                </button>
              </div>
            </form>
          )}

          <div
            style={{
              marginTop: '24px',
              paddingTop: '16px',
              borderTop: '1px solid var(--border-subtle)',
              textAlign: 'center',
              fontSize: '0.85rem',
              color: 'var(--text-secondary)',
            }}
          >
            {t('auth.haveAccount')}{' '}
            <Link to="/login" style={{ fontWeight: 600, color: 'var(--primary-light)' }}>
              {t('nav.login')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
