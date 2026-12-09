export type PomodoroMode = 'pomodoro' | 'shortBreak' | 'longBreak';

export type ThemePreset = 'classic' | 'forest' | 'ocean' | 'sunset' | 'mono';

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

export interface TaskItem {
  id: string;
  title: string;
  estimatedPomodoros: number;
  completedPomodoros: number;
  completed: boolean;
  createdAt: number;
}

export type SessionHistoryByDate = Record<string, Session[]>;

export interface PersistedTimerState {
  mode: PomodoroMode;
  isRunning: boolean;
  endTime: number | null;
  remainingSeconds: number;
}
