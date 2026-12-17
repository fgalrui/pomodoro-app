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
      className="apple-surface-sm rounded-[20px] overflow-hidden"
    >
      <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b apple-divider">
        <h2 className="text-[13px] font-semibold tracking-[0.005em] text-[var(--apple-text)] flex items-center gap-2">
          <span className={`w-1.5 h-1.5 rounded-full ${theme.dotBg}`} />
          Sesiones de Hoy
        </h2>
        <span className="text-xs text-[var(--apple-text-secondary)] tabular-nums">
          {sessions.length} {sessions.length === 1 ? 'sesión' : 'sesiones'}
        </span>
      </div>

      <div className="divide-y divide-[var(--apple-hairline)] max-h-56 overflow-y-auto">
        {reversedSessions.map((session, idx) => (
          <div
            key={session.id}
            className="flex items-center justify-between text-sm px-4 sm:px-5 py-3"
          >
            <div className="flex items-center gap-3 overflow-hidden">
              <div
                className={`w-8 h-8 ${theme.softBg} rounded-[10px] flex items-center justify-center flex-shrink-0`}
              >
                <CheckCircle2 size={16} className={theme.softText} />
              </div>
              <div className="overflow-hidden">
                <p className="text-[var(--apple-text)] font-medium text-[13px] truncate">
                  Pomodoro #{sessions.length - idx}
                </p>
                {session.task && (
                  <p
                    className="text-[var(--apple-text-secondary)] text-xs truncate"
                    title={session.task}
                  >
                    {session.task}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-shrink-0 ml-2">
              <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-[var(--apple-surface-secondary)] text-[var(--apple-text-secondary)] tabular-nums">
                {session.duration} min
              </span>
              <span className="text-[var(--apple-text-tertiary)] text-xs tabular-nums">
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
