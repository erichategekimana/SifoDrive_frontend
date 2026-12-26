/**
 * Shared URL & embed security utilities.
 * Prevents javascript:/data:/vbscript: execution, protocol-relative open redirects,
 * and domain-substring spoofing in iframe embeds.
 */

export function toSafeHttpUrl(raw?: string | null, allowRelative = true): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (allowRelative && trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function openSafeExternalUrl(raw?: string | null): void {
  const safe = toSafeHttpUrl(raw, true);
  if (!safe) return;
  window.open(safe, '_blank', 'noopener,noreferrer');
}

export function toSafeYouTubeEmbed(raw?: string | null): string | null {
  const safe = toSafeHttpUrl(raw, false);
  if (!safe) return null;
  try {
    const u = new URL(safe);
    const host = u.hostname.toLowerCase();
    let videoId: string | null = null;
    if (host === 'youtu.be' || host === 'www.youtu.be') {
      videoId = u.pathname.replace(/^\/+/, '').split('/')[0] || null;
    } else if (
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com' ||
      host === 'www.youtube-nocookie.com'
    ) {
      if (u.pathname === '/watch') {
        videoId = u.searchParams.get('v');
      } else {
        const m = u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{6,})/);
        videoId = m ? m[1] : null;
      }
    }
    if (videoId && /^[\w-]{6,20}$/.test(videoId)) {
      return `https://www.youtube.com/embed/${videoId}`;
    }
  } catch {
    return null;
  }
  return null;
}

export function toSafeGoogleSlidesEmbed(raw?: string | null): string | null {
  const safe = toSafeHttpUrl(raw, false);
  if (!safe) return null;
  try {
    const u = new URL(safe);
    if (u.hostname.toLowerCase() !== 'docs.google.com') return null;
    if (!u.pathname.startsWith('/presentation/')) return null;
    const slideAnchor = u.hash.match(/#slide=([\w.-]+)/);
    const slideParam = slideAnchor ? `&slide=${slideAnchor[1]}` : '';
    const params = `start=false&loop=false&delayms=60000${slideParam}`;
    const pub = u.pathname.match(/^\/presentation\/d\/e\/([\w-]+)/);
    if (pub) return `https://docs.google.com/presentation/d/e/${pub[1]}/embed?${params}`;
    const id = u.pathname.match(/^\/presentation\/(?:u\/\d+\/)?d\/([\w-]{20,})/);
    return id ? `https://docs.google.com/presentation/d/${id[1]}/embed?${params}` : null;
  } catch {
    return null;
  }
}

export function toSafeCanvaEmbed(raw?: string | null): string | null {
  const safe = toSafeHttpUrl(raw, false);
  if (!safe) return null;
  try {
    const u = new URL(safe);
    const host = u.hostname.toLowerCase();
    if (host !== 'canva.com' && host !== 'www.canva.com') return null;
    const m = u.pathname.match(/^\/design\/([\w-]+)\/([\w-]+)/);
    if (m) return `https://www.canva.com/design/${m[1]}/${m[2]}/view?embed`;
  } catch {
    return null;
  }
  return null;
}
