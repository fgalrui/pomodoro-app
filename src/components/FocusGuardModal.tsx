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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm animate-fade-in"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm apple-surface rounded-[24px] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 mb-3">
          <div
            className={`w-10 h-10 rounded-[12px] ${focusTheme.softBg} flex items-center justify-center flex-shrink-0`}
          >
            <Lock size={19} className={focusTheme.softText} />
          </div>
          <div>
            <h2
              id="focus-guard-title"
              className="text-base font-semibold tracking-[-0.02em] text-[var(--apple-text)]"
            >
              Bloqueo de enfoque activo
            </h2>
            <p className="text-xs text-[var(--apple-text-secondary)] tabular-nums">
              {isRunning ? `Quedan ${formatTime(timeLeft)} de sesión` : 'Modo Enfoque protegido'}
            </p>
          </div>
        </div>

        <p className="text-[14px] text-[var(--apple-text-secondary)] leading-relaxed mb-6">
          ¿Seguro que quieres salir del modo <strong className="text-[var(--apple-text)]">Enfoque</strong> y cambiar a{' '}
          <strong className="text-[var(--apple-text)]">{targetLabel}</strong>? La sesión actual no se contará como completada.
        </p>

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className={`px-4 py-2.5 rounded-[12px] text-sm font-semibold ${focusTheme.buttonBg} apple-spring transition-all active:scale-[0.98] cursor-pointer focus:outline-none focus-visible:ring-2 ${focusTheme.ringFocus}`}
          >
            Seguir enfocado
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2.5 rounded-[12px] text-sm font-medium bg-[var(--apple-surface-secondary)] hover:bg-[var(--apple-fill)] text-[var(--apple-text)] apple-spring transition-all active:scale-[0.98] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-black/25 dark:focus-visible:ring-white/30"
          >
            Sí, salir
          </button>
        </div>
      </div>
    </div>
  );
};

export default FocusGuardModal;
