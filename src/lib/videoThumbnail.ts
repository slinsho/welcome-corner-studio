/**
 * Capture the first visible frame of a video File and return it as a JPEG File.
 * Used so reels and Lib-Tube uploads always have a thumbnail for leaderboards
 * and grid views, even when the creator skipped the thumbnail picker.
 */
export async function captureFirstFrame(file: File, atSeconds = 0.5): Promise<File | null> {
  if (!file.type.startsWith('video/')) return null;
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.crossOrigin = 'anonymous';
    video.src = url;

    const cleanup = () => { try { URL.revokeObjectURL(url); } catch {} };
    const fail = () => { cleanup(); resolve(null); };

    video.onloadedmetadata = () => {
      const t = Math.min(atSeconds, Math.max(0, (video.duration || 1) - 0.05));
      const onSeeked = () => {
        try {
          const w = video.videoWidth || 640;
          const h = video.videoHeight || 360;
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) return fail();
          ctx.drawImage(video, 0, 0, w, h);
          canvas.toBlob((blob) => {
            cleanup();
            if (!blob) return resolve(null);
            resolve(new File([blob], `thumb-${Date.now()}.jpg`, { type: 'image/jpeg' }));
          }, 'image/jpeg', 0.82);
        } catch { fail(); }
      };
      video.onseeked = onSeeked;
      try { video.currentTime = t; } catch { fail(); }
    };
    video.onerror = fail;
    // Safety timeout
    setTimeout(() => { if (!video.onseeked) fail(); }, 8000);
  });
}
