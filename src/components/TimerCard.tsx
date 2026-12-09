import React from 'react';
import { PomodoroMode } from '../types';
import { MODE_THEMES, formatTime } from '../constants';
import { Play, Pause, RotateCcw, SkipForward } from './icons';

interface TimerCardProps {
  mode: PomodoroMode;
  timeLeft: number;
  progress: number;
  isRunning: boolean;
  currentTask: string;
  todaySessionNumber: number;
  onToggle: () => void;
  onReset: () => void;
  onSkip: () => void;
}

const RING_RADIUS = 112;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const TimerCard: React.FC<TimerCardProps> = ({
  mode,
  timeLeft,
  progress,
  isRunning,
  currentTask,
  todaySessionNumber,
  onToggle,
  onReset,
  onSkip,
}) => {
  const theme = MODE_THEMES[mode];
  const clampedProgress = Math.max(0, Math.min(100, progress));
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - clampedProgress / 100);

  return (
    <main className="bg-white/85 dark:bg-gray-900/85 backdrop-blur-md rounded-3xl p-6 sm:p-10 mb-6 relative overflow-hidden shadow-xl shadow-gray-900/5 dark:shadow-black/30 border border-white/80 dark:border-gray-800/80 transition-colors duration-300">
      {/* Top GPU-accelerated progress bar */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gray-100 dark:bg-gray-800">
        <div
          className={`h-full w-full origin-left ${theme.accentBg} transition-transform duration-500 ease-out`}
          style={{ transform: `scaleX(${clampedProgress / 100})` }}
        />
      </div>

      {/* Session subtitle pill */}
      <div className="flex items-center justify-center gap-2 mb-4">
        <span className={`w-2 h-2 rounded-full ${theme.dotBg} ${isRunning ? 'animate-pulse' : ''}`} />
        <span className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-300">
          {theme.label}
          {mode === 'pomodoro' ? ` · #${todaySessionNumber}` : ''}
        </span>
      </div>

      {/* Current task display */}
      <p className="text-center text-sm sm:text-base text-gray-500 dark:text-gray-400 h-6 mb-4 truncate px-4">
        {mode === 'pomodoro'
          ? currentTask.trim() || '¿En qué te vas a enfocar ahora?'
          : 'Respira hondo y recarga energía'}
      </p>

      {/* Circular SVG progress ring + Timer digits */}
      <div className="relative mx-auto w-60 h-60 sm:w-68 sm:h-68 flex items-center justify-center mb-8">
        <svg
          className="w-full h-full -rotate-90"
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
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div
            role="timer"
            aria-live="off"
            className="text-6xl sm:text-7xl font-extralight text-gray-900 dark:text-gray-50 tracking-tight tabular-nums select-none"
          >
            {formatTime(timeLeft)}
          </div>
          <span className="mt-2 text-xs uppercase tracking-widest text-gray-400 dark:text-gray-500 font-medium">
            {isRunning ? 'En curso' : clampedProgress > 0 ? 'Pausado' : 'Listo'}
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
          className={`${theme.buttonBg} text-white rounded-2xl px-8 sm:px-11 py-4 sm:py-4.5 flex items-center gap-3 transition-all shadow-lg hover:scale-[1.02] active:scale-[0.98] cursor-pointer focus:outline-none focus-visible:ring-4 ${theme.ringFocus}`}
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
};

export default TimerCard;
