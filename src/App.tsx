import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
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
  getModeTheme,
  getTodayISODate,
} from './constants';
import { BackupPayload, pruneOldHistory } from './utils/analytics';
import { TimerProvider, useTimerControl } from './context/TimerContext';
import {
  BarChart3,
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
import AnalyticsModal from './components/AnalyticsModal';
import StatsGrid from './components/StatsGrid';
import SessionHistory from './components/SessionHistory';
import SettingsPanel from './components/SettingsPanel';
import { usePersistentState } from './hooks/usePersistentState';
import { useAudio } from './hooks/useAudio';
import { useAmbientSound } from './hooks/useAmbientSound';
import { useNotification } from './hooks/useNotification';
import { useWakeLock } from './hooks/useWakeLock';

function getInitialDarkMode(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

interface AppShellProps {
  durations: Durations;
  setDurations: React.Dispatch<React.SetStateAction<Durations>>;
  dailyGoal: number;
  setDailyGoal: React.Dispatch<React.SetStateAction<number>>;
  autoStartBreaks: boolean;
  setAutoStartBreaks: React.Dispatch<React.SetStateAction<boolean>>;
  autoStartPomodoros: boolean;
  setAutoStartPomodoros: React.Dispatch<React.SetStateAction<boolean>>;
  autoZenOnFocus: boolean;
  setAutoZenOnFocus: React.Dispatch<React.SetStateAction<boolean>>;
  isDarkMode: boolean;
  setIsDarkMode: React.Dispatch<React.SetStateAction<boolean>>;
  themePreset: ThemePreset;
  setThemePreset: React.Dispatch<React.SetStateAction<ThemePreset>>;
  soundEnabled: boolean;
  setSoundEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  volume: number;
  setVolume: React.Dispatch<React.SetStateAction<number>>;
  ambientSound: AmbientSoundType;
  setAmbientSound: React.Dispatch<React.SetStateAction<AmbientSoundType>>;
  ambientVolume: number;
  setAmbientVolume: React.Dispatch<React.SetStateAction<number>>;
  ambientOnlyDuringFocus: boolean;
  setAmbientOnlyDuringFocus: React.Dispatch<React.SetStateAction<boolean>>;
  keepScreenAwake: boolean;
  setKeepScreenAwake: React.Dispatch<React.SetStateAction<boolean>>;
  historyByDate: SessionHistoryByDate;
  setHistoryByDate: React.Dispatch<React.SetStateAction<SessionHistoryByDate>>;
  lifetimeMinutes: number;
  setLifetimeMinutes: React.Dispatch<React.SetStateAction<number>>;
  todayDate: string;
  tasks: TaskItem[];
  setTasks: React.Dispatch<React.SetStateAction<TaskItem[]>>;
  activeTaskId: string | null;
  setActiveTaskId: React.Dispatch<React.SetStateAction<string | null>>;
  isCelebrating: boolean;
  isZenMode: boolean;
  setIsZenMode: React.Dispatch<React.SetStateAction<boolean>>;
  pendingNextMode: { mode: PomodoroMode; autoStart: boolean } | null;
  clearPendingNextMode: () => void;
  onTestSound: () => void;
}

/**
 * Main layout shell — subscribes ONLY to TimerControlContext (mode, isRunning),
 * NEVER to timeLeft, achieving 0 re-renders per second while the clock ticks.
 */
const AppShell: React.FC<AppShellProps> = React.memo(
  ({
    durations,
    setDurations,
    dailyGoal,
    setDailyGoal,
    autoStartBreaks,
    setAutoStartBreaks,
    autoStartPomodoros,
    setAutoStartPomodoros,
    autoZenOnFocus,
    setAutoZenOnFocus,
    isDarkMode,
    setIsDarkMode,
    themePreset,
    setThemePreset,
    soundEnabled,
    setSoundEnabled,
    volume,
    setVolume,
    ambientSound,
    setAmbientSound,
    ambientVolume,
    setAmbientVolume,
    ambientOnlyDuringFocus,
    setAmbientOnlyDuringFocus,
    keepScreenAwake,
    setKeepScreenAwake,
    historyByDate,
    setHistoryByDate,
    lifetimeMinutes,
    setLifetimeMinutes,
    todayDate,
    tasks,
    setTasks,
    activeTaskId,
    setActiveTaskId,
    isCelebrating,
    isZenMode,
    setIsZenMode,
    pendingNextMode,
    clearPendingNextMode,
    onTestSound,
  }) => {
    const { mode, isRunning, totalDuration, switchMode, toggleTimer, resetTimer } =
      useTimerControl();

    const [showSettings, setShowSettings] = useState(false);
    const [showAnalytics, setShowAnalytics] = useState(false);
    const [isPreviewingAmbient, setIsPreviewingAmbient] = useState(false);
    const [pendingFocusExit, setPendingFocusExit] = useState<PomodoroMode | null>(null);
    const [tasksCollapsed, setTasksCollapsed] = usePersistentState<boolean>(
      'pomodoro-tasks-collapsed',
      false
    );

    const { notificationsEnabled, requestPermission } = useNotification();

    // Apply queued mode switch after completion
    useEffect(() => {
      if (!pendingNextMode) return;
      switchMode(pendingNextMode.mode, pendingNextMode.autoStart);
      clearPendingNextMode();
    }, [pendingNextMode, switchMode, clearPendingNextMode]);

    // Keep screen awake while timer runs
    useWakeLock(isRunning && keepScreenAwake);

    // Stop ambient preview if settings close or ambient is disabled
    useEffect(() => {
      if (!showSettings || ambientSound === 'none') {
        setIsPreviewingAmbient(false);
      }
    }, [showSettings, ambientSound]);

    // Auto-enter Zen Mode when Focus starts (if enabled in Settings)
    const prevRunningRef = useRef<boolean>(isRunning);
    useEffect(() => {
      const justStarted = !prevRunningRef.current && isRunning;
      prevRunningRef.current = isRunning;
      if (justStarted && mode === 'pomodoro' && autoZenOnFocus) {
        setShowSettings(false);
        setShowAnalytics(false);
        setIsZenMode(true);
      }
    }, [autoZenOnFocus, isRunning, mode, setIsZenMode]);

    // Ambient sound engine — independent of alert chimes mute
    const shouldPlayAmbient =
      ambientSound !== 'none' &&
      (isPreviewingAmbient || (isRunning && (!ambientOnlyDuringFocus || mode === 'pomodoro')));

    useAmbientSound({
      sound: ambientSound,
      volume: ambientVolume,
      isPlaying: shouldPlayAmbient,
    });

    const theme = useMemo(() => getModeTheme(themePreset, mode), [themePreset, mode]);

    const todaySessions = useMemo<Session[]>(
      () => historyByDate[todayDate] ?? [],
      [historyByDate, todayDate]
    );
    const todayMinutes = useMemo(
      () => todaySessions.reduce((acc, s) => acc + s.duration, 0),
      [todaySessions]
    );
    const activeTask = useMemo(
      () => tasks.find((t) => t.id === activeTaskId) ?? null,
      [tasks, activeTaskId]
    );
    const activeAmbientLabel = useMemo(
      () => AMBIENT_SOUNDS.find((item) => item.id === ambientSound)?.label ?? '',
      [ambientSound]
    );

    // Mode & Focus Guard handlers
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

    const handleCancelFocusExit = useCallback(() => setPendingFocusExit(null), []);

    // Task handlers
    const handleAddTask = useCallback(
      (title: string, estimatedPomodoros: number) => {
        const newTask: TaskItem = {
          id: createId(),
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

    const handleToggleTasksCollapsed = useCallback(
      () => setTasksCollapsed((prev) => !prev),
      [setTasksCollapsed]
    );

    const handleToggleZenMode = useCallback(() => {
      setIsZenMode((prev) => {
        const next = !prev;
        if (next) {
          setShowSettings(false);
          setShowAnalytics(false);
        }
        return next;
      });
    }, [setIsZenMode]);

    const handleCloseSettings = useCallback(() => setShowSettings(false), []);
    const handleCloseAnalytics = useCallback(() => setShowAnalytics(false), []);
    const handleTogglePreviewAmbient = useCallback(
      () => setIsPreviewingAmbient((prev) => !prev),
      []
    );
    const handleResetStats = useCallback(() => {
      setHistoryByDate({});
      setLifetimeMinutes(0);
    }, [setHistoryByDate, setLifetimeMinutes]);

    const handleImportBackup = useCallback(
      (payload: BackupPayload) => {
        setHistoryByDate(payload.historyByDate);
        setLifetimeMinutes(payload.lifetimeMinutes);
        if (payload.tasks.length > 0) {
          setTasks(payload.tasks);
        }
        if (payload.dailyGoal) {
          setDailyGoal(payload.dailyGoal);
        }
      },
      [setDailyGoal, setHistoryByDate, setLifetimeMinutes, setTasks]
    );

    // Keyboard shortcuts (Space, R, S, Z, Esc)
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
          if (showAnalytics) {
            setShowAnalytics(false);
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

        if (pendingFocusExit || showAnalytics || isEditable || e.metaKey || e.ctrlKey || e.altKey) {
          return;
        }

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
    }, [
      handleSkip,
      handleToggleZenMode,
      isZenMode,
      pendingFocusExit,
      resetTimer,
      setIsZenMode,
      showAnalytics,
      showSettings,
      toggleTimer,
    ]);

    const canAskNotifications =
      !notificationsEnabled &&
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission !== 'denied';

    return (
      <div className="min-h-[100dvh] bg-[var(--apple-canvas)] text-[var(--apple-text)] transition-colors duration-500 flex flex-col items-center justify-center px-4 py-6 sm:py-10 relative">
        {/* Discreet Exit Zen Mode floating button (Frosted Vibrancy) */}
        <button
          type="button"
          onClick={handleToggleZenMode}
          tabIndex={isZenMode ? 0 : -1}
          aria-hidden={!isZenMode}
          className={`fixed top-4 right-4 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-medium apple-glass text-[var(--apple-text)] shadow-sm hover:opacity-90 apple-spring transition-all duration-300 active:scale-[0.97] cursor-pointer ${
            isZenMode
              ? 'opacity-100 translate-y-0 pointer-events-auto'
              : 'opacity-0 -translate-y-2 pointer-events-none'
          }`}
          aria-label="Salir del modo Zen (Z o Esc)"
          title="Salir del modo Zen (Z o Esc)"
        >
          <Minimize2 size={15} />
          Salir del modo Zen
        </button>

        <div className="w-full max-w-xl">
          {/* Header with smooth Zen transition */}
          <div
            className={`grid apple-spring transition-all duration-500 ${
              isZenMode
                ? 'grid-rows-[0fr] opacity-0 pointer-events-none'
                : 'grid-rows-[1fr] opacity-100'
            }`}
          >
            <div className="overflow-hidden">
              <header className="text-center mb-6 sm:mb-7 relative pt-1">
                <h1 className="text-2xl sm:text-[32px] font-semibold tracking-[-0.025em] leading-tight text-[var(--apple-text)] mb-1">
                  Pomodoro
                </h1>
                <p className="text-[var(--apple-text-secondary)] text-xs sm:text-[13px] font-medium">
                  Enfoque Total
                </p>

                <div className="absolute top-0 right-0 flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => setShowAnalytics(true)}
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[var(--apple-text-secondary)] hover:text-[var(--apple-text)] hover:bg-[var(--apple-fill)] transition-colors cursor-pointer"
                    aria-label="Estadísticas e historial"
                    title="Estadísticas e historial"
                  >
                    <BarChart3 size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleZenMode}
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[var(--apple-text-secondary)] hover:text-[var(--apple-text)] hover:bg-[var(--apple-fill)] transition-colors cursor-pointer"
                    aria-label="Activar modo Zen (Z)"
                    title="Modo Zen (Z)"
                  >
                    <Maximize2 size={17} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSoundEnabled(!soundEnabled)}
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[var(--apple-text-secondary)] hover:text-[var(--apple-text)] hover:bg-[var(--apple-fill)] transition-colors cursor-pointer"
                    aria-label={soundEnabled ? 'Silenciar alertas' : 'Activar alertas'}
                    title={soundEnabled ? 'Silenciar alertas' : 'Activar alertas'}
                  >
                    {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsDarkMode(!isDarkMode)}
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[var(--apple-text-secondary)] hover:text-[var(--apple-text)] hover:bg-[var(--apple-fill)] transition-colors cursor-pointer"
                    aria-label={isDarkMode ? 'Activar tema claro' : 'Activar tema oscuro'}
                    title={isDarkMode ? 'Tema claro' : 'Tema oscuro'}
                  >
                    {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSettings((prev) => !prev)}
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                      showSettings
                        ? 'text-[var(--apple-text)] bg-[var(--apple-fill)]'
                        : 'text-[var(--apple-text-secondary)] hover:text-[var(--apple-text)] hover:bg-[var(--apple-fill)]'
                    }`}
                    aria-label="Configuración"
                    aria-expanded={showSettings}
                    title="Configuración"
                  >
                    <Settings size={18} />
                  </button>
                </div>

                {canAskNotifications && (
                  <button
                    type="button"
                    onClick={requestPermission}
                    className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#FF9500]/12 text-[#B45309] dark:text-[#FF9F0A] border border-[#FF9500]/25 rounded-full text-xs font-medium hover:opacity-85 transition-opacity cursor-pointer"
                  >
                    <Bell size={14} />
                    Activar notificaciones de escritorio
                  </button>
                )}

                {ambientSound !== 'none' && (
                  <div className="mt-3 flex justify-center">
                    <button
                      type="button"
                      onClick={() => setShowSettings(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs apple-glass text-[var(--apple-text-secondary)] hover:text-[var(--apple-text)] transition-colors cursor-pointer"
                      title="Configurar sonido ambiente"
                    >
                      <Waves
                        size={13}
                        className={
                          shouldPlayAmbient
                            ? `${theme.softText} animate-pulse`
                            : 'text-[var(--apple-text-tertiary)]'
                        }
                      />
                      <span>
                        {activeAmbientLabel}
                        {shouldPlayAmbient ? ' · Sonando' : ''}
                      </span>
                    </button>
                  </div>
                )}
              </header>
            </div>
          </div>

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
              onTestSound={onTestSound}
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

          {/* Main Timer Card (ONLY component subscribed to 1Hz ticks) */}
          <TimerCard
            mode={mode}
            theme={theme}
            totalDuration={totalDuration}
            isRunning={isRunning}
            isCelebrating={isCelebrating}
            isZenMode={isZenMode}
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

          {/* Lower dashboard panels with smooth Zen transition */}
          <div
            className={`grid transition-all duration-500 ease-out ${
              isZenMode
                ? 'grid-rows-[0fr] opacity-0 pointer-events-none'
                : 'grid-rows-[1fr] opacity-100'
            }`}
          >
            <div className="overflow-hidden">
              {/* Collapsible Task List with Pomodoro Estimates */}
              <TaskList
                theme={theme}
                tasks={tasks}
                activeTaskId={activeTaskId}
                isCollapsed={tasksCollapsed}
                onToggleCollapse={handleToggleTasksCollapsed}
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
              <footer className="hidden sm:flex items-center justify-center gap-4 mt-6 text-[11px] text-[var(--apple-text-tertiary)] select-none">
                <span>
                  <kbd className="px-1.5 py-0.5 rounded-md bg-[var(--apple-surface)] border border-[var(--apple-hairline)]">
                    Espacio
                  </kbd>{' '}
                  Iniciar / Pausar
                </span>
                <span>
                  <kbd className="px-1.5 py-0.5 rounded-md bg-[var(--apple-surface)] border border-[var(--apple-hairline)]">
                    R
                  </kbd>{' '}
                  Reiniciar
                </span>
                <span>
                  <kbd className="px-1.5 py-0.5 rounded-md bg-[var(--apple-surface)] border border-[var(--apple-hairline)]">
                    S
                  </kbd>{' '}
                  Saltar
                </span>
                <span>
                  <kbd className="px-1.5 py-0.5 rounded-md bg-[var(--apple-surface)] border border-[var(--apple-hairline)]">
                    Z
                  </kbd>{' '}
                  Modo Zen
                </span>
              </footer>
            </div>
          </div>
        </div>

        {/* Focus Lock Confirmation Modal */}
        {pendingFocusExit && (
          <FocusGuardModal
            themePreset={themePreset}
            targetMode={pendingFocusExit}
            isRunning={isRunning}
            onCancel={handleCancelFocusExit}
            onConfirm={handleConfirmFocusExit}
          />
        )}

        {/* Analytics & Backup Modal */}
        {showAnalytics && (
          <AnalyticsModal
            theme={theme}
            themePreset={themePreset}
            historyByDate={historyByDate}
            lifetimeMinutes={lifetimeMinutes}
            dailyGoal={dailyGoal}
            durations={durations}
            tasks={tasks}
            onImportBackup={handleImportBackup}
            onClose={handleCloseAnalytics}
          />
        )}
      </div>
    );
  }
);

AppShell.displayName = 'AppShell';

function App() {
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
  const [keepScreenAwake, setKeepScreenAwake] = usePersistentState<boolean>(
    'pomodoro-wake-lock',
    true
  );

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
  const [isCelebrating, setIsCelebrating] = useState<boolean>(false);
  const [isZenMode, setIsZenMode] = useState<boolean>(false);
  const [pendingNextMode, setPendingNextMode] = useState<{
    mode: PomodoroMode;
    autoStart: boolean;
  } | null>(null);

  const celebrateTimeoutRef = useRef<number | null>(null);
  const { playSound } = useAudio(soundEnabled, volume);
  const { showNotification } = useNotification();

  // Detect midnight rollover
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

  // Cleanup celebration timer on unmount
  useEffect(() => {
    return () => {
      if (celebrateTimeoutRef.current !== null) {
        window.clearTimeout(celebrateTimeoutRef.current);
      }
    };
  }, []);

  const handleStartSound = useCallback(() => {
    playSound('start');
  }, [playSound]);

  const handleTestSound = useCallback(() => {
    playSound('test', true);
  }, [playSound]);

  const clearPendingNextMode = useCallback(() => {
    setPendingNextMode(null);
  }, []);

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
        const activeTitle = tasks.find((t) => t.id === activeTaskId)?.title.trim();
        const newSession: Session = {
          id: createId(),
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
      tasks,
    ]
  );

  return (
    <TimerProvider
      durations={durations}
      themePreset={themePreset}
      onComplete={handleTimerComplete}
      onStart={handleStartSound}
    >
      <AppShell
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
        isDarkMode={isDarkMode}
        setIsDarkMode={setIsDarkMode}
        themePreset={themePreset}
        setThemePreset={setThemePreset}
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
        keepScreenAwake={keepScreenAwake}
        setKeepScreenAwake={setKeepScreenAwake}
        historyByDate={historyByDate}
        setHistoryByDate={setHistoryByDate}
        lifetimeMinutes={lifetimeMinutes}
        setLifetimeMinutes={setLifetimeMinutes}
        todayDate={todayDate}
        tasks={tasks}
        setTasks={setTasks}
        activeTaskId={activeTaskId}
        setActiveTaskId={setActiveTaskId}
        isCelebrating={isCelebrating}
        isZenMode={isZenMode}
        setIsZenMode={setIsZenMode}
        pendingNextMode={pendingNextMode}
        clearPendingNextMode={clearPendingNextMode}
        onTestSound={handleTestSound}
      />
    </TimerProvider>
  );
}

export default App;
