import React from 'react';
import { CheckCircle2, Coffee, BarChart3 } from './icons';

interface StatsGridProps {
  todayCount: number;
  todayMinutes: number;
  lifetimeMinutes: number;
  dailyGoal: number;
}

const StatsGrid: React.FC<StatsGridProps> = React.memo(
  ({ todayCount, todayMinutes, lifetimeMinutes, dailyGoal }) => {
    const safeGoal = Math.max(1, dailyGoal);
    const goalPercent = Math.round((todayCount / safeGoal) * 100);
    const cycleProgress = todayCount % 4;

    return (
      <section aria-label="Estadísticas de hoy" className="grid grid-cols-3 gap-3 sm:gap-4 mb-6">
        <div className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm rounded-2xl p-4 sm:p-5 text-center shadow-sm border border-white/70 dark:border-gray-800/80 transition-colors">
          <div className="flex justify-center mb-2.5">
            <div className="p-2.5 bg-rose-50 dark:bg-rose-950/60 rounded-xl">
              <CheckCircle2 size={20} className="text-rose-600 dark:text-rose-400" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-light text-gray-900 dark:text-gray-100 tabular-nums mb-0.5">
            {todayCount}
          </div>
          <div className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-300">
            Hoy
          </div>
          <div className="text-[11px] sm:text-xs text-gray-400 dark:text-gray-500 mt-0.5">
            {cycleProgress}/4 descanso largo
          </div>
        </div>

        <div className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm rounded-2xl p-4 sm:p-5 text-center shadow-sm border border-white/70 dark:border-gray-800/80 transition-colors">
          <div className="flex justify-center mb-2.5">
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/60 rounded-xl">
              <Coffee size={20} className="text-amber-600 dark:text-amber-400" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-light text-gray-900 dark:text-gray-100 tabular-nums mb-0.5">
            {todayMinutes}
          </div>
          <div className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-300">
            Minutos
          </div>
          <div className="text-[11px] sm:text-xs text-gray-400 dark:text-gray-500 mt-0.5">
            total: {lifetimeMinutes} min
          </div>
        </div>

        <div className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm rounded-2xl p-4 sm:p-5 text-center shadow-sm border border-white/70 dark:border-gray-800/80 transition-colors">
          <div className="flex justify-center mb-2.5">
            <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 rounded-xl">
              <BarChart3 size={20} className="text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-light text-gray-900 dark:text-gray-100 tabular-nums mb-0.5">
            {goalPercent}%
          </div>
          <div className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-300">
            Meta Diaria
          </div>
          <div className="text-[11px] sm:text-xs text-gray-400 dark:text-gray-500 mt-0.5">
            objetivo: {safeGoal}
          </div>
        </div>
      </section>
    );
  }
);

StatsGrid.displayName = 'StatsGrid';

export default StatsGrid;
