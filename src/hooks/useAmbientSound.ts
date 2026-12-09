import { useEffect, useRef } from 'react';
import { AmbientSoundType } from '../types';

interface UseAmbientSoundOptions {
  sound: AmbientSoundType;
  volume: number; // 0.05 .. 1
  isPlaying: boolean;
}

function createNoiseBuffer(ctx: AudioContext, type: Exclude<AmbientSoundType, 'none'>): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const durationSeconds = 4; // 4-second seamless loop
  const length = sampleRate * durationSeconds;
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let channel = 0; channel < 2; channel++) {
    const output = buffer.getChannelData(channel);

    if (type === 'white') {
      for (let i = 0; i < length; i++) {
        output[i] = (Math.random() * 2 - 1) * 0.45;
      }
    } else if (type === 'pink' || type === 'rain' || type === 'wind') {
      // Paul Kellet's refined pink noise algorithm
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
        b6 = white * 0.115926;
      }
    } else {
      // Brown (Brownian / red) noise
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 1.8;
      }
    }

    // Short crossfade at loop boundaries (50ms) to guarantee zero clicks on loop wrap
    const fadeSamples = Math.min(Math.floor(sampleRate * 0.05), Math.floor(length / 4));
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const tailIdx = length - fadeSamples + i;
      output[i] = output[i] * t + output[tailIdx] * (1 - t);
    }
  }

  return buffer;
}

export function useAmbientSound({ sound, volume, isPlaying }: UseAmbientSoundOptions) {
  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const activeNodesRef = useRef<AudioNode[]>([]);
  const activeSourcesRef = useRef<AudioScheduledSourceNode[]>([]);
  const currentSoundRef = useRef<AmbientSoundType>('none');
  const bufferCacheRef = useRef<Map<Exclude<AmbientSoundType, 'none'>, AudioBuffer>>(new Map());
  const cleanupTimeoutRef = useRef<number | null>(null);

  const stopCurrentGraph = (immediate = false) => {
    const ctx = ctxRef.current;
    const gain = masterGainRef.current;
    const sources = activeSourcesRef.current;
    const nodes = activeNodesRef.current;

    activeSourcesRef.current = [];
    activeNodesRef.current = [];
    currentSoundRef.current = 'none';

    if (cleanupTimeoutRef.current !== null) {
      window.clearTimeout(cleanupTimeoutRef.current);
      cleanupTimeoutRef.current = null;
    }

    if (!ctx || !gain) {
      sources.forEach((s) => {
        try {
          s.stop();
        } catch {}
      });
      return;
    }

    const now = ctx.currentTime;
    const fadeTime = immediate ? 0.02 : 0.35;

    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0.0001, now + fadeTime);
    } catch {}

    const cleanup = () => {
      cleanupTimeoutRef.current = null;
      sources.forEach((s) => {
        try {
          s.stop();
          s.disconnect();
        } catch {}
      });
      nodes.forEach((n) => {
        try {
          n.disconnect();
        } catch {}
      });
    };

    if (immediate) {
      cleanup();
    } else {
      cleanupTimeoutRef.current = window.setTimeout(cleanup, fadeTime * 1000 + 60);
    }
  };

  // Start / stop / switch ambient sound graph
  useEffect(() => {
    const shouldPlay = isPlaying && sound !== 'none';

    if (!shouldPlay) {
      if (currentSoundRef.current !== 'none') {
        stopCurrentGraph(false);
      }
      return;
    }

    if (currentSoundRef.current === sound && activeSourcesRef.current.length > 0) {
      return;
    }

    // Tear down any previous sound smoothly before starting the new one
    if (currentSoundRef.current !== 'none') {
      stopCurrentGraph(true);
    }

    try {
      if (!ctxRef.current || ctxRef.current.state === 'closed') {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioContextClass) return;
        ctxRef.current = new AudioContextClass();
      }

      const ctx = ctxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const masterGain = ctx.createGain();
      const targetGain = Math.max(0.01, Math.min(1, volume)) * 0.45;
      const now = ctx.currentTime;
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.linearRampToValueAtTime(targetGain, now + 0.45);
      masterGain.connect(ctx.destination);
      masterGainRef.current = masterGain;

      const source = ctx.createBufferSource();
      let cachedBuffer = bufferCacheRef.current.get(sound);
      if (!cachedBuffer) {
        cachedBuffer = createNoiseBuffer(ctx, sound);
        bufferCacheRef.current.set(sound, cachedBuffer);
      }
      source.buffer = cachedBuffer;
      source.loop = true;

      const nodes: AudioNode[] = [masterGain];
      const sources: AudioScheduledSourceNode[] = [source];

      if (sound === 'white') {
        // Gentle lowpass to remove harsh high-frequency hiss
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 5500;
        source.connect(lp);
        lp.connect(masterGain);
        nodes.push(lp);
      } else if (sound === 'pink') {
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 3200;
        source.connect(lp);
        lp.connect(masterGain);
        nodes.push(lp);
      } else if (sound === 'brown') {
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 650;
        source.connect(lp);
        lp.connect(masterGain);
        nodes.push(lp);
      } else if (sound === 'rain') {
        // Rain = filtered pink noise + subtle high-mid droplet sheen + slow amplitude swell
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1400;
        bp.Q.value = 0.55;

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 3800;

        const modGain = ctx.createGain();
        modGain.gain.value = 0.85;

        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.14;
        const lfoDepth = ctx.createGain();
        lfoDepth.gain.value = 0.15;
        lfo.connect(lfoDepth);
        lfoDepth.connect(modGain.gain);

        source.connect(bp);
        bp.connect(lp);
        lp.connect(modGain);
        modGain.connect(masterGain);

        lfo.start(now);
        sources.push(lfo);
        nodes.push(bp, lp, modGain, lfoDepth);
      } else if (sound === 'wind') {
        // Gentle breeze = resonant bandpass with slow frequency LFO
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 520;
        bp.Q.value = 2.4;

        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.11;
        const lfoDepth = ctx.createGain();
        lfoDepth.gain.value = 240;
        lfo.connect(lfoDepth);
        lfoDepth.connect(bp.frequency);

        source.connect(bp);
        bp.connect(masterGain);

        lfo.start(now);
        sources.push(lfo);
        nodes.push(bp, lfoDepth);
      }

      source.start(now);
      activeSourcesRef.current = sources;
      activeNodesRef.current = nodes;
      currentSoundRef.current = sound;
    } catch {
      // Web Audio unavailable
    }
    // Volume changes are handled smoothly in the dedicated effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sound, isPlaying]);

  // Smooth real-time volume adjustment without restarting the audio graph
  useEffect(() => {
    const ctx = ctxRef.current;
    const gain = masterGainRef.current;
    if (!ctx || !gain || currentSoundRef.current === 'none') return;

    const targetGain = Math.max(0.01, Math.min(1, volume)) * 0.45;
    const now = ctx.currentTime;
    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(targetGain, now, 0.08);
    } catch {}
  }, [volume]);

  // Cleanup AudioContext on unmount
  useEffect(() => {
    return () => {
      stopCurrentGraph(true);
      bufferCacheRef.current.clear();
      if (ctxRef.current && ctxRef.current.state !== 'closed') {
        ctxRef.current.close().catch(() => {});
        ctxRef.current = null;
      }
    };
  }, []);
}
