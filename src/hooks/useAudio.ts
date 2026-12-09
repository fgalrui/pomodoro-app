import { useCallback, useEffect, useRef } from 'react';

export function useAudio(enabled: boolean, volume: number) {
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    return () => {
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
    };
  }, []);

  const playSound = useCallback(
    (type: 'start' | 'complete' | 'test', forcePlay = false) => {
      if (!enabled && !forcePlay) return;
      const gainLevel = Math.max(0.02, Math.min(1, volume)) * 0.35;

      try {
        if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
          const AudioContextClass =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (!AudioContextClass) return;
          audioContextRef.current = new AudioContextClass();
        }

        const ctx = audioContextRef.current;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }

        if (type === 'complete' || type === 'test') {
          const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
          notes.forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.frequency.value = freq;
            osc.type = 'sine';
            const startTime = ctx.currentTime + i * 0.14;
            gain.gain.setValueAtTime(0.001, startTime);
            gain.gain.linearRampToValueAtTime(gainLevel, startTime + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.42);
            osc.start(startTime);
            osc.stop(startTime + 0.44);
          });
        } else {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.frequency.value = 740;
          osc.type = 'sine';
          const now = ctx.currentTime;
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(gainLevel * 0.75, now + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          osc.start(now);
          osc.stop(now + 0.24);
        }
      } catch {
        // AudioContext unavailable or blocked
      }
    },
    [enabled, volume]
  );

  return { playSound };
}
