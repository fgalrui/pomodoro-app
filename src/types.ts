export type PomodoroMode = 'pomodoro' | 'shortBreak' | 'longBreak';

export type AmbientSoundType = 'none' | 'white' | 'pink' | 'brown' | 'rain' | 'wind';

export interface Durations {
  pomodoro: number;
  shortBreak: number;
  longBreak: number;
}

export interface Session {
  id: string;
  time: string;
  duration: number;
  task?: string;
}

export type SessionHistoryByDate = Record<string, Session[]>;

export interface PersistedTimerState {
  mode: PomodoroMode;
  isRunning: boolean;
  endTime: number | null;
  remainingSeconds: number;
}
