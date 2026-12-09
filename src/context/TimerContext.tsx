import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { Durations, PomodoroMode, ThemePreset } from '../types';
import { formatTime, getModeTheme } from '../constants';
import { usePomodoroTimer } from '../hooks/usePomodoroTimer';
import { useFavicon } from '../hooks/useFavicon';

interface TimerControlValue {
  mode: PomodoroMode;
  isRunning: boolean;
  totalDuration: number;
  switchMode: (newMode: PomodoroMode, autoStart?: boolean) => void;
  toggleTimer: () => void;
  resetTimer: () => void;
}

const TimerControlContext = createContext<TimerControlValue | null>(null);
const TimerTickContext = createContext<number>(0);

interface TimerProviderProps {
  durations: Durations;
  themePreset: ThemePreset;
  onComplete: (completedMode: PomodoroMode) => void;
  onStart?: () => void;
  children: React.ReactNode;
}

/**
 * Zero-UI subscriber that updates document.title and favicon on tick
 * without causing the parent App tree to re-render every second.
 */
const TimerDocumentSync: React.FC<{
  mode: PomodoroMode;
  themePreset: ThemePreset;
  totalDuration: number;
}> = ({ mode, themePreset, totalDuration }) => {
  const timeLeft = useContext(TimerTickContext);
  const { updateFavicon } = useFavicon();
  const theme = useMemo(() => getModeTheme(themePreset, mode), [themePreset, mode]);
  const progress = totalDuration > 0 ? ((totalDuration - timeLeft) / totalDuration) * 100 : 0;

  useEffect(() => {
    document.title = `${formatTime(timeLeft)} · ${theme.titleSuffix}`;
    updateFavicon(progress, theme.accentHex);
  }, [timeLeft, theme.titleSuffix, theme.accentHex, progress, updateFavicon]);

  useEffect(() => {
    const metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (metaTheme && metaTheme.content !== theme.accentHex) {
      metaTheme.content = theme.accentHex;
    }
  }, [theme.accentHex]);

  return null;
};

export const TimerProvider: React.FC<TimerProviderProps> = ({
  durations,
  themePreset,
  onComplete,
  onStart,
  children,
}) => {
  const { mode, isRunning, timeLeft, switchMode, toggleTimer, resetTimer } = usePomodoroTimer({
    durations,
    onComplete,
    onStart,
  });

  const totalDuration = durations[mode] * 60;

  const controlValue = useMemo<TimerControlValue>(
    () => ({
      mode,
      isRunning,
      totalDuration,
      switchMode,
      toggleTimer,
      resetTimer,
    }),
    [mode, isRunning, totalDuration, switchMode, toggleTimer, resetTimer]
  );

  return (
    <TimerControlContext.Provider value={controlValue}>
      <TimerTickContext.Provider value={timeLeft}>
        <TimerDocumentSync
          mode={mode}
          themePreset={themePreset}
          totalDuration={totalDuration}
        />
        {children}
      </TimerTickContext.Provider>
    </TimerControlContext.Provider>
  );
};

export function useTimerControl(): TimerControlValue {
  const ctx = useContext(TimerControlContext);
  if (!ctx) throw new Error('useTimerControl must be used inside TimerProvider');
  return ctx;
}

export function useTimerTick(): number {
  return useContext(TimerTickContext);
}
