import React from 'react';
import { PomodoroMode } from '../types';
import { ModeTheme, formatTime } from '../constants';
import { useTimerTick } from '../context/TimerContext';
import { Play, Pause, RotateCcw, SkipForward } from './icons';

interface TimerCardProps {
  mode: PomodoroMode;
  theme: ModeTheme;
  totalDuration: number;
  isRunning: boolean;
  isCelebrating: boolean;
  isZenMode: boolean;
  currentTask: string;
  todaySessionNumber: number;
  completedInCycle: number; // 0..3
  onToggle: () => void;
  onReset: () => void;
  onSkip: () => void;
}

const RING_RADIUS = 112;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const SPARKLE_ANGLES = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324];

const TimerCard: React.FC<TimerCardProps> = React.memo(({
  mode,
  theme,
  totalDuration,
  isRunning,
  isCelebrating,
  isZenMode,
  currentTask,
  todaySessionNumber,
  completedInCycle,
  onToggle,
  onReset,
  onSkip,
}) => {
  const timeLeft = useTimerTick();
  const progress = totalDuration > 0 ? ((totalDuration - timeLeft) / totalDuration) * 100 : 0;
  const clampedProgress = Math.max(0, Math.min(100, progress));
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - clampedProgress / 100);

  // Tip dot coordinates in SVG space (since SVG is -rotate-90, angle 0 is 12 o'clock)
  const tipAngle = (clampedProgress / 100) * 2 * Math.PI;
  const tipX = 128 + RING_RADIUS * Math.cos(tipAngle);
  const tipY = 128 + RING_RADIUS * Math.sin(tipAngle);
  const showTipDot = clampedProgress > 0.5 && clampedProgress < 99.8;

  return (
    <main
      className={`bg-white/85 dark:bg-gray-900/85 backdrop-blur-md rounded-3xl p-6 sm:p-10 mb-6 relative overflow-hidden border border-white/80 dark:border-gray-800/80 transition-all duration-500 ease-out ${
        isZenMode
          ? 'shadow-2xl shadow-gray-900/10 dark:shadow-black/50 sm:scale-[1.03]'
          : 'shadow-xl shadow-gray-900/5 dark:shadow-black/30 scale-100'
      }`}
    >
      {/* Top GPU-accelerated progress bar */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gray-100 dark:bg-gray-800">
        <div
          className={`h-full w-full origin-left ${theme.accentBg} transition-transform duration-500 ease-out`}
          style={{ transform: `scaleX(${clampedProgress / 100})` }}
        />
      </div>

      {/* Session subtitle pill */}
      <div className="flex items-center justify-center gap-2 mb-3">
        <span className={`w-2 h-2 rounded-full ${theme.dotBg} ${isRunning ? 'animate-pulse' : ''}`} />
        <span className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-300">
          {theme.label}
          {mode === 'pomodoro' ? ` · #${todaySessionNumber}` : ''}
        </span>
      </div>

      {/* 4-dot Pomodoro Cycle Indicator */}
      <div
        className="flex items-center justify-center gap-2 mb-4"
        aria-label={`Ciclo Pomodoro: ${completedInCycle} de 4 completados para descanso largo`}
        title={`${completedInCycle}/4 pomodoros para descanso largo`}
      >
        {[0, 1, 2, 3].map((idx) => {
          const isDone = idx < completedInCycle;
          const isCurrent = idx === completedInCycle && mode === 'pomodoro';
          return (
            <span
              key={idx}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                isDone
                  ? `w-6 ${theme.accentBg}`
                  : isCurrent
                    ? `w-6 ${theme.accentBg} ${isRunning ? 'opacity-80 animate-pulse' : 'opacity-35'}`
                    : 'w-2.5 bg-gray-200 dark:bg-gray-700'
              }`}
            />
          );
        })}
      </div>

      {/* Current task display */}
      <p className="text-center text-sm sm:text-base text-gray-500 dark:text-gray-400 h-6 mb-4 truncate px-4">
        {mode === 'pomodoro'
          ? currentTask.trim() || '¿En qué te vas a enfocar ahora?'
          : 'Respira hondo y recarga energía'}
      </p>

      {/* Circular SVG progress ring + Breathing Glow + Celebration + Digits */}
      <div className="relative mx-auto w-60 h-60 sm:w-68 sm:h-68 flex items-center justify-center mb-8">
        {/* Breathing ambient glow behind ring while running */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-6 rounded-full blur-2xl transition-opacity duration-700 ${theme.glowBg} ${
            isRunning ? 'opacity-100 animate-breathe' : 'opacity-0'
          }`}
        />

        {/* Completion celebration pulse + radial sparkles */}
        {isCelebrating && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div
              className={`absolute inset-4 rounded-full border-2 ${theme.softBorder} animate-celebrate-ring`}
            />
            {SPARKLE_ANGLES.map((deg) => (
              <span
                key={deg}
                className={`absolute top-1/2 left-1/2 w-2 h-2 rounded-full ${theme.accentBg} animate-sparkle`}
                style={{ '--angle': `${deg}deg` } as React.CSSProperties}
              />
            ))}
          </div>
        )}

        <svg
          className="w-full h-full -rotate-90 relative z-10"
          viewBox="0 0 256 256"
          aria-hidden="true"
        >
          <circle
            cx="128"
            cy="128"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="8"
            className={`${theme.ringTrack} transition-colors duration-500`}
          />
          <circle
            cx="128"
            cy="128"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={strokeDashoffset}
            className={`${theme.ringStroke} transition-[stroke-dashoffset,stroke] duration-500 ease-out`}
          />
          {showTipDot && (
            <circle
              cx={tipX}
              cy={tipY}
              r="5.5"
              className={`${theme.ringFill} transition-all duration-500 ease-out`}
            />
          )}
        </svg>

        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center">
          <div
            role="timer"
            aria-live="off"
            className="text-6xl sm:text-7xl font-extralight text-gray-900 dark:text-gray-50 tracking-tight tabular-nums select-none"
          >
            {formatTime(timeLeft)}
          </div>
          <span className="mt-2 text-xs uppercase tracking-widest text-gray-400 dark:text-gray-500 font-medium">
            {isCelebrating
              ? '¡Completado!'
              : isRunning
                ? 'En curso'
                : clampedProgress > 0
                  ? 'Pausado'
                  : 'Listo'}
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-3 sm:gap-4">
        <button
          type="button"
          onClick={onReset}
          className="bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-2xl p-4 sm:p-4.5 flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
          aria-label="Reiniciar temporizador (R)"
          title="Reiniciar (R)"
        >
          <RotateCcw size={22} />
        </button>

        <button
          type="button"
          onClick={onToggle}
          className={`${theme.buttonBg} rounded-2xl px-8 sm:px-11 py-4 sm:py-4.5 flex items-center gap-3 transition-all shadow-lg hover:scale-[1.02] active:scale-[0.98] cursor-pointer focus:outline-none focus-visible:ring-4 ${theme.ringFocus}`}
          aria-label={isRunning ? 'Pausar temporizador (Espacio)' : 'Iniciar temporizador (Espacio)'}
        >
          {isRunning ? (
            <>
              <Pause size={22} />
              <span className="font-semibold text-base sm:text-lg">Pausar</span>
            </>
          ) : (
            <>
              <Play size={22} />
              <span className="font-semibold text-base sm:text-lg">Iniciar</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onSkip}
          className="bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-2xl p-4 sm:p-4.5 flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
          aria-label="Saltar a la siguiente sesión (S)"
          title="Saltar sesión (S)"
        >
          <SkipForward size={22} />
        </button>
      </div>
    </main>
  );
});

TimerCard.displayName = 'TimerCard';

export default TimerCard;
