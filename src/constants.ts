import { AmbientSoundType, Durations, PomodoroMode } from './types';

export const AMBIENT_SOUNDS: { id: AmbientSoundType; label: string; description: string }[] = [
  { id: 'none', label: 'Desactivado', description: 'Sin sonido de fondo' },
  { id: 'white', label: 'Ruido blanco', description: 'Frecuencias uniformes suaves' },
  { id: 'pink', label: 'Ruido rosa', description: 'Tono cálido y equilibrado' },
  { id: 'brown', label: 'Ruido marrón', description: 'Grave y profundo para foco' },
  { id: 'rain', label: 'Lluvia suave', description: 'Textura continua de lluvia' },
  { id: 'wind', label: 'Brisa', description: 'Viento suave oscilante' },
];

export const DEFAULT_DURATIONS: Durations = {
  pomodoro: 25,
  shortBreak: 5,
  longBreak: 15,
};

export const DEFAULT_DAILY_GOAL = 8;
export const MAX_HISTORY_DAYS = 30;

export interface ModeTheme {
  label: string;
  shortLabel: string;
  titleSuffix: string;
  accentHex: string;
  pageBg: string;
  accentBg: string;
  buttonBg: string;
  buttonHover: string;
  ringStroke: string;
  ringTrack: string;
  ringFocus: string;
  pillActive: string;
  switchBg: string;
  dotBg: string;
}

export const MODE_THEMES: Record<PomodoroMode, ModeTheme> = {
  pomodoro: {
    label: 'Sesión de Enfoque',
    shortLabel: 'Enfoque',
    titleSuffix: 'Enfoque',
    accentHex: '#e11d48',
    pageBg: 'from-rose-50 via-red-50/70 to-orange-50/50 dark:from-gray-950 dark:via-gray-900 dark:to-rose-950/35',
    accentBg: 'bg-rose-600',
    buttonBg: 'bg-rose-600 hover:bg-rose-700 active:bg-rose-800 shadow-rose-500/25',
    buttonHover: 'hover:text-rose-600 dark:hover:text-rose-400',
    ringStroke: 'stroke-rose-600 dark:stroke-rose-500',
    ringTrack: 'stroke-rose-100 dark:stroke-rose-950/60',
    ringFocus: 'focus:ring-rose-500/40',
    pillActive: 'bg-rose-600 text-white shadow-sm',
    switchBg: 'bg-rose-600',
    dotBg: 'bg-rose-600',
  },
  shortBreak: {
    label: 'Descanso Corto',
    shortLabel: 'Descanso corto',
    titleSuffix: 'Descanso',
    accentHex: '#0d9488',
    pageBg: 'from-teal-50 via-cyan-50/70 to-emerald-50/50 dark:from-gray-950 dark:via-gray-900 dark:to-teal-950/35',
    accentBg: 'bg-teal-600',
    buttonBg: 'bg-teal-600 hover:bg-teal-700 active:bg-teal-800 shadow-teal-500/25',
    buttonHover: 'hover:text-teal-600 dark:hover:text-teal-400',
    ringStroke: 'stroke-teal-600 dark:stroke-teal-400',
    ringTrack: 'stroke-teal-100 dark:stroke-teal-950/60',
    ringFocus: 'focus:ring-teal-500/40',
    pillActive: 'bg-teal-600 text-white shadow-sm',
    switchBg: 'bg-teal-600',
    dotBg: 'bg-teal-600',
  },
  longBreak: {
    label: 'Descanso Largo',
    shortLabel: 'Descanso largo',
    titleSuffix: 'Descanso largo',
    accentHex: '#2563eb',
    pageBg: 'from-blue-50 via-indigo-50/70 to-sky-50/50 dark:from-gray-950 dark:via-gray-900 dark:to-blue-950/35',
    accentBg: 'bg-blue-600',
    buttonBg: 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 shadow-blue-500/25',
    buttonHover: 'hover:text-blue-600 dark:hover:text-blue-400',
    ringStroke: 'stroke-blue-600 dark:stroke-blue-400',
    ringTrack: 'stroke-blue-100 dark:stroke-blue-950/60',
    ringFocus: 'focus:ring-blue-500/40',
    pillActive: 'bg-blue-600 text-white shadow-sm',
    switchBg: 'bg-blue-600',
    dotBg: 'bg-blue-600',
  },
};

export function getTodayISODate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
