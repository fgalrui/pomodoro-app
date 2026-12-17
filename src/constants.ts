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
    pageBg: '',
    accentBg: 'bg-[#E11D48] dark:bg-[#FF375F]',
    accentCheckText: 'text-white',
    buttonBg: 'bg-[#E11D48] hover:bg-[#BE123C] dark:bg-[#FF375F] dark:hover:bg-[#FF2D55] text-white',
    ringStroke: 'stroke-[#E11D48] dark:stroke-[#FF375F]',
    ringFill: 'fill-[#E11D48] dark:fill-[#FF375F]',
    ringTrack: 'stroke-black/[0.07] dark:stroke-white/[0.10]',
    ringFocus: 'focus-visible:ring-[#E11D48]/40 dark:focus-visible:ring-[#FF375F]/40',
    pillActive: 'bg-[#E11D48] dark:bg-[#FF375F] text-white shadow-xs',
    switchBg: 'bg-[#34C759] dark:bg-[#30D158]',
    dotBg: 'bg-[#E11D48] dark:bg-[#FF375F]',
    glowBg: 'bg-[#E11D48]/18 dark:bg-[#FF375F]/22',
    softBg: 'bg-[#E11D48]/[0.09] dark:bg-[#FF375F]/[0.16]',
    softBorder: 'border-[#E11D48]/30 dark:border-[#FF375F]/35',
    softText: 'text-[#E11D48] dark:text-[#FF375F]',
    accentRange: 'accent-[#E11D48] dark:accent-[#FF375F]',
  },
  teal: {
    accentHex: '#0d9488',
    pageBg: '',
    accentBg: 'bg-[#0D9488] dark:bg-[#30D158]',
    accentCheckText: 'text-white dark:text-black',
    buttonBg: 'bg-[#0D9488] hover:bg-[#0F766E] dark:bg-[#30D158] dark:hover:bg-[#34C759] text-white dark:text-black',
    ringStroke: 'stroke-[#0D9488] dark:stroke-[#30D158]',
    ringFill: 'fill-[#0D9488] dark:fill-[#30D158]',
    ringTrack: 'stroke-black/[0.07] dark:stroke-white/[0.10]',
    ringFocus: 'focus-visible:ring-[#0D9488]/40 dark:focus-visible:ring-[#30D158]/40',
    pillActive: 'bg-[#0D9488] dark:bg-[#30D158] text-white dark:text-black shadow-xs',
    switchBg: 'bg-[#34C759] dark:bg-[#30D158]',
    dotBg: 'bg-[#0D9488] dark:bg-[#30D158]',
    glowBg: 'bg-[#0D9488]/18 dark:bg-[#30D158]/20',
    softBg: 'bg-[#0D9488]/[0.09] dark:bg-[#30D158]/[0.16]',
    softBorder: 'border-[#0D9488]/30 dark:border-[#30D158]/35',
    softText: 'text-[#0D9488] dark:text-[#30D158]',
    accentRange: 'accent-[#0D9488] dark:accent-[#30D158]',
  },
  blue: {
    accentHex: '#007aff',
    pageBg: '',
    accentBg: 'bg-[#007AFF] dark:bg-[#0A84FF]',
    accentCheckText: 'text-white',
    buttonBg: 'bg-[#007AFF] hover:bg-[#0066D6] dark:bg-[#0A84FF] dark:hover:bg-[#409CFF] text-white',
    ringStroke: 'stroke-[#007AFF] dark:stroke-[#0A84FF]',
    ringFill: 'fill-[#007AFF] dark:fill-[#0A84FF]',
    ringTrack: 'stroke-black/[0.07] dark:stroke-white/[0.10]',
    ringFocus: 'focus-visible:ring-[#007AFF]/40 dark:focus-visible:ring-[#0A84FF]/40',
    pillActive: 'bg-[#007AFF] dark:bg-[#0A84FF] text-white shadow-xs',
    switchBg: 'bg-[#34C759] dark:bg-[#30D158]',
    dotBg: 'bg-[#007AFF] dark:bg-[#0A84FF]',
    glowBg: 'bg-[#007AFF]/18 dark:bg-[#0A84FF]/22',
    softBg: 'bg-[#007AFF]/[0.09] dark:bg-[#0A84FF]/[0.16]',
    softBorder: 'border-[#007AFF]/30 dark:border-[#0A84FF]/35',
    softText: 'text-[#007AFF] dark:text-[#0A84FF]',
    accentRange: 'accent-[#007AFF] dark:accent-[#0A84FF]',
  },
  emerald: {
    accentHex: '#059669',
    pageBg: '',
    accentBg: 'bg-[#059669] dark:bg-[#30D158]',
    accentCheckText: 'text-white dark:text-black',
    buttonBg: 'bg-[#059669] hover:bg-[#047857] dark:bg-[#30D158] dark:hover:bg-[#34C759] text-white dark:text-black',
    ringStroke: 'stroke-[#059669] dark:stroke-[#30D158]',
    ringFill: 'fill-[#059669] dark:fill-[#30D158]',
    ringTrack: 'stroke-black/[0.07] dark:stroke-white/[0.10]',
    ringFocus: 'focus-visible:ring-[#059669]/40 dark:focus-visible:ring-[#30D158]/40',
    pillActive: 'bg-[#059669] dark:bg-[#30D158] text-white dark:text-black shadow-xs',
    switchBg: 'bg-[#34C759] dark:bg-[#30D158]',
    dotBg: 'bg-[#059669] dark:bg-[#30D158]',
    glowBg: 'bg-[#059669]/18 dark:bg-[#30D158]/20',
    softBg: 'bg-[#059669]/[0.09] dark:bg-[#30D158]/[0.16]',
    softBorder: 'border-[#059669]/30 dark:border-[#30D158]/35',
    softText: 'text-[#059669] dark:text-[#30D158]',
    accentRange: 'accent-[#059669] dark:accent-[#30D158]',
  },
  sky: {
    accentHex: '#0284c7',
    pageBg: '',
    accentBg: 'bg-[#0284C7] dark:bg-[#64D2FF]',
    accentCheckText: 'text-white dark:text-black',
    buttonBg: 'bg-[#0284C7] hover:bg-[#0369A1] dark:bg-[#64D2FF] dark:hover:bg-[#70D7FF] text-white dark:text-black',
    ringStroke: 'stroke-[#0284C7] dark:stroke-[#64D2FF]',
    ringFill: 'fill-[#0284C7] dark:fill-[#64D2FF]',
    ringTrack: 'stroke-black/[0.07] dark:stroke-white/[0.10]',
    ringFocus: 'focus-visible:ring-[#0284C7]/40 dark:focus-visible:ring-[#64D2FF]/40',
    pillActive: 'bg-[#0284C7] dark:bg-[#64D2FF] text-white dark:text-black shadow-xs',
    switchBg: 'bg-[#34C759] dark:bg-[#30D158]',
    dotBg: 'bg-[#0284C7] dark:bg-[#64D2FF]',
    glowBg: 'bg-[#0284C7]/18 dark:bg-[#64D2FF]/20',
    softBg: 'bg-[#0284C7]/[0.09] dark:bg-[#64D2FF]/[0.16]',
    softBorder: 'border-[#0284C7]/30 dark:border-[#64D2FF]/35',
    softText: 'text-[#0284C7] dark:text-[#64D2FF]',
    accentRange: 'accent-[#0284C7] dark:accent-[#64D2FF]',
  },
  indigo: {
    accentHex: '#5856d6',
    pageBg: '',
    accentBg: 'bg-[#5856D6] dark:bg-[#5E5CE6]',
    accentCheckText: 'text-white',
    buttonBg: 'bg-[#5856D6] hover:bg-[#4947C2] dark:bg-[#5E5CE6] dark:hover:bg-[#7371EE] text-white',
    ringStroke: 'stroke-[#5856D6] dark:stroke-[#5E5CE6]',
    ringFill: 'fill-[#5856D6] dark:fill-[#5E5CE6]',
    ringTrack: 'stroke-black/[0.07] dark:stroke-white/[0.10]',
    ringFocus: 'focus-visible:ring-[#5856D6]/40 dark:focus-visible:ring-[#5E5CE6]/40',
    pillActive: 'bg-[#5856D6] dark:bg-[#5E5CE6] text-white shadow-xs',
    switchBg: 'bg-[#34C759] dark:bg-[#30D158]',
    dotBg: 'bg-[#5856D6] dark:bg-[#5E5CE6]',
    glowBg: 'bg-[#5856D6]/18 dark:bg-[#5E5CE6]/22',
    softBg: 'bg-[#5856D6]/[0.09] dark:bg-[#5E5CE6]/[0.16]',
    softBorder: 'border-[#5856D6]/30 dark:border-[#5E5CE6]/35',
    softText: 'text-[#5856D6] dark:text-[#7D7AFF]',
    accentRange: 'accent-[#5856D6] dark:accent-[#5E5CE6]',
  },
  cyan: {
    accentHex: '#007aff',
    pageBg: '',
    accentBg: 'bg-[#007AFF] dark:bg-[#0A84FF]',
    accentCheckText: 'text-white',
    buttonBg: 'bg-[#007AFF] hover:bg-[#0066D6] dark:bg-[#0A84FF] dark:hover:bg-[#409CFF] text-white',
    ringStroke: 'stroke-[#007AFF] dark:stroke-[#0A84FF]',
    ringFill: 'fill-[#007AFF] dark:fill-[#0A84FF]',
    ringTrack: 'stroke-black/[0.07] dark:stroke-white/[0.10]',
    ringFocus: 'focus-visible:ring-[#007AFF]/40 dark:focus-visible:ring-[#0A84FF]/40',
    pillActive: 'bg-[#007AFF] dark:bg-[#0A84FF] text-white shadow-xs',
    switchBg: 'bg-[#34C759] dark:bg-[#30D158]',
    dotBg: 'bg-[#007AFF] dark:bg-[#0A84FF]',
    glowBg: 'bg-[#007AFF]/18 dark:bg-[#0A84FF]/22',
    softBg: 'bg-[#007AFF]/[0.09] dark:bg-[#0A84FF]/[0.16]',
    softBorder: 'border-[#007AFF]/30 dark:border-[#0A84FF]/35',
    softText: 'text-[#007AFF] dark:text-[#0A84FF]',
    accentRange: 'accent-[#007AFF] dark:accent-[#0A84FF]',
  },
  amber: {
    accentHex: '#d97706',
    pageBg: '',
    accentBg: 'bg-[#D97706] dark:bg-[#FF9F0A]',
    accentCheckText: 'text-white dark:text-black',
    buttonBg: 'bg-[#D97706] hover:bg-[#B45309] dark:bg-[#FF9F0A] dark:hover:bg-[#FFB340] text-white dark:text-black',
    ringStroke: 'stroke-[#D97706] dark:stroke-[#FF9F0A]',
    ringFill: 'fill-[#D97706] dark:fill-[#FF9F0A]',
    ringTrack: 'stroke-black/[0.07] dark:stroke-white/[0.10]',
    ringFocus: 'focus-visible:ring-[#D97706]/40 dark:focus-visible:ring-[#FF9F0A]/40',
    pillActive: 'bg-[#D97706] dark:bg-[#FF9F0A] text-white dark:text-black shadow-xs',
    switchBg: 'bg-[#34C759] dark:bg-[#30D158]',
    dotBg: 'bg-[#D97706] dark:bg-[#FF9F0A]',
    glowBg: 'bg-[#D97706]/18 dark:bg-[#FF9F0A]/20',
    softBg: 'bg-[#D97706]/[0.09] dark:bg-[#FF9F0A]/[0.16]',
    softBorder: 'border-[#D97706]/30 dark:border-[#FF9F0A]/35',
    softText: 'text-[#B45309] dark:text-[#FF9F0A]',
    accentRange: 'accent-[#D97706] dark:accent-[#FF9F0A]',
  },
  slate: {
    accentHex: '#1d1d1f',
    pageBg: '',
    accentBg: 'bg-[#1D1D1F] dark:bg-[#F5F5F7]',
    accentCheckText: 'text-white dark:text-[#1D1D1F]',
    buttonBg: 'bg-[#1D1D1F] hover:bg-black dark:bg-[#F5F5F7] dark:hover:bg-white text-white dark:text-[#1D1D1F]',
    ringStroke: 'stroke-[#1D1D1F] dark:stroke-[#F5F5F7]',
    ringFill: 'fill-[#1D1D1F] dark:fill-[#F5F5F7]',
    ringTrack: 'stroke-black/[0.08] dark:stroke-white/[0.12]',
    ringFocus: 'focus-visible:ring-[#1D1D1F]/30 dark:focus-visible:ring-white/30',
    pillActive: 'bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#1D1D1F] shadow-xs',
    switchBg: 'bg-[#34C759] dark:bg-[#30D158]',
    dotBg: 'bg-[#1D1D1F] dark:bg-[#F5F5F7]',
    glowBg: 'bg-black/10 dark:bg-white/15',
    softBg: 'bg-black/[0.06] dark:bg-white/[0.10]',
    softBorder: 'border-black/20 dark:border-white/25',
    softText: 'text-[#1D1D1F] dark:text-[#F5F5F7]',
    accentRange: 'accent-[#1D1D1F] dark:accent-[#F5F5F7]',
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
