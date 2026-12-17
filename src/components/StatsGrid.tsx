import React from 'react';
import { ModeTheme } from '../constants';
import { CheckCircle2, Coffee, BarChart3 } from './icons';

interface StatsGridProps {
  theme: ModeTheme;
  todayCount: number;
  todayMinutes: number;
  lifetimeMinutes: number;
  dailyGoal: number;
}

const StatsGrid: React.FC<StatsGridProps> = React.memo(
  ({ theme, todayCount, todayMinutes, lifetimeMinutes, dailyGoal }) => {
    const safeGoal = Math.max(1, dailyGoal);
    const goalPercent = Math.round((todayCount / safeGoal) * 100);
    const goalRatio = Math.min(1, todayCount / safeGoal);
    const cycleProgress = todayCount % 4;

    return (
      <section aria-label="Estadísticas de hoy" className="grid grid-cols-3 gap-3 sm:gap-4 mb-6">
        <div className="apple-surface-sm rounded-[20px] p-4 sm:p-5 text-center transition-colors">
          <div className="flex justify-center mb-2.5">
            <div className={`p-2.5 rounded-[12px] ${theme.softBg}`}>
              <CheckCircle2 size={19} className={theme.softText} />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-light text-[var(--apple-text)] tracking-[-0.02em] tabular-nums mb-0.5">
            {todayCount}
          </div>
          <div className="text-xs sm:text-[13px] font-medium text-[var(--apple-text-secondary)]">
            Hoy
          </div>
          <div className="text-[11px] sm:text-xs text-[var(--apple-text-tertiary)] mt-0.5">
            {cycleProgress}/4 descanso largo
          </div>
        </div>

        <div className="apple-surface-sm rounded-[20px] p-4 sm:p-5 text-center transition-colors">
          <div className="flex justify-center mb-2.5">
            <div className="p-2.5 bg-[#FF9500]/12 dark:bg-[#FF9F0A]/18 rounded-[12px]">
              <Coffee size={19} className="text-[#D97706] dark:text-[#FF9F0A]" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-light text-[var(--apple-text)] tracking-[-0.02em] tabular-nums mb-0.5">
            {todayMinutes}
          </div>
          <div className="text-xs sm:text-[13px] font-medium text-[var(--apple-text-secondary)]">
            Minutos
          </div>
          <div className="text-[11px] sm:text-xs text-[var(--apple-text-tertiary)] mt-0.5 tabular-nums">
            total: {lifetimeMinutes} min
          </div>
        </div>

        <div className="apple-surface-sm rounded-[20px] p-4 sm:p-5 text-center transition-colors flex flex-col justify-between">
          <div>
            <div className="flex justify-center mb-2.5">
              <div className="p-2.5 bg-[#007AFF]/12 dark:bg-[#0A84FF]/18 rounded-[12px]">
                <BarChart3 size={19} className="text-[#007AFF] dark:text-[#0A84FF]" />
              </div>
            </div>
            <div className="text-3xl sm:text-4xl font-light text-[var(--apple-text)] tracking-[-0.02em] tabular-nums mb-0.5">
              {goalPercent}%
            </div>
            <div className="text-xs sm:text-[13px] font-medium text-[var(--apple-text-secondary)]">
              Meta Diaria
            </div>
            <div className="text-[11px] sm:text-xs text-[var(--apple-text-tertiary)] mt-0.5 tabular-nums">
              objetivo: {safeGoal}
            </div>
          </div>

          <div
            className="mt-2.5 h-1.5 w-full rounded-full bg-[var(--apple-fill)] overflow-hidden"
            aria-hidden="true"
          >
            <div
              className={`h-full w-full origin-left ${theme.accentBg} rounded-full apple-spring transition-transform duration-500`}
              style={{ transform: `scaleX(${goalRatio})` }}
            />
          </div>
        </div>
      </section>
    );
  }
);

StatsGrid.displayName = 'StatsGrid';

export default StatsGrid;
