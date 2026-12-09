import { useState, useEffect, useCallback, useMemo } from 'react';
import { AmbientSoundType, Durations, PomodoroMode, Session, SessionHistoryByDate } from './types';
import {
  AMBIENT_SOUNDS,
  DEFAULT_DAILY_GOAL,
  DEFAULT_DURATIONS,
  MAX_HISTORY_DAYS,
  MODE_THEMES,
  formatTime,
  getTodayISODate,
} from './constants';
import { Bell, Settings, Moon, Sun, Volume2, VolumeX, Waves, X } from './components/icons';
import ModeSelector from './components/ModeSelector';
import TimerCard from './components/TimerCard';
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
  const [isDarkMode, setIsDarkMode] = usePersistentState<boolean>(
    'pomodoro-theme',
    getInitialDarkMode
  );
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
  const [currentTask, setCurrentTask] = usePersistentState<string>('pomodoro-current-task', '');
  const [showSettings, setShowSettings] = useState<boolean>(false);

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
        const nextTodayCount = (historyByDate[currentDay]?.length ?? 0) + 1;
        const newSession: Session = {
          id: createSessionId(),
          time: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
          duration: durations.pomodoro,
          task: currentTask.trim() || undefined,
        };

        setHistoryByDate((prev) =>
          pruneOldHistory({
            ...prev,
            [currentDay]: [...(prev[currentDay] ?? []), newSession],
          })
        );
        setLifetimeMinutes((prev) => prev + durations.pomodoro);
        setCurrentTask('');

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
      autoStartBreaks,
      autoStartPomodoros,
      currentTask,
      durations.pomodoro,
      historyByDate,
      playSound,
      setCurrentTask,
      setHistoryByDate,
      setLifetimeMinutes,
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

  // Ambient sound engine (Web Audio API)
  const shouldPlayAmbient =
    ambientSound !== 'none' &&
    (isPreviewingAmbient ||
      (isRunning && soundEnabled && (!ambientOnlyDuringFocus || mode === 'pomodoro')));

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
  const theme = MODE_THEMES[mode];
  const totalDuration = durations[mode] * 60;
  const progress = totalDuration > 0 ? ((totalDuration - timeLeft) / totalDuration) * 100 : 0;

  // Update browser tab title & throttled favicon
  useEffect(() => {
    document.title = `${formatTime(timeLeft)} · ${theme.titleSuffix}`;
    updateFavicon(progress, theme.accentHex);
  }, [timeLeft, theme.titleSuffix, theme.accentHex, progress, updateFavicon]);

  const handleSelectMode = useCallback(
    (newMode: PomodoroMode) => {
      if (newMode !== mode) {
        switchMode(newMode, false);
      }
    },
    [mode, switchMode]
  );

  const handleSkip = useCallback(() => {
    if (mode === 'pomodoro') {
      const nextCount = todaySessions.length + 1;
      const nextMode: PomodoroMode = nextCount % 4 === 0 ? 'longBreak' : 'shortBreak';
      switchMode(nextMode, false);
    } else {
      switchMode('pomodoro', false);
    }
  }, [mode, switchMode, todaySessions.length]);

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

  // Keyboard shortcuts (Space: toggle, R: reset, S: skip, Esc: close settings)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.key === 'Escape' && showSettings) {
        setShowSettings(false);
        return;
      }

      if (isEditable || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === 'Space') {
        e.preventDefault();
        toggleTimer();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        resetTimer();
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        handleSkip();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSkip, resetTimer, showSettings, toggleTimer]);

  const canAskNotifications =
    !notificationsEnabled &&
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission !== 'denied';

  return (
    <div
      className={`min-h-[100dvh] bg-gradient-to-br ${theme.pageBg} transition-colors duration-700 flex flex-col items-center justify-center px-4 py-6 sm:py-10 font-sans`}
    >
      <div className="w-full max-w-xl">
        {/* Header */}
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
                  className={shouldPlayAmbient ? 'text-rose-500 animate-pulse' : 'text-gray-400'}
                />
                <span>
                  {activeAmbientLabel}
                  {shouldPlayAmbient ? ' · Sonando' : ''}
                </span>
              </button>
            </div>
          )}
        </header>

        {/* Settings Panel */}
        {showSettings && (
          <SettingsPanel
            mode={mode}
            durations={durations}
            setDurations={setDurations}
            dailyGoal={dailyGoal}
            setDailyGoal={setDailyGoal}
            autoStartBreaks={autoStartBreaks}
            setAutoStartBreaks={setAutoStartBreaks}
            autoStartPomodoros={autoStartPomodoros}
            setAutoStartPomodoros={setAutoStartPomodoros}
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
        <ModeSelector mode={mode} onSelectMode={handleSelectMode} />

        {/* Main Timer Card */}
        <TimerCard
          mode={mode}
          timeLeft={timeLeft}
          progress={progress}
          isRunning={isRunning}
          currentTask={currentTask}
          todaySessionNumber={todaySessions.length + 1}
          onToggle={toggleTimer}
          onReset={resetTimer}
          onSkip={handleSkip}
        />

        {/* Task Input (editable even while running) */}
        {mode === 'pomodoro' && (
          <div className="mb-6 relative">
            <input
              type="text"
              value={currentTask}
              onChange={(e) => setCurrentTask(e.target.value)}
              placeholder="Escribe tu tarea actual..."
              aria-label="Tarea actual"
              maxLength={120}
              className={`w-full bg-white/75 dark:bg-gray-900/75 backdrop-blur-sm pl-4 pr-10 py-3 rounded-2xl text-center text-sm sm:text-base text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 border border-white/80 dark:border-gray-800 shadow-sm focus:ring-2 ${theme.ringFocus} focus:outline-none transition-colors`}
            />
            {currentTask && (
              <button
                type="button"
                onClick={() => setCurrentTask('')}
                aria-label="Limpiar tarea"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            )}
          </div>
        )}

        {/* Daily Stats */}
        <StatsGrid
          todayCount={todaySessions.length}
          todayMinutes={todayMinutes}
          lifetimeMinutes={lifetimeMinutes}
          dailyGoal={dailyGoal}
        />

        {/* Today's Session History */}
        <SessionHistory sessions={todaySessions} />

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
        </footer>
      </div>
    </div>
  );
}

export default App;
