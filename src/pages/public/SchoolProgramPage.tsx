import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  Building2,
  CheckCircle2,
  ArrowRight,
  School,
  ChevronLeft,
  ChevronRight,
  Users,
  Info,
} from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { PublicPageBackground } from '../../components/layout/PublicPageBackground';
import { useTranslation } from '../../context/I18nContext';
import { useTheme } from '../../context/ThemeContext';
import { usePublicSchoolProgram } from '../../hooks/usePublicSchoolProgram';
import {
  DEFAULT_SCHOOL_PROGRAM_BOTTOM_STRIP,
  DEFAULT_SCHOOL_PROGRAM_PILLARS,
  DEFAULT_SCHOOL_PROGRAM_JOURNEY,
  DEFAULT_SCHOOL_PROGRAM_SPONSORS_PARTNERS,
} from '../../features/settings/hooks/useAdminSettingsData';

export const SchoolProgramPage: React.FC = () => {
  const { language } = useTranslation();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const isRw = language === 'rw';

  const { schoolProgramConfig } = usePublicSchoolProgram();
  const slides = schoolProgramConfig.slides || [];
  const bottomStrip = schoolProgramConfig.bottomStrip || DEFAULT_SCHOOL_PROGRAM_BOTTOM_STRIP;
  const journey = schoolProgramConfig.journeySection || DEFAULT_SCHOOL_PROGRAM_JOURNEY;
  const sponsorsPartners = schoolProgramConfig.sponsorsPartners || DEFAULT_SCHOOL_PROGRAM_SPONSORS_PARTNERS;

  const sponsorsScrollRef = useRef<HTMLDivElement | null>(null);
  const [showSponsorArrows, setShowSponsorArrows] = useState(false);

  const checkSponsorsOverflow = () => {
    const el = sponsorsScrollRef.current;
    if (!el) return;
    setShowSponsorArrows(el.scrollWidth > el.clientWidth + 4);
  };

  useEffect(() => {
    checkSponsorsOverflow();
    window.addEventListener('resize', checkSponsorsOverflow);
    return () => window.removeEventListener('resize', checkSponsorsOverflow);
  }, [sponsorsPartners]);

  const scrollSponsors = (direction: 'left' | 'right') => {
    if (sponsorsScrollRef.current) {
      const scrollAmount = direction === 'left' ? -260 : 260;
      sponsorsScrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Determine media for background
  const hasCustomBg = Boolean(schoolProgramConfig.useCustomBackground);
  const bgType = schoolProgramConfig.backgroundType || 'slideshow';

  // Auto-advance slideshow reliably from initial mount
  useEffect(() => {
    if (!hasCustomBg || bgType !== 'slideshow' || slides.length <= 1) return;

    const intervalTime = (schoolProgramConfig.slideshowInterval || 8) * 1000;
    const timer = window.setTimeout(() => {
      setCurrentSlideIndex((prev) => (prev + 1) % slides.length);
    }, intervalTime);

    return () => window.clearTimeout(timer);
  }, [hasCustomBg, bgType, schoolProgramConfig.slideshowInterval, slides.length, currentSlideIndex]);

  // Restart video playback when slide or background source changes
  useEffect(() => {
    setVideoError(false);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
    }
  }, [currentSlideIndex, schoolProgramConfig.backgroundType, schoolProgramConfig.videoUrl]);

  const activeSlide = slides[currentSlideIndex] || slides[0];

  const handlePrevSlide = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentSlideIndex((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  };

  const handleNextSlide = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentSlideIndex((prev) => (prev + 1) % slides.length);
  };

  const rawPillars = (schoolProgramConfig.pillars && schoolProgramConfig.pillars.length > 0)
    ? schoolProgramConfig.pillars
    : DEFAULT_SCHOOL_PROGRAM_PILLARS;

  const programs = rawPillars.map((p) => ({
    id: p.id,
    badge: isRw ? (p.badgeRw || p.badge) : (p.badge || p.badgeRw),
    title: isRw ? (p.titleRw || p.title) : (p.title || p.titleRw),
    desc: isRw ? (p.descRw || p.desc) : (p.desc || p.descRw),
    highlights: isRw
      ? (p.highlightsRw && p.highlightsRw.length > 0 ? p.highlightsRw : p.highlights)
      : (p.highlights && p.highlights.length > 0 ? p.highlights : p.highlightsRw),
  }));

  const isVideoMedia =
    hasCustomBg &&
    (bgType === 'video' || (bgType === 'slideshow' && activeSlide?.mediaType === 'video'));

  const activeVideoSrc =
    bgType === 'video' ? schoolProgramConfig.videoUrl : (activeSlide?.mediaUrl || schoolProgramConfig.videoUrl);

  const activeImageSrc =
    bgType === 'image'
      ? (schoolProgramConfig.imageBgUrl || '/default-public-bg.jpg')
      : (activeSlide?.mediaType === 'image' ? activeSlide.mediaUrl : (activeSlide?.posterUrl || schoolProgramConfig.videoPosterUrl || '/default-public-bg.jpg'));

  return (
    <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', minHeight: '100vh', background: isDark ? '#0b0f17' : '#f8fafc' }}>
      {/* If custom independent background is NOT enabled, render the standard platform background */}
      {!hasCustomBg && <PublicPageBackground />}

      <Navbar />

      {/* ── HERO SECTION WITH ALU-STYLE INDEPENDENT BACKGROUND ── */}
      <section
        style={{
          position: 'relative',
          width: '100%',
          minHeight: hasCustomBg ? 'clamp(580px, 82vh, 760px)' : 'auto',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          overflow: 'hidden',
          padding: hasCustomBg ? '0' : '60px 24px 70px 24px',
        }}
      >
        {/* Background Media Layer (Looping Video or High-Res Slide) */}
        {hasCustomBg && (
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              overflow: 'hidden',
              zIndex: 0,
            }}
          >
            {isVideoMedia && !videoError && typeof window !== 'undefined' && window.innerWidth >= 768 && !(navigator as any)?.connection?.saveData ? (
              <video
                key={activeVideoSrc}
                ref={videoRef}
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                onError={() => setVideoError(true)}
                poster={activeSlide?.posterUrl || schoolProgramConfig.videoPosterUrl || '/default-public-bg.jpg'}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center',
                  transform: 'scale(1.02)',
                  transition: 'opacity 0.6s ease-in-out',
                }}
              >
                <source src={activeVideoSrc} type="video/mp4" />
              </video>
            ) : (
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  backgroundImage: `url(${activeImageSrc})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  transform: 'scale(1.02)',
                  transition: 'background-image 0.6s ease-in-out',
                }}
              />
            )}

            {/* Dark Scrim / Tint Overlay for Crisp Readability */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                backgroundColor: `rgba(11, 15, 23, ${schoolProgramConfig.overlayOpacity ?? 0.60})`,
                zIndex: 1,
              }}
            />

            {/* Vignette / Bottom Gradient */}
            {schoolProgramConfig.overlayGradient && (
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  background: 'linear-gradient(to bottom, rgba(11, 15, 23, 0.4) 0%, rgba(11, 15, 23, 0.1) 40%, rgba(11, 15, 23, 0.95) 100%)',
                  zIndex: 2,
                }}
              />
            )}
          </div>
        )}

        {/* Carousel Navigation Arrows (Left & Right) */}
        {hasCustomBg && bgType === 'slideshow' && slides.length > 1 && (
          <>
              <button
                type="button"
                onClick={handlePrevSlide}
                aria-label="Previous Slide"
                className="school-hero-arrow"
                style={{
                  position: 'absolute',
                  top: '48%',
                  left: 'clamp(8px, 2vw, 20px)',
                  transform: 'translateY(-50%)',
                  zIndex: 10,
                  width: 'clamp(36px, 6vw, 46px)',
                  height: 'clamp(36px, 6vw, 46px)',
                borderRadius: '50%',
                background: 'rgba(255, 255, 255, 0.12)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.25s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.25)';
                e.currentTarget.style.transform = 'translateY(-50%) scale(1.08)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)';
                e.currentTarget.style.transform = 'translateY(-50%) scale(1)';
              }}
            >
              <ChevronLeft size={26} />
            </button>

            <button
              type="button"
              onClick={handleNextSlide}
              aria-label="Next Slide"
              className="school-hero-arrow"
              style={{
                position: 'absolute',
                top: '48%',
                right: 'clamp(8px, 2vw, 20px)',
                transform: 'translateY(-50%)',
                zIndex: 10,
                width: 'clamp(36px, 6vw, 46px)',
                height: 'clamp(36px, 6vw, 46px)',
                borderRadius: '50%',
                background: 'rgba(255, 255, 255, 0.12)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.25s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.25)';
                e.currentTarget.style.transform = 'translateY(-50%) scale(1.08)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)';
                e.currentTarget.style.transform = 'translateY(-50%) scale(1)';
              }}
            >
              <ChevronRight size={26} />
            </button>
          </>
        )}

        {/* Hero Content Area */}
        <div
          style={{
            position: 'relative',
            zIndex: 5,
            maxWidth: '1240px',
            width: '100%',
            margin: '0 auto',
            padding: hasCustomBg ? 'clamp(72px, 10vw, 90px) clamp(54px, 12vw, 80px) 40px clamp(54px, 12vw, 80px)' : '0',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            flex: 1,
          }}
        >
          {hasCustomBg ? (
            /* Immersive ALU Style Hero Layout */
            <div style={{ maxWidth: '860px', animation: 'fadeIn 0.5s ease-in-out' }}>
              {/* Partner / Recognition Badge */}
              {(activeSlide?.badge || activeSlide?.badgeRw) && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '6px 16px',
                    borderRadius: '999px',
                    background: 'rgba(255, 255, 255, 0.14)',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255, 255, 255, 0.3)',
                    color: '#34d399',
                    fontSize: '0.84rem',
                    fontWeight: 800,
                    letterSpacing: '0.04em',
                    marginBottom: '22px',
                    boxShadow: '0 4px 15px rgba(0, 0, 0, 0.25)',
                  }}
                >
                  <span>{isRw ? (activeSlide.badgeRw || activeSlide.badge) : (activeSlide.badge || activeSlide.badgeRw)}</span>
                </div>
              )}

              {/* ALU Style Giant Bold Headline */}
              <h1
                style={{
                  fontSize: 'clamp(1.75rem, 5.2vw, 4.4rem)',
                  fontWeight: 900,
                  color: '#ffffff',
                  letterSpacing: '-0.03em',
                  lineHeight: 1.15,
                  marginBottom: '22px',
                  textShadow: '0 3px 18px rgba(0, 0, 0, 0.6)',
                }}
              >
                {isRw ? (activeSlide?.titleRw || activeSlide?.title) : (activeSlide?.title || activeSlide?.titleRw)}
              </h1>

              {/* Description Paragraph */}
              <p
                style={{
                  fontSize: 'clamp(1.05rem, 1.8vw, 1.25rem)',
                  color: 'rgba(255, 255, 255, 0.92)',
                  maxWidth: '740px',
                  lineHeight: 1.65,
                  marginBottom: '36px',
                  textShadow: '0 2px 10px rgba(0, 0, 0, 0.5)',
                  fontWeight: 500,
                }}
              >
                {isRw ? (activeSlide?.descriptionRw || activeSlide?.description) : (activeSlide?.description || activeSlide?.descriptionRw)}
              </p>

              {/* Call To Action Buttons (Consistent across all slides) */}
              <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', alignItems: 'center' }}>
                <Link
                  to="/register"
                  style={{
                    padding: 'clamp(12px, 2vw, 15px) clamp(22px, 3.5vw, 30px)',
                    fontSize: 'clamp(0.95rem, 1.8vw, 1rem)',
                    fontWeight: 700,
                    borderRadius: '12px',
                    background: '#0284c7',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    boxShadow: '0 8px 20px rgba(2, 132, 199, 0.35)',
                    color: '#ffffff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '10px',
                    textDecoration: 'none',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#0369a1';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#0284c7';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <span>{isRw ? 'Iyandikishe Ubu' : 'Register Now'}</span>
                  <ArrowRight size={18} />
                </Link>

                <a
                  href="#pillars"
                  style={{
                    padding: 'clamp(12px, 2vw, 15px) clamp(22px, 3.5vw, 30px)',
                    fontSize: 'clamp(0.95rem, 1.8vw, 1rem)',
                    fontWeight: 700,
                    borderRadius: '12px',
                    background: 'rgba(255, 255, 255, 0.12)',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255, 255, 255, 0.3)',
                    color: '#ffffff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    textDecoration: 'none',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.22)';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <span>{isRw ? 'Reba Gahunda z\'Amasomo' : 'Explore Academic Pillars'}</span>
                </a>
              </div>
            </div>
          ) : (
            /* Fallback Card Hero when independent background is disabled */
            <div
              style={{
                maxWidth: '1120px',
                margin: '0 auto',
                textAlign: 'center',
                padding: 'clamp(28px, 5vw, 48px) clamp(18px, 4vw, 28px)',
                borderRadius: 'clamp(20px, 4vw, 32px)',
                background: isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(255, 255, 255, 0.94)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
                border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(226, 232, 240, 0.85)',
                boxShadow: isDark
                  ? '0 25px 50px -12px rgba(0, 0, 0, 0.65)'
                  : '0 20px 40px -10px rgba(15, 23, 42, 0.08), 0 1px 3px rgba(0, 0, 0, 0.05)',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '6px 16px',
                  borderRadius: '999px',
                  background: 'rgba(5, 150, 105, 0.1)',
                  border: '1px solid rgba(5, 150, 105, 0.25)',
                  color: isDark ? '#34d399' : '#059669',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  marginBottom: '20px',
                }}
              >
                <GraduationCap size={16} />
                <span>{isRw ? 'GAHUNDA Y\'AMASHURI N\'IBIGO' : 'INSTITUTIONAL & ACADEMY PROGRAMS'}</span>
              </div>

              <h1
                style={{
                  fontSize: 'clamp(1.65rem, 4.4vw, 3.4rem)',
                  fontWeight: 800,
                  color: isDark ? '#ffffff' : '#0f172a',
                  letterSpacing: '-0.025em',
                  lineHeight: 1.2,
                  marginBottom: '18px',
                }}
              >
                {isRw ? 'Guteza Imbere Amashuri yo Gutwara n\'' : 'Standardizing Road Safety Across'}{' '}
                <span>
                  {isRw ? 'Ubumenyi bw\'Urubyiruko' : 'Schools & Enterprises'}
                </span>
              </h1>

              <p
                style={{
                  fontSize: '1.14rem',
                  color: isDark ? '#cbd5e1' : '#334155',
                  maxWidth: '760px',
                  margin: '0 auto 32px auto',
                  lineHeight: 1.7,
                }}
              >
                {isRw
                  ? 'Sifo Drive ifatanya n\'amashuri yo gutwara ibinyabiziga (Auto-écoles), amashuri yisumbuye, za kaminuza n\'ibigo by\'ubucuruzi mu gutanga amasomo meza, gukoresha ibizamini bya Polisi, no kubaka abashoferi bafite umuco wo kubaha umuhanda.'
                  : 'Partnering with driving academies, educational institutions, and enterprise fleets to deliver accredited curriculum, automated testing infrastructure, and national road safety certification.'}
              </p>

              <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <Link
                  to="/partner-with-us#enroll-institution"
                  className="btn btn-primary"
                  style={{
                    padding: 'clamp(12px, 2.5vw, 14px) clamp(18px, 4vw, 32px)',
                    fontSize: 'clamp(0.92rem, 2.5vw, 1.05rem)',
                    fontWeight: 700,
                    borderRadius: 'var(--radius-xl)',
                    whiteSpace: 'normal',
                    textAlign: 'center',
                    maxWidth: '100%',
                  }}
                >
                  <span>{isRw ? 'Injiza Ishuri ryawe muri Sifo' : 'Partner Your School or Fleet'}</span>
                  <ArrowRight size={18} style={{ flexShrink: 0 }} />
                </Link>
                <Link
                  to="/pricing"
                  className="btn btn-secondary"
                  style={{
                    padding: 'clamp(12px, 2.5vw, 14px) clamp(18px, 4vw, 28px)',
                    fontSize: 'clamp(0.92rem, 2.5vw, 1.05rem)',
                    fontWeight: 600,
                    borderRadius: 'var(--radius-xl)',
                    whiteSpace: 'normal',
                    textAlign: 'center',
                    maxWidth: '100%',
                  }}
                >
                  <span>{isRw ? 'Reba Ibiciro by\'Amashuri' : 'View Institutional Pricing'}</span>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Bottom ALU-Style Brand Ribbon & Slide Indicators */}
        {hasCustomBg && (
          <div style={{ position: 'relative', zIndex: 6, width: '100%' }}>
            {/* Slide Pagination Dots / Progress Bars */}
            {bgType === 'slideshow' && slides.length > 1 && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: '10px',
                  paddingBottom: '20px',
                }}
              >
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentSlideIndex(idx)}
                    aria-label={`Go to slide ${idx + 1}`}
                    style={{
                      height: '8px',
                      width: currentSlideIndex === idx ? '38px' : '12px',
                      borderRadius: '999px',
                      background: currentSlideIndex === idx ? '#34d399' : 'rgba(255, 255, 255, 0.4)',
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      boxShadow: currentSlideIndex === idx ? '0 0 12px rgba(52, 211, 153, 0.6)' : 'none',
                    }}
                  />
                ))}
              </div>
            )}

            {/* Bottom Accent Strip (Light Low-Opacity Red Bar) */}
            {(bottomStrip.enabled ?? true) && (
              <div
                style={{
                  width: '100%',
                  background: isDark ? 'rgba(220, 38, 38, 0.14)' : 'rgba(254, 242, 242, 0.96)',
                  backdropFilter: 'blur(8px)',
                  borderTop: isDark ? '1px solid rgba(248, 113, 113, 0.22)' : '1px solid rgba(220, 38, 38, 0.16)',
                  borderBottom: isDark ? '1px solid rgba(248, 113, 113, 0.18)' : '1px solid rgba(220, 38, 38, 0.12)',
                  padding: '14px 24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-around',
                  flexWrap: 'wrap',
                  gap: '16px',
                  color: isDark ? '#f8fafc' : '#1e293b',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <School size={19} color={isDark ? '#f87171' : '#dc2626'} />
                  <span style={{ fontSize: '0.88rem', fontWeight: 600, letterSpacing: '0.01em' }}>
                    {isRw
                      ? (bottomStrip.academiesCountTextRw || 'Amashuri 40+ Yemewe mu Gihugu')
                      : (bottomStrip.academiesCountText || '40+ Accredited Driving Academies')}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Users size={19} color={isDark ? '#f87171' : '#dc2626'} />
                  <span style={{ fontSize: '0.88rem', fontWeight: 600, letterSpacing: '0.01em' }}>
                    {isRw
                      ? (bottomStrip.candidatesCountTextRw || 'Abanyeshuri 15,000+ Biyandikishije')
                      : (bottomStrip.candidatesCountText || '15,000+ Candidates Enrolled')}
                  </span>
                </div>

                <Link
                  to={bottomStrip.actionLink || '/register'}
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    color: isDark ? '#fecaca' : '#b91c1c',
                    textDecoration: 'none',
                    background: isDark ? 'rgba(220, 38, 38, 0.2)' : '#ffffff',
                    padding: '7px 18px',
                    borderRadius: '999px',
                    border: isDark ? '1px solid rgba(248, 113, 113, 0.32)' : '1px solid rgba(220, 38, 38, 0.22)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    transition: 'all 0.2s ease',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = isDark ? 'rgba(220, 38, 38, 0.32)' : '#fee2e2';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = isDark ? 'rgba(220, 38, 38, 0.2)' : '#ffffff';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <span>
                    {isRw
                      ? (bottomStrip.actionTextRw || 'Iyandikishe Ubu')
                      : (bottomStrip.actionText || 'Register Now')}
                  </span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Program Pillars */}
      <section id="pillars" style={{ padding: 'clamp(40px, 6vw, 60px) clamp(14px, 4vw, 24px) clamp(48px, 7vw, 80px) clamp(14px, 4vw, 24px)', maxWidth: '1240px', margin: '0 auto', width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: 'clamp(28px, 5vw, 48px)' }}>
          <h2 style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2.1rem)', fontWeight: 800, marginBottom: '12px', color: isDark ? '#ffffff' : '#0f172a' }}>
            {isRw ? 'Gahunda Zihariye z\'Amashuri' : 'Our Academic & Enterprise Pillars'}
          </h2>
          <p style={{ color: isDark ? '#94a3b8' : '#64748b', maxWidth: '620px', margin: '0 auto', fontSize: '1.05rem' }}>
            {isRw
              ? 'Buri gahunda itegurwa hashingiwe ku Iteka rya Perezida No 85/01 n\'amabwiriza ya Polisi y\'Igihugu.'
              : 'Every program is built directly on Presidential Order No. 85/01 and official Rwanda National Police testing standards.'}
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 'clamp(18px, 3vw, 28px)' }}>
          {programs.map((prog, idx) => (
            <div
              key={idx}
              style={{
                borderRadius: 'clamp(18px, 3vw, 24px)',
                padding: 'clamp(20px, 4vw, 32px)',
                background: isDark ? 'rgba(30, 41, 59, 0.7)' : 'rgba(255, 255, 255, 0.95)',
                border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(226, 232, 240, 0.95)',
                boxShadow: isDark ? '0 10px 25px -5px rgba(0, 0, 0, 0.4)' : '0 10px 25px -5px rgba(0, 0, 0, 0.05)',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div style={{ marginBottom: '16px' }}>
                <span
                  style={{
                    display: 'inline-block',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    padding: '4px 12px',
                    borderRadius: '999px',
                    background: 'rgba(5, 150, 105, 0.1)',
                    color: isDark ? '#34d399' : '#059669',
                    border: '1px solid rgba(5, 150, 105, 0.2)',
                  }}
                >
                  {prog.badge}
                </span>
              </div>

              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '10px', color: isDark ? '#ffffff' : '#0f172a' }}>
                {prog.title}
              </h3>
              <p style={{ fontSize: '0.94rem', color: isDark ? '#94a3b8' : '#475569', lineHeight: 1.6, marginBottom: '20px' }}>
                {prog.desc}
              </p>

              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {prog.highlights.map((pt, pIdx) => (
                  <li key={pIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '0.88rem', color: isDark ? '#cbd5e1' : '#334155' }}>
                    <CheckCircle2 size={16} color={isDark ? '#34d399' : '#059669'} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* ── Journey & Intake Announcement Section (Under Pillars) ── */}
      {journey.enabled !== false && (
        <section
          id="journey-intake"
          style={{
            padding: 'clamp(20px, 4vw, 32px) clamp(14px, 4vw, 24px) clamp(40px, 6vw, 60px) clamp(14px, 4vw, 24px)',
            maxWidth: '1240px',
            margin: '0 auto',
            width: '100%',
          }}
        >
          <div
            style={{
              position: 'relative',
              borderRadius: 'clamp(20px, 4vw, 28px)',
              overflow: 'hidden',
              background: journey.bgImageUrl
                ? `linear-gradient(135deg, rgba(11, 17, 32, 0.94) 0%, rgba(74, 14, 23, 0.90) 50%, rgba(13, 27, 42, 0.96) 100%), url(${journey.bgImageUrl})`
                : `radial-gradient(ellipse at 85% 15%, ${journey.gradientColor1 || '#5c141e'} 0%, ${journey.gradientColor2 || '#17183b'} 45%, ${journey.gradientColor3 || '#080d1a'} 100%)`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              boxShadow: isDark
                ? '0 25px 60px -15px rgba(0, 0, 0, 0.8)'
                : '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
              border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(255, 255, 255, 0.2)',
              padding: 'clamp(24px, 5vw, 48px) clamp(18px, 4vw, 40px)',
            }}
          >
            {/* Ambient decorative glow */}
            <div
              style={{
                position: 'absolute',
                top: '-10%',
                right: '-5%',
                width: '450px',
                height: '450px',
                borderRadius: '50%',
                background: `radial-gradient(circle, ${journey.gradientColor1 || '#5c141e'}66 0%, transparent 70%)`,
                filter: 'blur(50px)',
                pointerEvents: 'none',
              }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: '-15%',
                left: '10%',
                width: '400px',
                height: '400px',
                borderRadius: '50%',
                background: `radial-gradient(circle, ${journey.gradientColor2 || '#17183b'}88 0%, transparent 70%)`,
                filter: 'blur(60px)',
                pointerEvents: 'none',
              }}
            />

            <div
              style={{
                position: 'relative',
                zIndex: 1,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
                gap: 'clamp(24px, 4vw, 40px)',
                alignItems: 'center',
              }}
            >
              {/* Left Column: Picture / Graduate Portrait */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    maxWidth: '460px',
                    borderRadius: '24px',
                    overflow: 'hidden',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
                    border: '1px solid rgba(255, 255, 255, 0.18)',
                  }}
                >
                  <img
                    src={journey.portraitImageUrl || '/images/school-graduates-journey.jpg'}
                    alt="Sifo Drive Academy Scholars & Graduates"
                    loading="lazy"
                    decoding="async"
                    style={{
                      width: '100%',
                      height: 'auto',
                      maxHeight: '440px',
                      objectFit: 'cover',
                      display: 'block',
                      transition: 'transform 0.4s ease',
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(to top, rgba(8, 13, 26, 0.7) 0%, transparent 40%)',
                      pointerEvents: 'none',
                    }}
                  />
                </div>
              </div>

              {/* Right Column: Text containers and regular text */}
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {/* 1. Main Headline */}
                <h2
                  style={{
                    fontSize: 'clamp(1.75rem, 3.2vw, 2.45rem)',
                    fontWeight: 800,
                    color: '#ffffff',
                    lineHeight: 1.25,
                    letterSpacing: '-0.02em',
                    marginBottom: '14px',
                  }}
                >
                  {isRw
                    ? (journey.headlineRw || journey.headline)
                    : (journey.headline || journey.headlineRw)}
                </h2>

                {/* 2. Description Paragraph */}
                <p
                  style={{
                    fontSize: '0.94rem',
                    color: 'rgba(241, 245, 249, 0.88)',
                    lineHeight: 1.65,
                    marginBottom: '14px',
                    maxWidth: '560px',
                  }}
                >
                  {isRw
                    ? (journey.descriptionRw || journey.description)
                    : (journey.description || journey.descriptionRw)}
                </p>

                {/* 3. Sub-lead Text */}
                <p
                  style={{
                    fontSize: '0.92rem',
                    fontWeight: 600,
                    color: '#ffffff',
                    marginBottom: '18px',
                  }}
                >
                  {isRw
                    ? (journey.subLeadRw || journey.subLead)
                    : (journey.subLead || journey.subLeadRw)}
                </p>

                {/* 4. White Card (Text Container like in the attached image) */}
                <div
                  style={{
                    background: '#ffffff',
                    borderRadius: '16px',
                    padding: '20px 24px',
                    boxShadow: '0 12px 30px rgba(0, 0, 0, 0.35)',
                    maxWidth: '430px',
                    marginBottom: '16px',
                  }}
                >
                  <div
                    style={{
                      fontSize: '1.35rem',
                      fontWeight: 800,
                      color: '#0f172a',
                      lineHeight: 1.15,
                    }}
                  >
                    {isRw
                      ? (journey.intakeMonthRw || journey.intakeMonth)
                      : (journey.intakeMonth || journey.intakeMonthRw)}
                  </div>
                  <div
                    style={{
                      fontSize: '0.86rem',
                      fontWeight: 700,
                      color: '#1e3a8a',
                      marginTop: '2px',
                    }}
                  >
                    {journey.intakeYear}
                  </div>
                  <div
                    style={{
                      fontSize: '0.84rem',
                      color: '#475569',
                      marginTop: '6px',
                    }}
                  >
                    {isRw
                      ? (journey.intakeStatusRw || journey.intakeStatus)
                      : (journey.intakeStatus || journey.intakeStatusRw)}
                  </div>
                  <div
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      color: '#b91c1c',
                      marginTop: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <span>
                      {isRw
                        ? (journey.intakeDeadlineRw || journey.intakeDeadline)
                        : (journey.intakeDeadline || journey.intakeDeadlineRw)}
                    </span>
                  </div>
                </div>

                {/* 5. Important Callout Container (as shown in the attached image) */}
                <div
                  style={{
                    background: 'rgba(255, 255, 255, 0.95)',
                    borderRadius: '12px',
                    padding: '12px 16px',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '12px',
                    boxShadow: '0 6px 20px rgba(0, 0, 0, 0.2)',
                    maxWidth: '520px',
                    marginBottom: '22px',
                  }}
                >
                  <div
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      background: '#0f172a',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '1px',
                    }}
                  >
                    <Info size={14} />
                  </div>
                  <div
                    style={{
                      fontSize: '0.76rem',
                      color: '#0f172a',
                      lineHeight: 1.45,
                    }}
                  >
                    {isRw
                      ? (journey.importantNoticeRw || journey.importantNotice)
                      : (journey.importantNotice || journey.importantNoticeRw)}
                  </div>
                </div>

                {/* 6. Action Link (> REGISTER NOW as student onboarding link) */}
                <div>
                  {(() => {
                    const rawLink = journey.actionLink?.trim();
                    const targetLink = (!rawLink || rawLink === '#enroll-institution') ? '/register' : rawLink;
                    const isInternal = targetLink.startsWith('/') && !targetLink.startsWith('//');
                    const linkStyle: React.CSSProperties = {
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      color: '#ffffff',
                      fontSize: '0.94rem',
                      fontWeight: 800,
                      letterSpacing: '0.04em',
                      textDecoration: 'none',
                      transition: 'transform 0.2s ease, color 0.2s ease',
                      cursor: 'pointer',
                    };
                    const linkContent = (
                      <>
                        <ChevronRight size={18} />
                        <span>
                          {isRw
                            ? (journey.actionTextRw || 'IYANDIKISHE NONAHA')
                            : (journey.actionText || 'REGISTER NOW')}
                        </span>
                      </>
                    );

                    return isInternal ? (
                      <Link
                        to={targetLink}
                        style={linkStyle}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateX(4px)';
                          e.currentTarget.style.color = '#38bdf8';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateX(0)';
                          e.currentTarget.style.color = '#ffffff';
                        }}
                      >
                        {linkContent}
                      </Link>
                    ) : (
                      <a
                        href={targetLink}
                        style={linkStyle}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateX(4px)';
                          e.currentTarget.style.color = '#38bdf8';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateX(0)';
                          e.currentTarget.style.color = '#ffffff';
                        }}
                      >
                        {linkContent}
                      </a>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Sponsors & Strategic Partners Section */}
      {sponsorsPartners?.enabled !== false && (
        <section
          id="sponsors-partners"
          style={{
            padding: 'clamp(36px, 5vw, 52px) clamp(14px, 4vw, 24px)',
            width: '100%',
            position: 'relative',
            overflow: 'hidden',
            boxSizing: 'border-box',
            backgroundColor: '#075985',
            backgroundImage: 'linear-gradient(180deg, rgba(2, 132, 199, 0.88) 0%, rgba(7, 89, 133, 0.96) 100%)',
            borderTop: '1px solid rgba(255, 255, 255, 0.16)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.16)',
          }}
        >
          {/* Subtle Tiny White Zigzag Pattern Overlay */}
          <svg
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              zIndex: 0,
            }}
          >
            <defs>
              <pattern id="partners-zigzag" width="28" height="16" patternUnits="userSpaceOnUse">
                <path
                  d="M0 11 L7 4 L14 11 L21 4 L28 11"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="1.1"
                  strokeOpacity="0.09"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#partners-zigzag)" />
          </svg>

          {(() => {
            const allItems = (sponsorsPartners.items && sponsorsPartners.items.length > 0)
              ? sponsorsPartners.items
              : [
                  ...(sponsorsPartners.sponsors || []),
                  ...(sponsorsPartners.partners || []),
                ];

            if (allItems.length === 0) return null;

            return (
              <div style={{ maxWidth: '1200px', margin: '0 auto', position: 'relative', zIndex: 1 }}>
                <div style={{ textAlign: 'center', marginBottom: '22px' }}>
                  <p
                    style={{
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.1em',
                      color: 'rgba(255, 255, 255, 0.82)',
                      margin: 0,
                    }}
                  >
                    {isRw ? 'ABAFATANYABIKORWA N\'IBIGO' : 'TRUSTED PARTNERS & INSTITUTIONS'}
                  </p>
                </div>

                <div style={{ position: 'relative', width: '100%' }}>
                  {/* Horizontal Scroll Controls (shown only when items overflow horizontally) */}
                  {showSponsorArrows && (
                    <>
                      <button
                        type="button"
                        onClick={() => scrollSponsors('left')}
                        style={{
                          position: 'absolute',
                          left: '4px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          zIndex: 20,
                          width: '38px',
                          height: '38px',
                          borderRadius: '50%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          border: '1px solid rgba(255, 255, 255, 0.28)',
                          background: 'rgba(15, 23, 42, 0.45)',
                          backdropFilter: 'blur(8px)',
                          boxShadow: '0 4px 14px rgba(0, 0, 0, 0.25)',
                          color: '#ffffff',
                          cursor: 'pointer',
                          transition: 'transform 0.18s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateY(-50%) scale(1.08)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateY(-50%) scale(1)';
                        }}
                        title="Scroll left"
                        aria-label="Scroll left"
                      >
                        <ChevronLeft size={19} />
                      </button>

                      <button
                        type="button"
                        onClick={() => scrollSponsors('right')}
                        style={{
                          position: 'absolute',
                          right: '4px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          zIndex: 20,
                          width: '38px',
                          height: '38px',
                          borderRadius: '50%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          border: '1px solid rgba(255, 255, 255, 0.28)',
                          background: 'rgba(15, 23, 42, 0.45)',
                          backdropFilter: 'blur(8px)',
                          boxShadow: '0 4px 14px rgba(0, 0, 0, 0.25)',
                          color: '#ffffff',
                          cursor: 'pointer',
                          transition: 'transform 0.18s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateY(-50%) scale(1.08)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateY(-50%) scale(1)';
                        }}
                        title="Scroll right"
                        aria-label="Scroll right"
                      >
                        <ChevronRight size={19} />
                      </button>
                    </>
                  )}

                  {/* Borderless Partner Items directly on Blue Surface */}
                  <div
                    ref={sponsorsScrollRef}
                    style={{
                      display: 'flex',
                      flexDirection: 'row',
                      gap: '44px',
                      alignItems: 'center',
                      overflowX: 'auto',
                      padding: showSponsorArrows ? '8px 48px' : '8px 12px',
                      scrollBehavior: 'smooth',
                      scrollbarWidth: 'none',
                      msOverflowStyle: 'none',
                      WebkitOverflowScrolling: 'touch',
                      width: '100%',
                      boxSizing: 'border-box',
                      justifyContent: showSponsorArrows ? 'flex-start' : 'center',
                    }}
                  >
                    {allItems.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          flex: '0 0 auto',
                          minWidth: '150px',
                          maxWidth: '210px',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '10px',
                          textAlign: 'center',
                        }}
                      >
                        <div
                          style={{
                            height: '52px',
                            width: '150px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {item.logoUrl ? (
                            <img
                              src={item.logoUrl}
                              alt={item.name}
                              loading="lazy"
                              decoding="async"
                              onLoad={checkSponsorsOverflow}
                              style={{
                                maxHeight: '100%',
                                maxWidth: '140px',
                                objectFit: 'contain',
                                borderRadius: '8px',
                                display: 'block',
                              }}
                            />
                          ) : (
                            <Building2 size={34} style={{ color: '#ffffff', opacity: 0.92 }} />
                          )}
                        </div>
                        <span
                          style={{
                            fontSize: '0.88rem',
                            fontWeight: 200,
                            color: '#ffffff',
                            textShadow: '0 1px 3px rgba(0, 0, 0, 0.35)',
                            lineHeight: 1.35,
                            textAlign: 'center',
                            wordBreak: 'break-word',
                          }}
                        >
                          {item.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}
        </section>
      )}

      <Footer />
    </div>
  );
};
