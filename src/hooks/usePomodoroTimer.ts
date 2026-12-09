import { useState, useEffect, useCallback, useRef } from 'react';
import { Durations, PersistedTimerState, PomodoroMode } from '../types';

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
      const remaining = Math.max(0, Math.ceil((parsed.endTime - Date.now()) / 1000));
      if (remaining > 0) {
        return {
          mode,
          isRunning: true,
          endTime: parsed.endTime,
          remainingSeconds: remaining,
        };
      }
      // Expired while page was closed: reset cleanly to the mode's duration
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

interface UsePomodoroTimerOptions {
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
  const onCompleteRef = useRef(onComplete);
  const onStartRef = useRef(onStart);
  const prevDurationRef = useRef<number>(durations[initial.current.mode]);
  const prevModeRef = useRef<PomodoroMode>(initial.current.mode);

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

  // Only reset timeLeft if the user changed the duration of the active mode while NOT running
  // and the timer was not partially paused (or if duration changed explicitly)
  useEffect(() => {
    const currentDuration = durations[mode];
    const durationChanged = prevDurationRef.current !== currentDuration && prevModeRef.current === mode;
    prevDurationRef.current = currentDuration;
    prevModeRef.current = mode;

    if (durationChanged && !isRunning) {
      endTimeRef.current = null;
      setTimeLeft(currentDuration * 60);
    }
  }, [durations, mode, isRunning]);

  // Drift-free countdown driven by Date.now() + visibilitychange sync
  useEffect(() => {
    if (!isRunning) return;

    if (endTimeRef.current === null) {
      endTimeRef.current = Date.now() + timeLeft * 1000;
    }

    const syncTick = () => {
      if (endTimeRef.current === null) return;
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setTimeLeft((prev) => (prev !== remaining ? remaining : prev));

      if (remaining <= 0) {
        endTimeRef.current = null;
        setIsRunning(false);
        onCompleteRef.current(mode);
      }
    };

    const intervalId = window.setInterval(syncTick, 250);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncTick();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
    // Intentionally excluding timeLeft so the interval doesn't reset every second
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, mode]);

  const switchMode = useCallback(
    (newMode: PomodoroMode, autoStart = false) => {
      const nextSeconds = durations[newMode] * 60;
      prevModeRef.current = newMode;
      prevDurationRef.current = durations[newMode];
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
    setIsRunning((prev) => {
      if (!prev) {
        const seconds = timeLeft > 0 ? timeLeft : durations[mode] * 60;
        if (timeLeft <= 0) setTimeLeft(seconds);
        endTimeRef.current = Date.now() + seconds * 1000;
        onStartRef.current?.();
        return true;
      } else {
        if (endTimeRef.current !== null) {
          const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
          setTimeLeft(remaining);
        }
        endTimeRef.current = null;
        return false;
      }
    });
  }, [durations, mode, timeLeft]);

  const resetTimer = useCallback(() => {
    endTimeRef.current = null;
    setIsRunning(false);
    setTimeLeft(durations[mode] * 60);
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
