import { useState, useEffect, useCallback, useRef } from 'react';
import { Durations, PersistedTimerState, PomodoroMode } from '../types';
import { computeNextTickDelayMs, computeRemainingSeconds } from '../utils/analytics';

const TIMER_STORAGE_KEY = 'pomodoro-active-timer-v2';

function loadInitialTimerState(durations: Durations): PersistedTimerState {
  const defaultState: PersistedTimerState = {
    mode: 'pomodoro',
    isRunning: false,
    endTime: null,
    remainingSeconds: durations.pomodoro * 60,
  };

  try {
    const raw = window.localStorage.getItem(TIMER_STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw) as Partial<PersistedTimerState>;
    const mode: PomodoroMode =
      parsed.mode === 'pomodoro' || parsed.mode === 'shortBreak' || parsed.mode === 'longBreak'
        ? parsed.mode
        : 'pomodoro';

    if (parsed.isRunning && typeof parsed.endTime === 'number') {
      const remaining = computeRemainingSeconds(parsed.endTime, Date.now());
      if (remaining > 0) {
        return {
          mode,
          isRunning: true,
          endTime: parsed.endTime,
          remainingSeconds: remaining,
        };
      }
      return {
        mode,
        isRunning: false,
        endTime: null,
        remainingSeconds: durations[mode] * 60,
      };
    }

    const remainingSeconds =
      typeof parsed.remainingSeconds === 'number' && parsed.remainingSeconds > 0
        ? parsed.remainingSeconds
        : durations[mode] * 60;

    return {
      mode,
      isRunning: false,
      endTime: null,
      remainingSeconds,
    };
  } catch {
    return defaultState;
  }
}

export interface UsePomodoroTimerOptions {
  durations: Durations;
  onComplete: (completedMode: PomodoroMode) => void;
  onStart?: () => void;
}

export function usePomodoroTimer({ durations, onComplete, onStart }: UsePomodoroTimerOptions) {
  const initial = useRef<PersistedTimerState | null>(null);
  if (!initial.current) {
    initial.current = loadInitialTimerState(durations);
  }

  const [mode, setMode] = useState<PomodoroMode>(initial.current.mode);
  const [isRunning, setIsRunning] = useState<boolean>(initial.current.isRunning);
  const [timeLeft, setTimeLeft] = useState<number>(initial.current.remainingSeconds);

  const endTimeRef = useRef<number | null>(initial.current.endTime);
  const timeLeftRef = useRef<number>(initial.current.remainingSeconds);
  const onCompleteRef = useRef(onComplete);
  const onStartRef = useRef(onStart);
  const prevDurationRef = useRef<number>(durations[initial.current.mode]);
  const prevModeRef = useRef<PomodoroMode>(initial.current.mode);

  useEffect(() => {
    timeLeftRef.current = timeLeft;
  }, [timeLeft]);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    onStartRef.current = onStart;
  }, [onStart]);

  // Persist active timer snapshot to localStorage
  useEffect(() => {
    const payload: PersistedTimerState = {
      mode,
      isRunning,
      endTime: isRunning ? endTimeRef.current : null,
      remainingSeconds: timeLeft,
    };
    try {
      window.localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }, [mode, isRunning, timeLeft]);

  // Reset timeLeft only if the user explicitly edited the active mode's duration while paused
  useEffect(() => {
    const currentDuration = durations[mode];
    const durationChanged = prevDurationRef.current !== currentDuration && prevModeRef.current === mode;
    prevDurationRef.current = currentDuration;
    prevModeRef.current = mode;

    if (durationChanged && !isRunning) {
      endTimeRef.current = null;
      const nextSeconds = currentDuration * 60;
      timeLeftRef.current = nextSeconds;
      setTimeLeft(nextSeconds);
    }
  }, [durations, mode, isRunning]);

  // Exact second-boundary aligned setTimeout + visibilitychange sync (1 wakeup/sec, 0 drift)
  useEffect(() => {
    if (!isRunning) return;

    if (endTimeRef.current === null) {
      endTimeRef.current = Date.now() + timeLeftRef.current * 1000;
    }

    let timeoutId: number | null = null;
    let cancelled = false;

    const scheduleNext = () => {
      if (cancelled || endTimeRef.current === null) return;
      const now = Date.now();
      const remaining = computeRemainingSeconds(endTimeRef.current, now);
      timeLeftRef.current = remaining;
      setTimeLeft((prev) => (prev !== remaining ? remaining : prev));

      if (remaining <= 0) {
        endTimeRef.current = null;
        setIsRunning(false);
        onCompleteRef.current(mode);
        return;
      }

      const delay = computeNextTickDelayMs(endTimeRef.current, now);
      timeoutId = window.setTimeout(scheduleNext, delay);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (timeoutId !== null) {
          window.clearTimeout(timeoutId);
          timeoutId = null;
        }
        scheduleNext();
      }
    };

    scheduleNext();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isRunning, mode]);

  const switchMode = useCallback(
    (newMode: PomodoroMode, autoStart = false) => {
      const nextSeconds = durations[newMode] * 60;
      prevModeRef.current = newMode;
      prevDurationRef.current = durations[newMode];
      timeLeftRef.current = nextSeconds;
      setMode(newMode);
      setTimeLeft(nextSeconds);
      if (autoStart) {
        endTimeRef.current = Date.now() + nextSeconds * 1000;
        setIsRunning(true);
        onStartRef.current?.();
      } else {
        endTimeRef.current = null;
        setIsRunning(false);
      }
    },
    [durations]
  );

  const toggleTimer = useCallback(() => {
    if (!isRunning) {
      const current = timeLeftRef.current;
      const seconds = current > 0 ? current : durations[mode] * 60;
      if (current <= 0) {
        timeLeftRef.current = seconds;
        setTimeLeft(seconds);
      }
      endTimeRef.current = Date.now() + seconds * 1000;
      setIsRunning(true);
      onStartRef.current?.();
    } else {
      if (endTimeRef.current !== null) {
        const remaining = computeRemainingSeconds(endTimeRef.current, Date.now());
        timeLeftRef.current = remaining;
        setTimeLeft(remaining);
      }
      endTimeRef.current = null;
      setIsRunning(false);
    }
  }, [durations, isRunning, mode]);

  const resetTimer = useCallback(() => {
    endTimeRef.current = null;
    setIsRunning(false);
    const nextSeconds = durations[mode] * 60;
    timeLeftRef.current = nextSeconds;
    setTimeLeft(nextSeconds);
  }, [durations, mode]);

  return {
    mode,
    isRunning,
    timeLeft,
    switchMode,
    toggleTimer,
    resetTimer,
  };
}
