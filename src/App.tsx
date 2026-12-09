import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  AmbientSoundType,
  Durations,
  PomodoroMode,
  Session,
  SessionHistoryByDate,
  TaskItem,
  ThemePreset,
} from './types';
import {
  AMBIENT_SOUNDS,
  DEFAULT_DAILY_GOAL,
  DEFAULT_DURATIONS,
  MAX_HISTORY_DAYS,
  formatTime,
  getModeTheme,
  getTodayISODate,
} from './constants';
import {
  Bell,
  Maximize2,
  Minimize2,
  Moon,
  Settings,
  Sun,
  Volume2,
  VolumeX,
  Waves,
} from './components/icons';
import ModeSelector from './components/ModeSelector';
import TimerCard from './components/TimerCard';
import TaskList from './components/TaskList';
import FocusGuardModal from './components/FocusGuardModal';
import StatsGrid from './components/StatsGrid';
import SessionHistory from './components/SessionHistory';
import SettingsPanel from './components/SettingsPanel';
import { usePersistentState } from './hooks/usePersistentState';
import { useAudio } from './hooks/useAudio';
import { useAmbientSound } from './hooks/useAmbientSound';
import { useNotification } from './hooks/useNotification';
import { useFavicon } from './hooks/useFavicon';
import { useWakeLock } from './hooks/useWakeLock';
import { usePomodoroTimer } from './hooks/usePomodoroTimer';

function getInitialDarkMode(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function pruneOldHistory(history: SessionHistoryByDate): SessionHistoryByDate {
  const keys = Object.keys(history).sort();
  if (keys.length <= MAX_HISTORY_DAYS) return history;
  const pruned: SessionHistoryByDate = {};
  for (const key of keys.slice(-MAX_HISTORY_DAYS)) {
    pruned[key] = history[key];
  }
  return pruned;
}

function createSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function App() {
  // Settings & preferences
  const [durations, setDurations] = usePersistentState<Durations>(
    'pomodoro-durations',
    DEFAULT_DURATIONS
  );
  const [dailyGoal, setDailyGoal] = usePersistentState<number>(
    'pomodoro-daily-goal',
    DEFAULT_DAILY_GOAL
  );
  const [autoStartBreaks, setAutoStartBreaks] = usePersistentState<boolean>(
    'pomodoro-autostart-breaks',
    true
  );
  const [autoStartPomodoros, setAutoStartPomodoros] = usePersistentState<boolean>(
    'pomodoro-autostart-pomodoros',
    false
  );
  const [autoZenOnFocus, setAutoZenOnFocus] = usePersistentState<boolean>(
    'pomodoro-auto-zen',
    false
  );
  const [isDarkMode, setIsDarkMode] = usePersistentState<boolean>(
    'pomodoro-theme',
    getInitialDarkMode
  );
  const [themePreset, setThemePreset] = usePersistentState<ThemePreset>(
    'pomodoro-color-preset',
    'classic'
  );
  const [isCelebrating, setIsCelebrating] = useState<boolean>(false);
  const celebrateTimeoutRef = useRef<number | null>(null);
  const [soundEnabled, setSoundEnabled] = usePersistentState<boolean>(
    'pomodoro-sound-enabled',
    true
  );
  const [volume, setVolume] = usePersistentState<number>('pomodoro-sound-volume', 0.8);
  const [ambientSound, setAmbientSound] = usePersistentState<AmbientSoundType>(
    'pomodoro-ambient-sound',
    'none'
  );
  const [ambientVolume, setAmbientVolume] = usePersistentState<number>(
    'pomodoro-ambient-volume',
    0.45
  );
  const [ambientOnlyDuringFocus, setAmbientOnlyDuringFocus] = usePersistentState<boolean>(
    'pomodoro-ambient-focus-only',
    true
  );
  const [isPreviewingAmbient, setIsPreviewingAmbient] = useState<boolean>(false);
  const [keepScreenAwake, setKeepScreenAwake] = usePersistentState<boolean>(
    'pomodoro-wake-lock',
    true
  );

  // History & task state
  const [todayDate, setTodayDate] = useState<string>(() => getTodayISODate());
  const [historyByDate, setHistoryByDate] = usePersistentState<SessionHistoryByDate>(
    'pomodoro-history-v2',
    {}
  );
  const [lifetimeMinutes, setLifetimeMinutes] = usePersistentState<number>(
    'pomodoro-focus-time',
    0
  );
  const [tasks, setTasks] = usePersistentState<TaskItem[]>('pomodoro-tasks-v1', []);
  const [activeTaskId, setActiveTaskId] = usePersistentState<string | null>(
    'pomodoro-active-task-id',
    null
  );
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [isZenMode, setIsZenMode] = useState<boolean>(false);
  const [pendingFocusExit, setPendingFocusExit] = useState<PomodoroMode | null>(null);

  const activeTask = useMemo(
    () => tasks.find((t) => t.id === activeTaskId) ?? null,
    [tasks, activeTaskId]
  );

  // Hooks
  const { playSound } = useAudio(soundEnabled, volume);
  const { notificationsEnabled, requestPermission, showNotification } = useNotification();
  const { updateFavicon } = useFavicon();

  const todaySessions = useMemo<Session[]>(
    () => historyByDate[todayDate] ?? [],
    [historyByDate, todayDate]
  );

  const todayMinutes = useMemo(
    () => todaySessions.reduce((acc, s) => acc + s.duration, 0),
    [todaySessions]
  );

  // Detect midnight date rollover
  useEffect(() => {
    const checkDate = () => {
      const current = getTodayISODate();
      setTodayDate((prev) => (prev !== current ? current : prev));
    };
    const id = window.setInterval(checkDate, 60_000);
    document.addEventListener('visibilitychange', checkDate);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', checkDate);
    };
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  // Cleanup celebration timeout on unmount
  useEffect(() => {
    return () => {
      if (celebrateTimeoutRef.current !== null) {
        window.clearTimeout(celebrateTimeoutRef.current);
      }
    };
  }, []);

  // Complete session handler
  const handleStartSound = useCallback(() => {
    playSound('start');
  }, [playSound]);

  // We need a stable ref-like callback to switchMode after completion, so we define onComplete below timer or via callback
  const [pendingNextMode, setPendingNextMode] = useState<{
    mode: PomodoroMode;
    autoStart: boolean;
  } | null>(null);

  const handleTimerComplete = useCallback(
    (completedMode: PomodoroMode) => {
      playSound('complete');
      const currentDay = getTodayISODate();
      setTodayDate(currentDay);

      if (completedMode === 'pomodoro') {
        setIsCelebrating(true);
        if (celebrateTimeoutRef.current !== null) {
          window.clearTimeout(celebrateTimeoutRef.current);
        }
        celebrateTimeoutRef.current = window.setTimeout(() => {
          setIsCelebrating(false);
          celebrateTimeoutRef.current = null;
        }, 1800);

        if (autoZenOnFocus) {
          setIsZenMode(false);
        }

        const nextTodayCount = (historyByDate[currentDay]?.length ?? 0) + 1;
        const activeTitle = activeTask?.title.trim();
        const newSession: Session = {
          id: createSessionId(),
          time: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
          duration: durations.pomodoro,
          task: activeTitle || undefined,
        };

        setHistoryByDate((prev) =>
          pruneOldHistory({
            ...prev,
            [currentDay]: [...(prev[currentDay] ?? []), newSession],
          })
        );
        setLifetimeMinutes((prev) => prev + durations.pomodoro);

        if (activeTaskId) {
          setTasks((prev) =>
            prev.map((task) =>
              task.id === activeTaskId
                ? { ...task, completedPomodoros: task.completedPomodoros + 1 }
                : task
            )
          );
        }

        const isLongBreakNext = nextTodayCount % 4 === 0;
        showNotification(
          '¡Pomodoro completado!',
          `Sesión #${nextTodayCount} finalizada. ${
            isLongBreakNext ? 'Tiempo de un descanso largo.' : 'Hora de un breve descanso.'
          }`
        );

        setPendingNextMode({
          mode: isLongBreakNext ? 'longBreak' : 'shortBreak',
          autoStart: autoStartBreaks,
        });
      } else {
        const breakLabel = completedMode === 'shortBreak' ? 'corto' : 'largo';
        showNotification(
          'Descanso terminado',
          `Tu descanso ${breakLabel} ha finalizado. ¡Listo para volver al enfoque!`
        );
        setPendingNextMode({
          mode: 'pomodoro',
          autoStart: autoStartPomodoros,
        });
      }
    },
    [
      activeTask,
      activeTaskId,
      autoStartBreaks,
      autoStartPomodoros,
      autoZenOnFocus,
      durations.pomodoro,
      historyByDate,
      playSound,
      setHistoryByDate,
      setLifetimeMinutes,
      setTasks,
      showNotification,
    ]
  );

  const { mode, isRunning, timeLeft, switchMode, toggleTimer, resetTimer } = usePomodoroTimer({
    durations,
    onComplete: handleTimerComplete,
    onStart: handleStartSound,
  });

  // Apply queued mode switch cleanly
  useEffect(() => {
    if (!pendingNextMode) return;
    switchMode(pendingNextMode.mode, pendingNextMode.autoStart);
    setPendingNextMode(null);
  }, [pendingNextMode, switchMode]);

  // Keep screen awake while timer runs (if enabled & supported)
  useWakeLock(isRunning && keepScreenAwake);

  // Stop ambient preview if settings close or sound is turned off
  useEffect(() => {
    if (!showSettings || ambientSound === 'none') {
      setIsPreviewingAmbient(false);
    }
  }, [showSettings, ambientSound]);

  // Auto-enter Zen Mode when a Focus session starts (if enabled in Settings)
  const prevRunningRef = useRef<boolean>(isRunning);
  useEffect(() => {
    const justStarted = !prevRunningRef.current && isRunning;
    prevRunningRef.current = isRunning;
    if (justStarted && mode === 'pomodoro' && autoZenOnFocus) {
      setShowSettings(false);
      setIsZenMode(true);
    }
  }, [autoZenOnFocus, isRunning, mode]);

  // Ambient sound engine (Web Audio API) — independent of alert chimes mute
  const shouldPlayAmbient =
    ambientSound !== 'none' &&
    (isPreviewingAmbient || (isRunning && (!ambientOnlyDuringFocus || mode === 'pomodoro')));

  useAmbientSound({
    sound: ambientSound,
    volume: ambientVolume,
    isPlaying: shouldPlayAmbient,
  });

  const activeAmbientLabel = useMemo(
    () => AMBIENT_SOUNDS.find((item) => item.id === ambientSound)?.label ?? '',
    [ambientSound]
  );

  // Derived progress & theme
  const theme = useMemo(() => getModeTheme(themePreset, mode), [themePreset, mode]);
  const totalDuration = durations[mode] * 60;
  const progress = totalDuration > 0 ? ((totalDuration - timeLeft) / totalDuration) * 100 : 0;

  // Update browser tab title, throttled favicon, and PWA theme-color meta tag
  useEffect(() => {
    document.title = `${formatTime(timeLeft)} · ${theme.titleSuffix}`;
    updateFavicon(progress, theme.accentHex);
    const metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (metaTheme && metaTheme.content !== theme.accentHex) {
      metaTheme.content = theme.accentHex;
    }
  }, [timeLeft, theme.titleSuffix, theme.accentHex, progress, updateFavicon]);

  const handleSelectMode = useCallback(
    (newMode: PomodoroMode) => {
      if (newMode === mode) return;
      if (mode === 'pomodoro') {
        setPendingFocusExit(newMode);
        return;
      }
      switchMode(newMode, false);
    },
    [mode, switchMode]
  );

  const handleSkip = useCallback(() => {
    if (mode === 'pomodoro') {
      const nextCount = todaySessions.length + 1;
      const nextMode: PomodoroMode = nextCount % 4 === 0 ? 'longBreak' : 'shortBreak';
      setPendingFocusExit(nextMode);
    } else {
      switchMode('pomodoro', false);
    }
  }, [mode, switchMode, todaySessions.length]);

  const handleConfirmFocusExit = useCallback(() => {
    if (!pendingFocusExit) return;
    switchMode(pendingFocusExit, false);
    setPendingFocusExit(null);
  }, [pendingFocusExit, switchMode]);

  const handleCancelFocusExit = useCallback(() => {
    setPendingFocusExit(null);
  }, []);

  // Task handlers
  const handleAddTask = useCallback(
    (title: string, estimatedPomodoros: number) => {
      const newTask: TaskItem = {
        id: createSessionId(),
        title,
        estimatedPomodoros,
        completedPomodoros: 0,
        completed: false,
        createdAt: Date.now(),
      };
      setTasks((prev) => [newTask, ...prev]);
      if (!activeTaskId) {
        setActiveTaskId(newTask.id);
      }
    },
    [activeTaskId, setActiveTaskId, setTasks]
  );

  const handleToggleTaskComplete = useCallback(
    (id: string) => {
      setTasks((prev) =>
        prev.map((task) => (task.id === id ? { ...task, completed: !task.completed } : task))
      );
    },
    [setTasks]
  );

  const handleUpdateTaskEstimate = useCallback(
    (id: string, delta: number) => {
      setTasks((prev) =>
        prev.map((task) =>
          task.id === id
            ? {
                ...task,
                estimatedPomodoros: Math.max(1, Math.min(12, task.estimatedPomodoros + delta)),
              }
            : task
        )
      );
    },
    [setTasks]
  );

  const handleDeleteTask = useCallback(
    (id: string) => {
      setTasks((prev) => prev.filter((task) => task.id !== id));
      if (activeTaskId === id) {
        setActiveTaskId(null);
      }
    },
    [activeTaskId, setActiveTaskId, setTasks]
  );

  const handleClearCompletedTasks = useCallback(() => {
    setTasks((prev) => {
      const remaining = prev.filter((task) => !task.completed);
      if (activeTaskId && !remaining.some((t) => t.id === activeTaskId)) {
        setActiveTaskId(null);
      }
      return remaining;
    });
  }, [activeTaskId, setActiveTaskId, setTasks]);

  const handleToggleZenMode = useCallback(() => {
    setIsZenMode((prev) => {
      const next = !prev;
      if (next) setShowSettings(false);
      return next;
    });
  }, []);

  const handleCloseSettings = useCallback(() => setShowSettings(false), []);
  const handleTogglePreviewAmbient = useCallback(
    () => setIsPreviewingAmbient((prev) => !prev),
    []
  );
  const handleTestSound = useCallback(() => playSound('test', true), [playSound]);
  const handleResetStats = useCallback(() => {
    setHistoryByDate({});
    setLifetimeMinutes(0);
  }, [setHistoryByDate, setLifetimeMinutes]);

  // Keyboard shortcuts (Space: toggle, R: reset, S: skip, Z: Zen mode, Esc: close modal/settings/zen)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (pendingFocusExit) {
          setPendingFocusExit(null);
          return;
        }
        if (showSettings) {
          setShowSettings(false);
          return;
        }
        if (isZenMode) {
          setIsZenMode(false);
          return;
        }
      }

      if (pendingFocusExit || isEditable || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === 'Space') {
        e.preventDefault();
        toggleTimer();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        resetTimer();
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        handleSkip();
      } else if (e.key === 'z' || e.key === 'Z') {
        e.preventDefault();
        handleToggleZenMode();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSkip, handleToggleZenMode, isZenMode, pendingFocusExit, resetTimer, showSettings, toggleTimer]);

  const canAskNotifications =
    !notificationsEnabled &&
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission !== 'denied';

  return (
    <div
      className={`min-h-[100dvh] bg-gradient-to-br ${theme.pageBg} transition-colors duration-700 flex flex-col items-center justify-center px-4 py-6 sm:py-10 font-sans relative`}
    >
      {/* Discreet Exit Zen Mode floating button */}
      {isZenMode && (
        <button
          type="button"
          onClick={handleToggleZenMode}
          className="fixed top-4 right-4 z-40 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium bg-white/80 dark:bg-gray-900/80 backdrop-blur-md text-gray-600 dark:text-gray-300 border border-gray-200/70 dark:border-gray-800 shadow-sm hover:bg-white dark:hover:bg-gray-800 transition-colors cursor-pointer"
          aria-label="Salir del modo Zen (Z o Esc)"
          title="Salir del modo Zen (Z o Esc)"
        >
          <Minimize2 size={15} />
          Salir del modo Zen
        </button>
      )}

      <div className="w-full max-w-xl">
        {/* Header (hidden in Zen Mode) */}
        {!isZenMode && (
          <header className="text-center mb-6 sm:mb-8 relative">
            <h1 className="text-3xl sm:text-4xl font-light tracking-tight text-gray-900 dark:text-gray-50 mb-1">
              Pomodoro
            </h1>
            <p className="text-gray-500 dark:text-gray-400 text-xs sm:text-sm">
              Técnica Pomodoro · Enfoque Total
            </p>

            <div className="absolute top-0 right-0 flex items-center gap-1">
              <button
                type="button"
                onClick={handleToggleZenMode}
                className="p-2 rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-white/60 dark:hover:bg-gray-800/60 transition-colors cursor-pointer"
                aria-label="Activar modo Zen (Z)"
                title="Modo Zen (Z)"
              >
                <Maximize2 size={18} />
              </button>
              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className="p-2 rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-white/60 dark:hover:bg-gray-800/60 transition-colors cursor-pointer"
                aria-label={soundEnabled ? 'Silenciar sonidos' : 'Activar sonidos'}
                title={soundEnabled ? 'Silenciar sonidos' : 'Activar sonidos'}
              >
                {soundEnabled ? <Volume2 size={19} /> : <VolumeX size={19} />}
              </button>
              <button
                type="button"
                onClick={() => setIsDarkMode(!isDarkMode)}
                className="p-2 rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-white/60 dark:hover:bg-gray-800/60 transition-colors cursor-pointer"
                aria-label={isDarkMode ? 'Activar tema claro' : 'Activar tema oscuro'}
                title={isDarkMode ? 'Tema claro' : 'Tema oscuro'}
              >
                {isDarkMode ? <Sun size={19} /> : <Moon size={19} />}
              </button>
              <button
                type="button"
                onClick={() => setShowSettings((prev) => !prev)}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  showSettings
                    ? 'text-gray-900 dark:text-white bg-white/80 dark:bg-gray-800'
                    : 'text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-white/60 dark:hover:bg-gray-800/60'
                }`}
                aria-label="Configuración"
                aria-expanded={showSettings}
                title="Configuración"
              >
                <Settings size={19} />
              </button>
            </div>

            {canAskNotifications && (
              <button
                type="button"
                onClick={requestPermission}
                className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/50 rounded-full text-xs sm:text-sm hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors cursor-pointer"
              >
                <Bell size={15} />
                Activar notificaciones de escritorio
              </button>
            )}

            {ambientSound !== 'none' && (
              <div className="mt-3 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowSettings(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-white/70 dark:bg-gray-900/70 text-gray-600 dark:text-gray-300 border border-gray-200/70 dark:border-gray-800 hover:bg-white dark:hover:bg-gray-800 transition-colors cursor-pointer"
                  title="Configurar sonido ambiente"
                >
                  <Waves
                    size={13}
                    className={shouldPlayAmbient ? `${theme.softText} animate-pulse` : 'text-gray-400'}
                  />
                  <span>
                    {activeAmbientLabel}
                    {shouldPlayAmbient ? ' · Sonando' : ''}
                  </span>
                </button>
              </div>
            )}
          </header>
        )}

        {/* Settings Panel */}
        {!isZenMode && showSettings && (
          <SettingsPanel
            theme={theme}
            themePreset={themePreset}
            setThemePreset={setThemePreset}
            durations={durations}
            setDurations={setDurations}
            dailyGoal={dailyGoal}
            setDailyGoal={setDailyGoal}
            autoStartBreaks={autoStartBreaks}
            setAutoStartBreaks={setAutoStartBreaks}
            autoStartPomodoros={autoStartPomodoros}
            setAutoStartPomodoros={setAutoStartPomodoros}
            autoZenOnFocus={autoZenOnFocus}
            setAutoZenOnFocus={setAutoZenOnFocus}
            soundEnabled={soundEnabled}
            setSoundEnabled={setSoundEnabled}
            volume={volume}
            setVolume={setVolume}
            ambientSound={ambientSound}
            setAmbientSound={setAmbientSound}
            ambientVolume={ambientVolume}
            setAmbientVolume={setAmbientVolume}
            ambientOnlyDuringFocus={ambientOnlyDuringFocus}
            setAmbientOnlyDuringFocus={setAmbientOnlyDuringFocus}
            isPreviewingAmbient={isPreviewingAmbient}
            onTogglePreviewAmbient={handleTogglePreviewAmbient}
            keepScreenAwake={keepScreenAwake}
            setKeepScreenAwake={setKeepScreenAwake}
            onTestSound={handleTestSound}
            onResetStats={handleResetStats}
            onClose={handleCloseSettings}
          />
        )}

        {/* Mode Selector */}
        <ModeSelector
          mode={mode}
          themePreset={themePreset}
          focusLocked={mode === 'pomodoro'}
          onSelectMode={handleSelectMode}
        />

        {/* Main Timer Card */}
        <TimerCard
          mode={mode}
          theme={theme}
          timeLeft={timeLeft}
          progress={progress}
          isRunning={isRunning}
          isCelebrating={isCelebrating}
          currentTask={
            activeTask
              ? `${activeTask.title} (${activeTask.completedPomodoros}/${activeTask.estimatedPomodoros})`
              : ''
          }
          todaySessionNumber={todaySessions.length + 1}
          completedInCycle={todaySessions.length % 4}
          onToggle={toggleTimer}
          onReset={resetTimer}
          onSkip={handleSkip}
        />

        {!isZenMode && (
          <>
            {/* Integrated Task List with Pomodoro Estimates */}
            <TaskList
              theme={theme}
              tasks={tasks}
              activeTaskId={activeTaskId}
              onSelectTask={setActiveTaskId}
              onAddTask={handleAddTask}
              onToggleComplete={handleToggleTaskComplete}
              onUpdateEstimate={handleUpdateTaskEstimate}
              onDeleteTask={handleDeleteTask}
              onClearCompleted={handleClearCompletedTasks}
            />

            {/* Daily Stats */}
            <StatsGrid
              theme={theme}
              todayCount={todaySessions.length}
              todayMinutes={todayMinutes}
              lifetimeMinutes={lifetimeMinutes}
              dailyGoal={dailyGoal}
            />

            {/* Today's Session History */}
            <SessionHistory theme={theme} sessions={todaySessions} />

            {/* Subtle keyboard shortcuts hint (desktop) */}
            <footer className="hidden sm:flex items-center justify-center gap-4 mt-6 text-[11px] text-gray-400 dark:text-gray-500 select-none">
              <span>
                <kbd className="px-1.5 py-0.5 rounded bg-white/70 dark:bg-gray-900/70 border border-gray-200 dark:border-gray-800 font-mono">
                  Espacio
                </kbd>{' '}
                Iniciar / Pausar
              </span>
              <span>
                <kbd className="px-1.5 py-0.5 rounded bg-white/70 dark:bg-gray-900/70 border border-gray-200 dark:border-gray-800 font-mono">
                  R
                </kbd>{' '}
                Reiniciar
              </span>
              <span>
                <kbd className="px-1.5 py-0.5 rounded bg-white/70 dark:bg-gray-900/70 border border-gray-200 dark:border-gray-800 font-mono">
                  S
                </kbd>{' '}
                Saltar
              </span>
              <span>
                <kbd className="px-1.5 py-0.5 rounded bg-white/70 dark:bg-gray-900/70 border border-gray-200 dark:border-gray-800 font-mono">
                  Z
                </kbd>{' '}
                Modo Zen
              </span>
            </footer>
          </>
        )}
      </div>

      {/* Focus Lock Confirmation Modal */}
      {pendingFocusExit && (
        <FocusGuardModal
          themePreset={themePreset}
          targetMode={pendingFocusExit}
          timeLeft={timeLeft}
          isRunning={isRunning}
          onCancel={handleCancelFocusExit}
          onConfirm={handleConfirmFocusExit}
        />
      )}
    </div>
  );
}

export default App;
