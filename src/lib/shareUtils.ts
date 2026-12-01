/**
 * Share helpers. Prefer native Web Share; fall back to WhatsApp deep-link
 * (dominant messenger in Liberia) and finally clipboard.
 */
export interface ShareOptions {
  title?: string;
  text: string;
  url: string;
}

const isMobile = () =>
  typeof navigator !== 'undefined' &&
  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

export function whatsAppLink(text: string, url: string): string {
  const message = `${text}\n${url}`;
  const base = isMobile()
    ? 'https://api.whatsapp.com/send'
    : 'https://web.whatsapp.com/send';
  return `${base}?text=${encodeURIComponent(message)}`;
}

export async function shareContent(
  opts: ShareOptions,
  onCopied?: () => void
): Promise<'native' | 'whatsapp' | 'clipboard'> {
  // 1. Native share sheet (mobile + supported desktops)
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({ title: opts.title, text: opts.text, url: opts.url });
      return 'native';
    } catch (e: any) {
      if (e?.name === 'AbortError') return 'native';
      // fall through to WhatsApp
    }
  }

  // 2. WhatsApp deeplink
  try {
    window.open(whatsAppLink(opts.text, opts.url), '_blank', 'noopener,noreferrer');
    return 'whatsapp';
  } catch {
    // fall through
  }

  // 3. Clipboard fallback
  try {
    await navigator.clipboard.writeText(opts.url);
    onCopied?.();
  } catch {
    /* noop */
  }
  return 'clipboard';
}
