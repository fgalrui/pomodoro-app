import { useCallback, useRef } from 'react';

export function useFavicon() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const linkRef = useRef<HTMLLinkElement | null>(null);
  const lastStateRef = useRef<{ bucket: number; color: string }>({ bucket: -1, color: '' });

  const updateFavicon = useCallback((progress: number, color: string) => {
    // Only redraw on >=2% visual change or color change (imperceptible below 2% on 32x32)
    const clamped = Math.max(0, Math.min(100, progress));
    const bucket = Math.round(clamped / 2);
    if (lastStateRef.current.bucket === bucket && lastStateRef.current.color === color) {
      return;
    }
    lastStateRef.current = { bucket, color };

    if (!canvasRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = 32;
      canvas.height = 32;
      canvasRef.current = canvas;
    }

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, 32, 32);

    // Track circle
    ctx.beginPath();
    ctx.arc(16, 16, 14, 0, 2 * Math.PI);
    ctx.fillStyle = '#e5e7eb';
    ctx.fill();

    // Progress pie slice
    if (clamped > 0) {
      ctx.beginPath();
      ctx.moveTo(16, 16);
      ctx.arc(16, 16, 14, -0.5 * Math.PI, (clamped / 100) * 2 * Math.PI - 0.5 * Math.PI);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }

    // Inner ring dot for cleaner look
    ctx.beginPath();
    ctx.arc(16, 16, 6, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    if (!linkRef.current) {
      let existing = document.querySelector<HTMLLinkElement>("link[rel='icon']");
      if (!existing) {
        existing = document.createElement('link');
        existing.rel = 'icon';
        document.head.appendChild(existing);
      }
      existing.type = 'image/png';
      linkRef.current = existing;
    }

    linkRef.current.href = canvas.toDataURL('image/png');
  }, []);

  return { updateFavicon };
}
