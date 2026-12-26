import React, { useState, useEffect, useRef } from 'react';
import {
  User as UserIcon,
  Settings as SettingsIcon,
  ShieldCheck,
  Save,
  CheckCircle2,
  Key,
  Smartphone,
  Edit3,
  Trash2,
  X,
  AlertCircle,
  Camera,
  Upload,
  LogOut,
  Monitor,
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useTranslation } from '../../context/I18nContext';
import { AuthService } from '../../core/services/AuthService';

type AccountTab = 'profile' | 'security' | 'settings';

function parseUserAgent(ua: string): { label: string; isMobile: boolean } {
  const s = (ua || '').trim();
  if (!s) return { label: 'Unknown Device', isMobile: false };

  let browser = 'Browser';
  if (/Edg\//i.test(s)) browser = 'Edge';
  else if (/OPR\/|Opera/i.test(s)) browser = 'Opera';
  else if (/Chrome\//i.test(s) && !/Chromium/i.test(s)) browser = 'Chrome';
  else if (/Firefox\//i.test(s)) browser = 'Firefox';
  else if (/Safari\//i.test(s) && !/Chrome/i.test(s)) browser = 'Safari';

  let os = 'Device';
  let isMobile = false;
  if (/Android/i.test(s)) {
    os = 'Android';
    isMobile = true;
  } else if (/iPhone|iPad|iPod/i.test(s)) {
    os = 'iOS';
    isMobile = true;
  } else if (/Windows/i.test(s)) {
    os = 'Windows';
  } else if (/Mac OS X|Macintosh/i.test(s)) {
    os = 'macOS';
  } else if (/Linux/i.test(s)) {
    os = 'Linux';
  }

  return { label: `${browser} · ${os}`, isMobile };
}

export const AccountView: React.FC = () => {
  const { user, updateProfile, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { language, setLanguage } = useTranslation();
  const authService = AuthService.getInstance();

  const isRw = language === 'rw';
  const isDark = theme === 'dark';

  const [activeTab, setActiveTab] = useState<AccountTab>('profile');
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.profilePhoto]);

  // --- PROFILE STATE ---
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [selectedPhotoFile, setSelectedPhotoFile] = useState<File | null>(null);
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);
  const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- SECURITY STATE ---
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordNotice, setPasswordNotice] = useState<{ text: string; isError: boolean } | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false);

  const [twoFactorEnabled, setTwoFactorEnabled] = useState<boolean>(user?.twoFactorEnabled ?? false);
  const [twoFactorMethod, setTwoFactorMethod] = useState<'phone' | 'email'>(user?.twoFactorMethod ?? 'phone');
  const [twoFactorNotice, setTwoFactorNotice] = useState<string | null>(null);
  const [isSaving2FA, setIsSaving2FA] = useState(false);

  const [activeSessions, setActiveSessions] = useState<
    Array<{ id: string; ip_address: string; user_agent: string; last_active: string | null; is_current: boolean }>
  >([]);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);

  // --- SETTINGS STATE ---
  const [notifPrefs, setNotifPrefs] = useState({
    sms_enabled: true,
    email_enabled: false,
    exam_alerts: true,
    booking_alerts: true,
    promo_alerts: false,
  });
  const [notifSaving, setNotifSaving] = useState(false);
  const [notifSuccess, setNotifSuccess] = useState(false);
  const [showHiddenTheme, setShowHiddenTheme] = useState<boolean>(theme === 'dark');
  const secretTapRef = useRef<{ count: number; lastTap: number }>({ count: 0, lastTap: 0 });

  const handleRevealThemeTap = () => {
    const now = Date.now();
    if (now - secretTapRef.current.lastTap > 1500) {
      secretTapRef.current.count = 1;
    } else {
      secretTapRef.current.count += 1;
    }
    secretTapRef.current.lastTap = now;
    if (secretTapRef.current.count >= 3) {
      setShowHiddenTheme((prev) => !prev);
      secretTapRef.current.count = 0;
    }
  };

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName || '');
      setLastName(user.lastName || '');
      setEmail(user.email || '');
      setTwoFactorEnabled(user.twoFactorEnabled);
      setTwoFactorMethod(user.twoFactorMethod || 'phone');
    }
  }, [user]);

  useEffect(() => {
    return () => {
      if (previewPhotoUrl) URL.revokeObjectURL(previewPhotoUrl);
    };
  }, [previewPhotoUrl]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isChangePasswordModalOpen && !isChangingPassword) {
        setIsChangePasswordModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isChangePasswordModalOpen, isChangingPassword]);

  useEffect(() => {
    let mounted = true;
    authService
      .getNotificationPreferences()
      .then((prefs) => {
        if (mounted && prefs) setNotifPrefs(prefs);
      })
      .catch(() => {});

    setIsLoadingSessions(true);
    authService
      .getActiveSessions()
      .then((sessions) => {
        if (mounted) setActiveSessions(sessions || []);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setIsLoadingSessions(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  // --- HANDLERS ---
  const handlePhotoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setProfileError(isRw ? 'Ifoto ntigomba kurenza 5MB.' : 'Photo size exceeds 5MB limit.');
      return;
    }
    setProfileError(null);
    setSelectedPhotoFile(file);
    setRemoveExistingPhoto(false);
    if (previewPhotoUrl) URL.revokeObjectURL(previewPhotoUrl);
    setPreviewPhotoUrl(URL.createObjectURL(file));
  };

  const handleClearPhoto = () => {
    if (previewPhotoUrl) {
      URL.revokeObjectURL(previewPhotoUrl);
      setPreviewPhotoUrl(null);
    }
    setSelectedPhotoFile(null);
    setRemoveExistingPhoto(true);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    setProfileError(null);
    try {
      if (selectedPhotoFile || removeExistingPhoto) {
        const formData = new FormData();
        formData.append('first_name', firstName.trim());
        formData.append('last_name', lastName.trim());
        if (email.trim()) formData.append('email', email.trim());
        if (selectedPhotoFile) {
          formData.append('profile_photo', selectedPhotoFile);
        } else if (removeExistingPhoto) {
          formData.append('profile_photo', '');
        }
        await updateProfile(formData);
      } else {
        await updateProfile({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
        });
      }
      setProfileSuccess(true);
      setIsEditingProfile(false);
      setSelectedPhotoFile(null);
      setRemoveExistingPhoto(false);
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err: any) {
      setProfileError(err?.message || (isRw ? 'Ntibyashobotse kubika.' : 'Failed to update profile.'));
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleCancelEditProfile = () => {
    if (user) {
      setFirstName(user.firstName || '');
      setLastName(user.lastName || '');
      setEmail(user.email || '');
    }
    if (previewPhotoUrl) {
      URL.revokeObjectURL(previewPhotoUrl);
      setPreviewPhotoUrl(null);
    }
    setSelectedPhotoFile(null);
    setRemoveExistingPhoto(false);
    setIsEditingProfile(false);
    setProfileError(null);
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setPasswordNotice({
        text: isRw ? 'Ijambo ry\'ibanga rigomba kugira nibura inyuguti 8.' : 'Password must be at least 8 characters.',
        isError: true,
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordNotice({
        text: isRw ? 'Amagambo y\'ibanga ntabwo ahura.' : 'Passwords do not match.',
        isError: true,
      });
      return;
    }

    setIsChangingPassword(true);
    setPasswordNotice(null);
    try {
      await authService.changePassword(currentPassword, newPassword);
      setPasswordNotice({
        text: isRw ? 'Ijambo ry\'ibanga ryahinduwe.' : 'Password updated successfully.',
        isError: false,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setIsChangePasswordModalOpen(false), 900);
      setTimeout(() => setPasswordNotice(null), 4000);
    } catch (err: any) {
      setPasswordNotice({
        text: err?.message || (isRw ? 'Ntibyashobotse guhindura ijambo ry\'ibanga.' : 'Failed to change password.'),
        isError: true,
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleSave2FA = async (enabled: boolean, method: 'phone' | 'email') => {
    setIsSaving2FA(true);
    try {
      await updateProfile({
        twoFactorEnabled: enabled,
        two_factor_enabled: enabled,
        twoFactorMethod: method,
        two_factor_method: method,
      });
      setTwoFactorEnabled(enabled);
      setTwoFactorMethod(method);
      setTwoFactorNotice(isRw ? 'Byabitswe' : 'Saved');
      setTimeout(() => setTwoFactorNotice(null), 2500);
    } catch (err: any) {
      setTwoFactorNotice(err?.message || (isRw ? 'Byanze kubikwa' : 'Failed to save'));
    } finally {
      setIsSaving2FA(false);
    }
  };

  const handleTerminateOtherSessions = async () => {
    try {
      await authService.terminateOtherSessions();
      const fresh = await authService.getActiveSessions();
      setActiveSessions(fresh || []);
      setSessionNotice(isRw ? 'Izindi mudasobwa zasohowe.' : 'Other sessions signed out.');
      setTimeout(() => setSessionNotice(null), 3500);
    } catch (err: any) {
      setSessionNotice(err?.message || (isRw ? 'Ntibyashobotse.' : 'Failed to sign out other sessions.'));
    }
  };

  const handleToggleNotif = async (key: keyof typeof notifPrefs, val: boolean) => {
    const updated = { ...notifPrefs, [key]: val };
    setNotifPrefs(updated);
    setNotifSaving(true);
    try {
      await authService.updateNotificationPreferences(updated);
      setNotifSuccess(true);
      setTimeout(() => setNotifSuccess(false), 2000);
    } catch {
      // Ignore
    } finally {
      setNotifSaving(false);
    }
  };

  const formatDate = (d?: string | null) => {
    if (!d) return '—';
    const parsed = new Date(d);
    return isNaN(parsed.getTime()) ? d : parsed.toLocaleDateString(undefined, { dateStyle: 'medium' });
  };

  const paymentStatusLabel = (status?: string | null) => {
    if (status === 'PAID') return isRw ? 'Yishyuye' : 'Paid';
    if (status === 'CONDITIONAL') return isRw ? 'Yemerewe by\'agateganyo' : 'Conditional';
    return isRw ? 'Ntarishyura' : 'Unpaid';
  };

  const paymentMethodLabel = (method?: string | null) => {
    if (method === 'MOMO') return 'MTN MoMo';
    if (method === 'BANK_TRANSFER') return isRw ? 'Banki' : 'Bank Transfer';
    if (method === 'SPONSORED') return isRw ? 'Ikigo / Uterankunga' : 'Sponsored';
    return '—';
  };

  const roleLabel =
    user?.role === 'TUTOR'
      ? isRw
        ? 'Umwarimu'
        : 'Tutor'
      : user?.role === 'GUEST'
        ? isRw
          ? 'Umushyitsi'
          : 'Guest'
        : isRw
          ? 'Umunyeshuri'
          : 'Student';

  const currentPhotoUrl = previewPhotoUrl || (removeExistingPhoto ? null : user?.profilePhoto);

  // Neutral palette tokens
  const cardBg = isDark ? '#1e293b' : '#ffffff';
  const subtleBg = isDark ? '#0f172a' : '#f8fafc';
  const borderCol = isDark ? '#334155' : '#e2e8f0';
  const textPrimary = isDark ? '#f8fafc' : '#0f172a';
  const textSecondary = isDark ? '#94a3b8' : '#475569';
  const textMuted = isDark ? '#64748b' : '#64748b';
  const accentBtnBg = isDark ? '#f8fafc' : '#0f172a';
  const accentBtnText = isDark ? '#0f172a' : '#ffffff';

  const navItems: Array<{ id: AccountTab; label: string; icon: React.ReactNode }> = [
    { id: 'profile', label: isRw ? 'Umwirondoro' : 'Profile', icon: <UserIcon size={16} /> },
    { id: 'security', label: isRw ? 'Umutekano' : 'Security', icon: <ShieldCheck size={16} /> },
    { id: 'settings', label: isRw ? 'Igenamiterere' : 'Settings', icon: <SettingsIcon size={16} /> },
  ];

  const cardStyle: React.CSSProperties = {
    background: cardBg,
    border: `1px solid ${borderCol}`,
    borderRadius: '12px',
    padding: '24px',
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: '8px',
    border: `1px solid ${borderCol}`,
    background: isDark ? '#0f172a' : '#ffffff',
    color: textPrimary,
    fontSize: '0.9rem',
    outline: 'none',
    boxSizing: 'border-box',
  };

  const renderToggle = (checked: boolean, onChange: (next: boolean) => void, disabled = false) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      style={{
        position: 'relative',
        width: '40px',
        height: '22px',
        borderRadius: '999px',
        border: 'none',
        background: checked ? '#0f172a' : isDark ? '#475569' : '#cbd5e1',
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'background 0.15s ease',
        flexShrink: 0,
        opacity: disabled ? 0.6 : 1,
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: '3px',
          left: checked ? '21px' : '3px',
          width: '16px',
          height: '16px',
          borderRadius: '50%',
          background: '#ffffff',
          transition: 'left 0.15s ease',
        }}
      />
    </button>
  );

  return (
    <div style={{ maxWidth: '820px', margin: 0, padding: 'clamp(16px, 4vw, 28px) clamp(14px, 4vw, 36px) 84px' }}>
      {/* Clean Header + Horizontal Segmented Tabs */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
          marginBottom: '22px',
        }}
      >
        <div>
          <h1
            onClick={handleRevealThemeTap}
            style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800, color: textPrimary, userSelect: 'none' }}
          >
            {isRw ? 'Konti Yanjye' : 'Account'}
          </h1>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.86rem', color: textSecondary }}>
            {isRw ? 'Genzura umwirondoro, umutekano, n\'igenamiterere.' : 'Manage your profile, security, and preferences.'}
          </p>
        </div>

        <div
          role="tablist"
          style={{
            display: 'inline-flex',
            flexWrap: 'wrap',
            maxWidth: '100%',
            background: cardBg,
            border: `1px solid ${borderCol}`,
            borderRadius: '10px',
            padding: '4px',
            gap: '4px',
          }}
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setActiveTab(item.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '7px 14px',
                  borderRadius: '7px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.84rem',
                  fontWeight: active ? 700 : 600,
                  background: active ? accentBtnBg : 'transparent',
                  color: active ? accentBtnText : textSecondary,
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => logout()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 12px',
              borderRadius: '7px',
              border: `1px solid ${borderCol}`,
              cursor: 'pointer',
              fontSize: '0.82rem',
              fontWeight: 600,
              background: 'transparent',
              color: textSecondary,
              marginLeft: 'auto',
            }}
          >
            <LogOut size={14} />
            <span>{isRw ? 'Sohoka' : 'Log Out'}</span>
          </button>
        </div>
      </div>

      {/* TAB 1: PROFILE */}
      {activeTab === 'profile' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={cardStyle}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                paddingBottom: '18px',
                borderBottom: `1px solid ${borderCol}`,
                marginBottom: '20px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{ position: 'relative', width: '58px', height: '58px', flexShrink: 0 }}>
                  {currentPhotoUrl && !avatarError ? (
                    <img
                      src={currentPhotoUrl}
                      alt={user?.fullName || 'Avatar'}
                      onError={() => setAvatarError(true)}
                      style={{
                        width: '58px',
                        height: '58px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: `1px solid ${borderCol}`,
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '58px',
                        height: '58px',
                        borderRadius: '50%',
                        background: '#0f172a',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.25rem',
                        fontWeight: 700,
                      }}
                    >
                      {(user?.fullName || 'U').charAt(0).toUpperCase()}
                    </div>
                  )}
                  {isEditingProfile && (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      title={isRw ? 'Hindura ifoto' : 'Change photo'}
                      style={{
                        position: 'absolute',
                        bottom: '-2px',
                        right: '-2px',
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        border: `2px solid ${cardBg}`,
                        background: '#0f172a',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <Camera size={12} />
                    </button>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoFileChange}
                    style={{ display: 'none' }}
                  />
                </div>

                <div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: textPrimary }}>
                    {user?.fullName || '—'}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
                    <span
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '999px',
                        background: subtleBg,
                        border: `1px solid ${borderCol}`,
                        color: textSecondary,
                      }}
                    >
                      {roleLabel}
                    </span>
                    {user?.studentId && (
                      <span
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          fontFamily: 'monospace',
                          padding: '2px 8px',
                          borderRadius: '999px',
                          background: subtleBg,
                          border: `1px solid ${borderCol}`,
                          color: textPrimary,
                        }}
                      >
                        {user.studentId}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {!isEditingProfile && (
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(true)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    borderRadius: '8px',
                    border: `1px solid ${borderCol}`,
                    background: cardBg,
                    color: textPrimary,
                    fontSize: '0.83rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <Edit3 size={14} />
                  <span>{isRw ? 'Hindura' : 'Edit Profile'}</span>
                </button>
              )}
            </div>

            {profileSuccess && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: subtleBg,
                  border: `1px solid ${borderCol}`,
                  color: textPrimary,
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  marginBottom: '16px',
                }}
              >
                <CheckCircle2 size={15} />
                <span>{isRw ? 'Umwirondoro wabitswe.' : 'Profile updated.'}</span>
              </div>
            )}

            {profileError && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#b91c1c',
                  fontSize: '0.84rem',
                  marginBottom: '16px',
                }}
              >
                <AlertCircle size={15} />
                <span>{profileError}</span>
              </div>
            )}

            {isEditingProfile ? (
              <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '7px 12px',
                      borderRadius: '8px',
                      border: `1px solid ${borderCol}`,
                      background: subtleBg,
                      color: textPrimary,
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <Upload size={14} />
                    <span>{isRw ? 'Shyiraho ifoto' : 'Upload Photo'}</span>
                  </button>
                  {currentPhotoUrl && (
                    <button
                      type="button"
                      onClick={handleClearPhoto}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '7px 12px',
                        borderRadius: '8px',
                        border: `1px solid ${borderCol}`,
                        background: 'transparent',
                        color: textSecondary,
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <Trash2 size={14} />
                      <span>{isRw ? 'Kuraho ifoto' : 'Remove'}</span>
                    </button>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: textSecondary, marginBottom: '6px' }}>
                      {isRw ? 'Izina ry\'idini / rya mbere' : 'First Name'}
                    </label>
                    <input value={firstName} onChange={(e) => setFirstName(e.target.value)} required style={inputStyle} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: textSecondary, marginBottom: '6px' }}>
                      {isRw ? 'Izina ry\'umuryango' : 'Last Name'}
                    </label>
                    <input value={lastName} onChange={(e) => setLastName(e.target.value)} required style={inputStyle} />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: textSecondary, marginBottom: '6px' }}>
                    {isRw ? 'Imeri (Email)' : 'Email'}
                  </label>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '8px' }}>
                  <button
                    type="button"
                    onClick={handleCancelEditProfile}
                    disabled={isSavingProfile}
                    style={{
                      padding: '9px 16px',
                      borderRadius: '8px',
                      border: `1px solid ${borderCol}`,
                      background: 'transparent',
                      color: textSecondary,
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {isRw ? 'Hagarika' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingProfile}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '9px 18px',
                      borderRadius: '8px',
                      border: 'none',
                      background: accentBtnBg,
                      color: accentBtnText,
                      fontSize: '0.84rem',
                      fontWeight: 700,
                      cursor: isSavingProfile ? 'wait' : 'pointer',
                    }}
                  >
                    <Save size={14} />
                    <span>{isSavingProfile ? (isRw ? 'Birabikwa...' : 'Saving...') : isRw ? 'Bika' : 'Save Changes'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '18px' }}>
                <div>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: textMuted }}>
                    {isRw ? 'Telefoni' : 'Phone Number'}
                  </div>
                  <div style={{ fontSize: '0.94rem', fontWeight: 700, color: textPrimary, marginTop: '4px' }}>
                    {user?.phoneNumber || '—'}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: textMuted, marginTop: '3px' }}>
                    {isRw ? 'Ntishobora guhindurwa kuko ikoreshwa mu kwemeza konti.' : 'Locked to your verified account identity.'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: textMuted }}>
                    {isRw ? 'Imeri (Email)' : 'Email'}
                  </div>
                  <div style={{ fontSize: '0.94rem', fontWeight: 600, color: textPrimary, marginTop: '4px' }}>
                    {user?.email || '—'}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Student Enrollment & Tuition Summary (100% real DB data) */}
          {user?.role === 'STUDENT' && (
            <div style={cardStyle}>
              <h2 style={{ margin: '0 0 14px 0', fontSize: '0.98rem', fontWeight: 700, color: textPrimary }}>
                {isRw ? 'Iyandikisha n\'Ubwishyu' : 'Enrollment & Tuition'}
              </h2>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                  gap: '14px',
                  padding: '14px 16px',
                  borderRadius: '10px',
                  background: subtleBg,
                  border: `1px solid ${borderCol}`,
                }}
              >
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: textMuted }}>
                    {isRw ? 'Itsinda' : 'Cohort'}
                  </div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: textPrimary, marginTop: '4px' }}>
                    {user.cohortName || user.reservedCohortName || '—'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: textMuted }}>
                    {isRw ? 'Amatariki' : 'Dates'}
                  </div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 600, color: textPrimary, marginTop: '4px' }}>
                    {user.cohortStartDate || user.cohortEndDate
                      ? `${formatDate(user.cohortStartDate)} — ${formatDate(user.cohortEndDate)}`
                      : '—'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: textMuted }}>
                    {isRw ? 'Ubwishyu' : 'Payment Status'}
                  </div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: textPrimary, marginTop: '4px' }}>
                    {paymentStatusLabel(user.tuitionPaymentStatus)}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: textMuted }}>
                    {isRw ? 'Uburyo' : 'Method'}
                  </div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 600, color: textPrimary, marginTop: '4px' }}>
                    {paymentMethodLabel(user.tuitionPaymentMethod)}
                  </div>
                </div>

                {user.tuitionPaymentReference && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: textMuted }}>
                      {isRw ? 'Nimero y\'ubwishyu' : 'Payment Reference'}
                    </div>
                    <div style={{ fontSize: '0.86rem', fontWeight: 600, fontFamily: 'monospace', color: textPrimary, marginTop: '4px' }}>
                      {user.tuitionPaymentReference}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SECURITY */}
      {activeTab === 'security' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Password */}
          <div style={{ ...cardStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, color: textPrimary }}>
                {isRw ? 'Ijambo ry\'ibanga' : 'Password'}
              </h2>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.84rem', color: textSecondary }}>
                {isRw ? 'Hindura ijambo ry\'ibanga rya konti yawe.' : 'Update your account password anytime.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setPasswordNotice(null);
                setIsChangePasswordModalOpen(true);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '9px 16px',
                borderRadius: '8px',
                border: 'none',
                background: accentBtnBg,
                color: accentBtnText,
                fontSize: '0.84rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Key size={14} />
              <span>{isRw ? 'Hindura Ijambo ry\'ibanga' : 'Change Password'}</span>
            </button>
          </div>

          {/* Two-Factor Authentication */}
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <h2 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, color: textPrimary }}>
                    {isRw ? 'Kwemeza inshuro ebyiri (2FA)' : 'Two-Factor Authentication (2FA)'}
                  </h2>
                  {twoFactorNotice && (
                    <span style={{ fontSize: '0.76rem', fontWeight: 600, color: textSecondary }}>
                      · {twoFactorNotice}
                    </span>
                  )}
                </div>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.84rem', color: textSecondary }}>
                  {isRw
                    ? 'Saba kode ya OTP igihe winjira muri konti yawe.'
                    : 'Require a one-time OTP verification code on sign-in.'}
                </p>
              </div>
              {renderToggle(twoFactorEnabled, (next) => handleSave2FA(next, twoFactorMethod), isSaving2FA)}
            </div>

            {twoFactorEnabled && (
              <div
                style={{
                  display: 'flex',
                  gap: '10px',
                  marginTop: '14px',
                  paddingTop: '14px',
                  borderTop: `1px solid ${borderCol}`,
                }}
              >
                {(['phone', 'email'] as const).map((method) => {
                  const active = twoFactorMethod === method;
                  return (
                    <button
                      key={method}
                      type="button"
                      disabled={isSaving2FA}
                      onClick={() => handleSave2FA(true, method)}
                      style={{
                        padding: '7px 14px',
                        borderRadius: '8px',
                        border: `1px solid ${active ? '#0f172a' : borderCol}`,
                        background: active ? '#0f172a' : 'transparent',
                        color: active ? '#ffffff' : textSecondary,
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {method === 'phone' ? (isRw ? 'SMS (Telefoni)' : 'SMS (Phone)') : 'Email'}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Sessions */}
          <div style={cardStyle}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
                marginBottom: '14px',
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, color: textPrimary }}>
                  {isRw ? 'Ibikoresho byinjiyemo' : 'Active Sessions'}
                </h2>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.84rem', color: textSecondary }}>
                  {isRw ? 'Ibikoresho biri gukoresha konti yawe ubu.' : 'Devices currently signed in to your account.'}
                </p>
              </div>
              {activeSessions.length > 1 && (
                <button
                  type="button"
                  onClick={handleTerminateOtherSessions}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '7px 12px',
                    borderRadius: '8px',
                    border: `1px solid ${borderCol}`,
                    background: 'transparent',
                    color: textPrimary,
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <LogOut size={13} />
                  <span>{isRw ? 'Sohoka ku bindi' : 'Sign out others'}</span>
                </button>
              )}
            </div>

            {sessionNotice && (
              <div style={{ fontSize: '0.82rem', color: textSecondary, marginBottom: '10px' }}>{sessionNotice}</div>
            )}

            {isLoadingSessions ? (
              <div style={{ fontSize: '0.84rem', color: textMuted }}>{isRw ? 'Birafunguka...' : 'Loading sessions...'}</div>
            ) : activeSessions.length === 0 ? (
              <div style={{ fontSize: '0.84rem', color: textMuted }}>{isRw ? 'Nta bikoresho bibonetse.' : 'No active sessions found.'}</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {activeSessions.map((sess) => {
                  const parsed = parseUserAgent(sess.user_agent);
                  return (
                    <div
                      key={sess.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px 14px',
                        borderRadius: '10px',
                        background: subtleBg,
                        border: `1px solid ${borderCol}`,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                        {parsed.isMobile ? (
                          <Smartphone size={18} color={textSecondary} />
                        ) : (
                          <Monitor size={18} color={textSecondary} />
                        )}
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '0.88rem', fontWeight: 700, color: textPrimary }}>
                            {parsed.label}
                          </div>
                          <div style={{ fontSize: '0.76rem', color: textMuted, marginTop: '2px' }}>
                            IP: {sess.ip_address || '—'} · {sess.is_current ? (isRw ? 'Iki gikoresho' : 'Active now') : formatDate(sess.last_active)}
                          </div>
                        </div>
                      </div>
                      {sess.is_current && (
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            padding: '3px 9px',
                            borderRadius: '999px',
                            background: '#0f172a',
                            color: '#ffffff',
                            flexShrink: 0,
                          }}
                        >
                          {isRw ? 'Ubu' : 'Current'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SETTINGS */}
      {activeTab === 'settings' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Language */}
          <div style={{ ...cardStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, color: textPrimary }}>
                {isRw ? 'Ururimi' : 'Language'}
              </h2>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.84rem', color: textSecondary }}>
                {isRw ? 'Hitamo ururimi ukoresha kuri porogaramu.' : 'Choose your preferred interface language.'}
              </p>
            </div>
            <div style={{ display: 'inline-flex', gap: '6px' }}>
              {([
                { code: 'rw', label: 'Ikinyarwanda' },
                { code: 'en', label: 'English' },
              ] as const).map((lang) => {
                const active = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => setLanguage(lang.code)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border: `1px solid ${active ? '#0f172a' : borderCol}`,
                      background: active ? '#0f172a' : 'transparent',
                      color: active ? '#ffffff' : textSecondary,
                      fontSize: '0.83rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notification Preferences */}
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, color: textPrimary }}>
                  {isRw ? 'Imenyesha' : 'Notifications'}
                </h2>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.84rem', color: textSecondary }}>
                  {isRw ? 'Hitamo ubutumwa wifuza kwakira.' : 'Choose which alerts you receive.'}
                </p>
              </div>
              {notifSuccess && (
                <span style={{ fontSize: '0.78rem', fontWeight: 600, color: textSecondary }}>
                  {isRw ? 'Byabitswe' : 'Saved'}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {([
                { key: 'sms_enabled', rw: 'Ubutumwa bwa SMS ku masomo n\'ibizamini', en: 'SMS class & exam alerts' },
                { key: 'exam_alerts', rw: 'Imenyesha ry\'ibizamini n\'amatariki', en: 'Exam & schedule reminders' },
                { key: 'booking_alerts', rw: 'Iyemeza rya gahunda yo kwiyandikisha', en: 'Booking confirmations' },
                { key: 'email_enabled', rw: 'Incamake ya buri cyumweru kuri imeri', en: 'Weekly email digest' },
                { key: 'promo_alerts', rw: 'Amakuru n\'inama z\'ishuri', en: 'Announcements & tips' },
              ] as const).map((item, idx) => (
                <div
                  key={item.key}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px 0',
                    borderTop: idx === 0 ? 'none' : `1px solid ${borderCol}`,
                  }}
                >
                  <span style={{ fontSize: '0.88rem', color: textPrimary, fontWeight: 500 }}>
                    {isRw ? item.rw : item.en}
                  </span>
                  {renderToggle(notifPrefs[item.key], (val) => handleToggleNotif(item.key, val), notifSaving)}
                </div>
              ))}
            </div>
          </div>

          {/* Hidden Appearance toggle — revealed by clicking the page title 3 times */}
          {(showHiddenTheme || isDark) && (
            <div style={{ ...cardStyle, padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '0.86rem', fontWeight: 600, color: textPrimary }}>
                  {isRw ? 'Imigaragarire y\'ijoro' : 'Dark Appearance'}
                </div>
                <div style={{ fontSize: '0.76rem', color: textMuted, marginTop: '2px' }}>
                  {isRw ? 'Ubusanzwe: Umweru woroheje' : 'Default: Light'}
                </div>
              </div>
              {renderToggle(isDark, (next) => setTheme(next ? 'dark' : 'light'))}
            </div>
          )}
        </div>
      )}

      {/* Change Password Modal */}
      {isChangePasswordModalOpen && (
        <div
          onClick={() => !isChangingPassword && setIsChangePasswordModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '420px',
              maxHeight: '88vh',
              overflowY: 'auto',
              background: cardBg,
              borderRadius: '14px',
              border: `1px solid ${borderCol}`,
              padding: 'clamp(16px, 4vw, 24px)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: textPrimary }}>
                {isRw ? 'Hindura Ijambo ry\'ibanga' : 'Change Password'}
              </h3>
              <button
                type="button"
                onClick={() => !isChangingPassword && setIsChangePasswordModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: textMuted }}
              >
                <X size={18} />
              </button>
            </div>

            {passwordNotice && (
              <div
                style={{
                  padding: '9px 12px',
                  borderRadius: '8px',
                  fontSize: '0.82rem',
                  marginBottom: '14px',
                  background: passwordNotice.isError ? '#fef2f2' : subtleBg,
                  color: passwordNotice.isError ? '#b91c1c' : textPrimary,
                  border: `1px solid ${passwordNotice.isError ? '#fecaca' : borderCol}`,
                }}
              >
                {passwordNotice.text}
              </div>
            )}

            <form onSubmit={handleUpdatePassword} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: textSecondary, marginBottom: '5px' }}>
                  {isRw ? 'Ijambo ry\'ibanga ukoresha ubu' : 'Current Password'}
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: textSecondary, marginBottom: '5px' }}>
                  {isRw ? 'Ijambo ry\'ibanga rishya' : 'New Password'}
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={8}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: textSecondary, marginBottom: '5px' }}>
                  {isRw ? 'Emeza ijambo ry\'ibanga rishya' : 'Confirm New Password'}
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                  style={inputStyle}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => setIsChangePasswordModalOpen(false)}
                  disabled={isChangingPassword}
                  style={{
                    padding: '9px 14px',
                    borderRadius: '8px',
                    border: `1px solid ${borderCol}`,
                    background: 'transparent',
                    color: textSecondary,
                    fontSize: '0.83rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {isRw ? 'Hagarika' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={isChangingPassword}
                  style={{
                    padding: '9px 16px',
                    borderRadius: '8px',
                    border: 'none',
                    background: accentBtnBg,
                    color: accentBtnText,
                    fontSize: '0.83rem',
                    fontWeight: 700,
                    cursor: isChangingPassword ? 'wait' : 'pointer',
                  }}
                >
                  {isChangingPassword ? (isRw ? 'Birahinduka...' : 'Updating...') : isRw ? 'Emeza' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
