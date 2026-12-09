import React, { useMemo } from 'react';
import { Session } from '../types';
import { ModeTheme } from '../constants';
import { CheckCircle2 } from './icons';

interface SessionHistoryProps {
  theme: ModeTheme;
  sessions: Session[];
}

const SessionHistory: React.FC<SessionHistoryProps> = React.memo(({ theme, sessions }) => {
  const reversedSessions = useMemo(() => [...sessions].reverse(), [sessions]);

  if (reversedSessions.length === 0) return null;

  return (
    <section
      aria-label="Sesiones completadas hoy"
      className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm rounded-2xl p-5 sm:p-6 shadow-sm border border-white/70 dark:border-gray-800/80 transition-colors"
    >
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-medium text-gray-700 dark:text-gray-200 flex items-center gap-2">
          <span className={`w-1.5 h-1.5 rounded-full ${theme.dotBg}`} />
          Sesiones de Hoy
        </h2>
        <span className="text-xs text-gray-400 dark:text-gray-500">
          {sessions.length} {sessions.length === 1 ? 'sesión' : 'sesiones'}
        </span>
      </div>

      <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
        {reversedSessions.map((session, idx) => (
          <div
            key={session.id}
            className="flex items-center justify-between text-sm py-2 border-b border-gray-100 dark:border-gray-800 last:border-0"
          >
            <div className="flex items-center gap-3 overflow-hidden">
              <div
                className={`w-8 h-8 ${theme.softBg} rounded-lg flex items-center justify-center flex-shrink-0`}
              >
                <CheckCircle2 size={16} className={theme.softText} />
              </div>
              <div className="overflow-hidden">
                <p className="text-gray-800 dark:text-gray-100 font-medium truncate">
                  Pomodoro #{sessions.length - idx}
                </p>
                {session.task && (
                  <p
                    className="text-gray-500 dark:text-gray-400 text-xs truncate"
                    title={session.task}
                  >
                    {session.task}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-shrink-0 ml-2">
              <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 tabular-nums">
                {session.duration} min
              </span>
              <span className="text-gray-400 dark:text-gray-500 text-xs tabular-nums">
                {session.time}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
});

SessionHistory.displayName = 'SessionHistory';

export default SessionHistory;
