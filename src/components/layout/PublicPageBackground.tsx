import React, { useState, useEffect } from 'react';
import { useTheme } from '../../context/ThemeContext';
import type { PublicBackgroundConfig } from '../../features/settings/types';
import { DEFAULT_PUBLIC_BACKGROUND, DEFAULT_PUBLIC_BG_URL } from '../../features/settings/hooks/useAdminSettingsData';
import { getPlatformConfigSnapshot, subscribePlatformConfig } from '../../utils/platformConfigStore';

function resolveBgConfig(incoming?: Partial<PublicBackgroundConfig>): PublicBackgroundConfig {
  if (!incoming) return DEFAULT_PUBLIC_BACKGROUND;
  return {
    ...DEFAULT_PUBLIC_BACKGROUND,
    ...incoming,
    imageDataUrl:
      incoming.imageDataUrl && incoming.imageDataUrl.trim() !== ''
        ? incoming.imageDataUrl
        : DEFAULT_PUBLIC_BG_URL,
  };
}

export const PublicPageBackground: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [bgConfig, setBgConfig] = useState<PublicBackgroundConfig>(() => {
    const snapshot = getPlatformConfigSnapshot();
    return resolveBgConfig(snapshot.publicBackground);
  });

  useEffect(() => {
    return subscribePlatformConfig((config) => {
      setBgConfig(resolveBgConfig(config.publicBackground));
    });
  }, []);

  // When disabled/OFF, render nothing so the page remains in its exact default state
  if (!bgConfig.enabled) {
    return null;
  }

  const imageOpacity = isDark
    ? bgConfig.darkImageOpacity ?? 0.15
    : bgConfig.lightImageOpacity ?? 0.20;

  const gradientOpacity = isDark
    ? bgConfig.darkGradientOpacity ?? 0.70
    : bgConfig.lightGradientOpacity ?? 0.85;

  const resolvedImageSrc = bgConfig.imageDataUrl || DEFAULT_PUBLIC_BG_URL;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '100vh',
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 0,
        backgroundColor: isDark ? '#0b0f17' : '#ffffff',
      }}
    >
      {/* Layer 1: Background Image (Straight cut at 100vh screen height, white visible underneath) */}
      {resolvedImageSrc ? (
        <img
          src={resolvedImageSrc}
          alt=""
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center top',
            filter: isDark ? 'none' : 'brightness(1.08) contrast(0.96)',
            opacity: imageOpacity,
            transition: 'opacity 0.2s ease',
            pointerEvents: 'none',
          }}
        />
      ) : null}

      {/* Layer 1.5: Ambient Luminosity & Contrast Shield in Light Mode */}
      {!isDark && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.78) 0%, rgba(255, 255, 255, 0.65) 35%, rgba(255, 255, 255, 0.90) 80%, #ffffff 100%)',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Layer 2: Gradient Color Overlay (Straight cut at 100vh screen height) */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: isDark
            ? 'radial-gradient(ellipse 100% 800px at 50% 0%, rgba(16, 185, 129, 0.18) 0%, rgba(14, 165, 233, 0.10) 45%, transparent 80%)'
            : 'radial-gradient(ellipse 100% 800px at 50% 0%, rgba(16, 185, 129, 0.24) 0%, rgba(14, 165, 233, 0.16) 45%, transparent 80%)',
          opacity: gradientOpacity,
          transition: 'opacity 0.2s ease',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};
