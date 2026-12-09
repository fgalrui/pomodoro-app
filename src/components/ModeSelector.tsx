import React from 'react';
import { PomodoroMode, ThemePreset } from '../types';
import { getModeTheme } from '../constants';
import { Lock } from './icons';

interface ModeSelectorProps {
  mode: PomodoroMode;
  themePreset: ThemePreset;
  focusLocked?: boolean;
  onSelectMode: (mode: PomodoroMode) => void;
}

const MODES: PomodoroMode[] = ['pomodoro', 'shortBreak', 'longBreak'];

const ModeSelector: React.FC<ModeSelectorProps> = React.memo(
  ({ mode, themePreset, focusLocked = false, onSelectMode }) => {
    return (
      <div
        role="tablist"
        aria-label="Seleccionar modo del temporizador"
        className="flex justify-center mb-6"
      >
        <div className="inline-flex items-center p-1 bg-white/70 dark:bg-gray-900/70 backdrop-blur-md rounded-2xl border border-gray-200/70 dark:border-gray-800 shadow-sm">
          {MODES.map((item) => {
            const isActive = item === mode;
            const isLockedTarget = focusLocked && !isActive;
            const itemTheme = getModeTheme(themePreset, item);
            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={isActive}
                title={
                  isLockedTarget
                    ? 'Modo Enfoque protegido (requiere confirmación para salir)'
                    : undefined
                }
                onClick={() => onSelectMode(item)}
                className={`px-3.5 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all cursor-pointer inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 ${itemTheme.ringFocus} ${
                  isActive
                    ? itemTheme.pillActive
                    : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {isLockedTarget && <Lock size={12} className="opacity-65" />}
                {itemTheme.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    );
  }
);

ModeSelector.displayName = 'ModeSelector';

export default ModeSelector;
