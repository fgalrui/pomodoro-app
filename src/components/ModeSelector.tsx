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
    const activeIndex = Math.max(0, MODES.indexOf(mode));
    const activeTheme = getModeTheme(themePreset, mode);

    return (
      <div
        role="tablist"
        aria-label="Seleccionar modo del temporizador"
        className="flex justify-center mb-6"
      >
        <div className="relative grid grid-cols-3 p-1 rounded-[14px] w-full max-w-[400px] bg-[var(--apple-fill)] border border-[var(--apple-hairline)]">
          {/* Sliding active thumb (concentric: outer 14px = inner 10px + 4px padding) */}
          <div
            aria-hidden="true"
            className="apple-spring transition-transform duration-300 absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-[10px] bg-white dark:bg-[#3A3A3C] shadow-[0_1px_4px_rgba(0,0,0,0.08),0_0.5px_1px_rgba(0,0,0,0.04)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
            style={{ transform: `translateX(${activeIndex * 100}%)` }}
          />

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
                className={`relative z-10 min-h-[36px] px-2 py-1.5 rounded-[10px] text-xs sm:text-[13px] transition-colors cursor-pointer inline-flex items-center justify-center gap-1 focus:outline-none focus-visible:ring-2 ${activeTheme.ringFocus} ${
                  isActive
                    ? 'font-semibold text-[var(--apple-text)]'
                    : 'font-medium text-[var(--apple-text-secondary)] hover:text-[var(--apple-text)]'
                }`}
              >
                {isLockedTarget && <Lock size={11} className="opacity-60 flex-shrink-0" />}
                <span className="truncate">{itemTheme.shortLabel}</span>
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
