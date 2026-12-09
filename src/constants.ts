import { AmbientSoundType, Durations, PomodoroMode, ThemePreset } from './types';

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
  accentCheckText: string;
  buttonBg: string;
  ringStroke: string;
  ringFill: string;
  ringTrack: string;
  ringFocus: string;
  pillActive: string;
  switchBg: string;
  dotBg: string;
  glowBg: string;
  softBg: string;
  softBorder: string;
  softText: string;
  accentRange: string;
}

export interface ThemePresetMeta {
  id: ThemePreset;
  label: string;
  swatchHex: string;
  secondaryHex: string;
}

export const THEME_PRESETS: ThemePresetMeta[] = [
  { id: 'classic', label: 'Clásico', swatchHex: '#e11d48', secondaryHex: '#0d9488' },
  { id: 'forest', label: 'Bosque', swatchHex: '#059669', secondaryHex: '#0284c7' },
  { id: 'ocean', label: 'Océano', swatchHex: '#4f46e5', secondaryHex: '#0891b2' },
  { id: 'sunset', label: 'Atardecer', swatchHex: '#d97706', secondaryHex: '#e11d48' },
  { id: 'mono', label: 'Monocromo', swatchHex: '#334155', secondaryHex: '#64748b' },
];

const BASE_LABELS: Record<PomodoroMode, { label: string; shortLabel: string; titleSuffix: string }> = {
  pomodoro: { label: 'Sesión de Enfoque', shortLabel: 'Enfoque', titleSuffix: 'Enfoque' },
  shortBreak: { label: 'Descanso Corto', shortLabel: 'Descanso corto', titleSuffix: 'Descanso' },
  longBreak: { label: 'Descanso Largo', shortLabel: 'Descanso largo', titleSuffix: 'Descanso largo' },
};

type ColorToken = Omit<ModeTheme, 'label' | 'shortLabel' | 'titleSuffix'>;

const COLOR_TOKENS: Record<string, ColorToken> = {
  rose: {
    accentHex: '#e11d48',
    pageBg: 'from-rose-50 via-red-50/70 to-orange-50/50 dark:from-gray-950 dark:via-gray-900 dark:to-rose-950/35',
    accentBg: 'bg-rose-600',
    accentCheckText: 'text-white',
    buttonBg: 'bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white shadow-rose-500/25',
    ringStroke: 'stroke-rose-600 dark:stroke-rose-500',
    ringFill: 'fill-rose-600 dark:fill-rose-500',
    ringTrack: 'stroke-rose-100 dark:stroke-rose-950/60',
    ringFocus: 'focus:ring-rose-500/40',
    pillActive: 'bg-rose-600 text-white shadow-sm',
    switchBg: 'bg-rose-600',
    dotBg: 'bg-rose-600',
    glowBg: 'bg-rose-500/20 dark:bg-rose-500/25',
    softBg: 'bg-rose-50/80 dark:bg-rose-950/35',
    softBorder: 'border-rose-300/80 dark:border-rose-800/70',
    softText: 'text-rose-700 dark:text-rose-300',
    accentRange: 'accent-rose-600',
  },
  teal: {
    accentHex: '#0d9488',
    pageBg: 'from-teal-50 via-cyan-50/70 to-emerald-50/50 dark:from-gray-950 dark:via-gray-900 dark:to-teal-950/35',
    accentBg: 'bg-teal-600',
    accentCheckText: 'text-white',
    buttonBg: 'bg-teal-600 hover:bg-teal-700 active:bg-teal-800 text-white shadow-teal-500/25',
    ringStroke: 'stroke-teal-600 dark:stroke-teal-400',
    ringFill: 'fill-teal-600 dark:fill-teal-400',
    ringTrack: 'stroke-teal-100 dark:stroke-teal-950/60',
    ringFocus: 'focus:ring-teal-500/40',
    pillActive: 'bg-teal-600 text-white shadow-sm',
    switchBg: 'bg-teal-600',
    dotBg: 'bg-teal-600',
    glowBg: 'bg-teal-500/20 dark:bg-teal-400/25',
    softBg: 'bg-teal-50/80 dark:bg-teal-950/35',
    softBorder: 'border-teal-300/80 dark:border-teal-800/70',
    softText: 'text-teal-700 dark:text-teal-300',
    accentRange: 'accent-teal-600',
  },
  blue: {
    accentHex: '#2563eb',
    pageBg: 'from-blue-50 via-indigo-50/70 to-sky-50/50 dark:from-gray-950 dark:via-gray-900 dark:to-blue-950/35',
    accentBg: 'bg-blue-600',
    accentCheckText: 'text-white',
    buttonBg: 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white shadow-blue-500/25',
    ringStroke: 'stroke-blue-600 dark:stroke-blue-400',
    ringFill: 'fill-blue-600 dark:fill-blue-400',
    ringTrack: 'stroke-blue-100 dark:stroke-blue-950/60',
    ringFocus: 'focus:ring-blue-500/40',
    pillActive: 'bg-blue-600 text-white shadow-sm',
    switchBg: 'bg-blue-600',
    dotBg: 'bg-blue-600',
    glowBg: 'bg-blue-500/20 dark:bg-blue-400/25',
    softBg: 'bg-blue-50/80 dark:bg-blue-950/35',
    softBorder: 'border-blue-300/80 dark:border-blue-800/70',
    softText: 'text-blue-700 dark:text-blue-300',
    accentRange: 'accent-blue-600',
  },
  emerald: {
    accentHex: '#059669',
    pageBg: 'from-emerald-50 via-green-50/70 to-teal-50/50 dark:from-gray-950 dark:via-gray-900 dark:to-emerald-950/35',
    accentBg: 'bg-emerald-600',
    accentCheckText: 'text-white',
    buttonBg: 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-emerald-500/25',
    ringStroke: 'stroke-emerald-600 dark:stroke-emerald-400',
    ringFill: 'fill-emerald-600 dark:fill-emerald-400',
    ringTrack: 'stroke-emerald-100 dark:stroke-emerald-950/60',
    ringFocus: 'focus:ring-emerald-500/40',
    pillActive: 'bg-emerald-600 text-white shadow-sm',
    switchBg: 'bg-emerald-600',
    dotBg: 'bg-emerald-600',
    glowBg: 'bg-emerald-500/20 dark:bg-emerald-400/25',
    softBg: 'bg-emerald-50/80 dark:bg-emerald-950/35',
    softBorder: 'border-emerald-300/80 dark:border-emerald-800/70',
    softText: 'text-emerald-700 dark:text-emerald-300',
    accentRange: 'accent-emerald-600',
  },
  sky: {
    accentHex: '#0284c7',
    pageBg: 'from-sky-50 via-cyan-50/70 to-blue-50/50 dark:from-gray-950 dark:via-gray-900 dark:to-sky-950/35',
    accentBg: 'bg-sky-600',
    accentCheckText: 'text-white',
    buttonBg: 'bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white shadow-sky-500/25',
    ringStroke: 'stroke-sky-600 dark:stroke-sky-400',
    ringFill: 'fill-sky-600 dark:fill-sky-400',
    ringTrack: 'stroke-sky-100 dark:stroke-sky-950/60',
    ringFocus: 'focus:ring-sky-500/40',
    pillActive: 'bg-sky-600 text-white shadow-sm',
    switchBg: 'bg-sky-600',
    dotBg: 'bg-sky-600',
    glowBg: 'bg-sky-500/20 dark:bg-sky-400/25',
    softBg: 'bg-sky-50/80 dark:bg-sky-950/35',
    softBorder: 'border-sky-300/80 dark:border-sky-800/70',
    softText: 'text-sky-700 dark:text-sky-300',
    accentRange: 'accent-sky-600',
  },
  indigo: {
    accentHex: '#4f46e5',
    pageBg: 'from-indigo-50 via-violet-50/70 to-blue-50/50 dark:from-gray-950 dark:via-gray-900 dark:to-indigo-950/35',
    accentBg: 'bg-indigo-600',
    accentCheckText: 'text-white',
    buttonBg: 'bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white shadow-indigo-500/25',
    ringStroke: 'stroke-indigo-600 dark:stroke-indigo-400',
    ringFill: 'fill-indigo-600 dark:fill-indigo-400',
    ringTrack: 'stroke-indigo-100 dark:stroke-indigo-950/60',
    ringFocus: 'focus:ring-indigo-500/40',
    pillActive: 'bg-indigo-600 text-white shadow-sm',
    switchBg: 'bg-indigo-600',
    dotBg: 'bg-indigo-600',
    glowBg: 'bg-indigo-500/20 dark:bg-indigo-400/25',
    softBg: 'bg-indigo-50/80 dark:bg-indigo-950/35',
    softBorder: 'border-indigo-300/80 dark:border-indigo-800/70',
    softText: 'text-indigo-700 dark:text-indigo-300',
    accentRange: 'accent-indigo-600',
  },
  cyan: {
    accentHex: '#0891b2',
    pageBg: 'from-cyan-50 via-sky-50/70 to-teal-50/50 dark:from-gray-950 dark:via-gray-900 dark:to-cyan-950/35',
    accentBg: 'bg-cyan-600',
    accentCheckText: 'text-white',
    buttonBg: 'bg-cyan-600 hover:bg-cyan-700 active:bg-cyan-800 text-white shadow-cyan-500/25',
    ringStroke: 'stroke-cyan-600 dark:stroke-cyan-400',
    ringFill: 'fill-cyan-600 dark:fill-cyan-400',
    ringTrack: 'stroke-cyan-100 dark:stroke-cyan-950/60',
    ringFocus: 'focus:ring-cyan-500/40',
    pillActive: 'bg-cyan-600 text-white shadow-sm',
    switchBg: 'bg-cyan-600',
    dotBg: 'bg-cyan-600',
    glowBg: 'bg-cyan-500/20 dark:bg-cyan-400/25',
    softBg: 'bg-cyan-50/80 dark:bg-cyan-950/35',
    softBorder: 'border-cyan-300/80 dark:border-cyan-800/70',
    softText: 'text-cyan-700 dark:text-cyan-300',
    accentRange: 'accent-cyan-600',
  },
  amber: {
    accentHex: '#d97706',
    pageBg: 'from-amber-50 via-orange-50/70 to-yellow-50/50 dark:from-gray-950 dark:via-gray-900 dark:to-amber-950/35',
    accentBg: 'bg-amber-600',
    accentCheckText: 'text-white',
    buttonBg: 'bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white shadow-amber-500/25',
    ringStroke: 'stroke-amber-600 dark:stroke-amber-400',
    ringFill: 'fill-amber-600 dark:fill-amber-400',
    ringTrack: 'stroke-amber-100 dark:stroke-amber-950/60',
    ringFocus: 'focus:ring-amber-500/40',
    pillActive: 'bg-amber-600 text-white shadow-sm',
    switchBg: 'bg-amber-600',
    dotBg: 'bg-amber-600',
    glowBg: 'bg-amber-500/20 dark:bg-amber-400/25',
    softBg: 'bg-amber-50/80 dark:bg-amber-950/35',
    softBorder: 'border-amber-300/80 dark:border-amber-800/70',
    softText: 'text-amber-800 dark:text-amber-300',
    accentRange: 'accent-amber-600',
  },
  slate: {
    accentHex: '#334155',
    pageBg: 'from-slate-100 via-gray-50 to-zinc-100 dark:from-zinc-950 dark:via-neutral-950 dark:to-slate-900',
    accentBg: 'bg-slate-800 dark:bg-slate-200',
    accentCheckText: 'text-white dark:text-slate-900',
    buttonBg: 'bg-slate-800 hover:bg-slate-900 active:bg-black text-white dark:bg-slate-100 dark:hover:bg-white dark:text-slate-900 shadow-slate-500/20',
    ringStroke: 'stroke-slate-800 dark:stroke-slate-200',
    ringFill: 'fill-slate-800 dark:fill-slate-200',
    ringTrack: 'stroke-slate-200 dark:stroke-slate-800',
    ringFocus: 'focus:ring-slate-500/40',
    pillActive: 'bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900 shadow-sm',
    switchBg: 'bg-slate-700 dark:bg-slate-500',
    dotBg: 'bg-slate-700 dark:bg-slate-300',
    glowBg: 'bg-slate-500/15 dark:bg-slate-300/15',
    softBg: 'bg-slate-100/90 dark:bg-slate-800/60',
    softBorder: 'border-slate-300/80 dark:border-slate-700',
    softText: 'text-slate-700 dark:text-slate-200',
    accentRange: 'accent-slate-700 dark:accent-slate-300',
  },
};

const PRESET_MAP: Record<ThemePreset, Record<PomodoroMode, keyof typeof COLOR_TOKENS>> = {
  classic: { pomodoro: 'rose', shortBreak: 'teal', longBreak: 'blue' },
  forest: { pomodoro: 'emerald', shortBreak: 'teal', longBreak: 'sky' },
  ocean: { pomodoro: 'indigo', shortBreak: 'cyan', longBreak: 'blue' },
  sunset: { pomodoro: 'amber', shortBreak: 'rose', longBreak: 'indigo' },
  mono: { pomodoro: 'slate', shortBreak: 'slate', longBreak: 'slate' },
};

export function getModeTheme(preset: ThemePreset, mode: PomodoroMode): ModeTheme {
  const tokenKey = PRESET_MAP[preset]?.[mode] ?? PRESET_MAP.classic[mode];
  return {
    ...BASE_LABELS[mode],
    ...COLOR_TOKENS[tokenKey],
  };
}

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
