import React from 'react';
import { PomodoroMode, ThemePreset } from '../types';
import { getModeTheme, formatTime } from '../constants';
import { useTimerTick } from '../context/TimerContext';
import { Lock } from './icons';

interface FocusGuardModalProps {
  themePreset: ThemePreset;
  targetMode: PomodoroMode;
  isRunning: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

const FocusGuardModal: React.FC<FocusGuardModalProps> = ({
  themePreset,
  targetMode,
  isRunning,
  onCancel,
  onConfirm,
}) => {
  const timeLeft = useTimerTick();
  const focusTheme = getModeTheme(themePreset, 'pomodoro');
  const targetLabel = getModeTheme(themePreset, targetMode).shortLabel;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="focus-guard-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/55 backdrop-blur-xs animate-fade-in"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-2xl border border-gray-200/80 dark:border-gray-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 mb-3">
          <div
            className={`w-10 h-10 rounded-xl ${focusTheme.softBg} flex items-center justify-center flex-shrink-0`}
          >
            <Lock size={20} className={focusTheme.softText} />
          </div>
          <div>
            <h2
              id="focus-guard-title"
              className="text-base font-semibold text-gray-900 dark:text-gray-100"
            >
              Bloqueo de enfoque activo
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {isRunning ? `Quedan ${formatTime(timeLeft)} de sesión` : 'Modo Enfoque protegido'}
            </p>
          </div>
        </div>

        <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mb-6">
          ¿Seguro que quieres salir del modo <strong>Enfoque</strong> y cambiar a{' '}
          <strong>{targetLabel}</strong>? La sesión actual no se contará como completada.
        </p>

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className={`px-4 py-2 rounded-xl text-sm font-semibold ${focusTheme.buttonBg} transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 ${focusTheme.ringFocus}`}
          >
            Seguir enfocado
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl text-sm font-medium bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
          >
            Sí, salir
          </button>
        </div>
      </div>
    </div>
  );
};

export default FocusGuardModal;
