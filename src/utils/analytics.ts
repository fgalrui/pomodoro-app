import { Durations, SessionHistoryByDate, TaskItem, ThemePreset } from '../types';
import { MAX_HISTORY_DAYS, getTodayISODate } from '../constants';

export interface DailyStatPoint {
  date: string; // YYYY-MM-DD
  shortLabel: string; // e.g. "lun", "9/12"
  sessions: number;
  minutes: number;
}

export interface AnalyticsSummary {
  currentStreak: number;
  bestStreak: number;
  bestDaySessions: number;
  averageDailyMinutes: number;
  totalRangeSessions: number;
  totalRangeMinutes: number;
}

export interface BackupPayload {
  version: 2;
  exportedAt: string;
  historyByDate: SessionHistoryByDate;
  lifetimeMinutes: number;
  tasks: TaskItem[];
  durations?: Durations;
  dailyGoal?: number;
  themePreset?: ThemePreset;
}

export function computeNextTickDelayMs(endTime: number, now: number): number {
  const remainingMs = endTime - now;
  if (remainingMs <= 0) return 0;
  const remainder = remainingMs % 1000;
  // Wake up right after the exact second boundary (+15ms buffer to avoid early wakeups)
  return remainder === 0 ? 1015 : remainder + 15;
}

export function computeRemainingSeconds(endTime: number, now: number): number {
  return Math.max(0, Math.ceil((endTime - now) / 1000));
}

export function pruneOldHistory(
  history: SessionHistoryByDate,
  maxDays: number = MAX_HISTORY_DAYS
): SessionHistoryByDate {
  const keys = Object.keys(history).sort();
  if (keys.length <= maxDays) return history;
  const pruned: SessionHistoryByDate = {};
  for (const key of keys.slice(-maxDays)) {
    pruned[key] = history[key];
  }
  return pruned;
}

function addDays(base: Date, offsetDays: number): Date {
  const copy = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  copy.setDate(copy.getDate() + offsetDays);
  return copy;
}

const WEEKDAY_SHORT = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

export function computeDailySeries(
  history: SessionHistoryByDate,
  days: number,
  referenceDate: Date = new Date()
): DailyStatPoint[] {
  const points: DailyStatPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = addDays(referenceDate, -i);
    const iso = getTodayISODate(d);
    const daySessions = history[iso] ?? [];
    const minutes = daySessions.reduce((acc, s) => acc + s.duration, 0);
    const shortLabel =
      days <= 7 ? WEEKDAY_SHORT[d.getDay()] : `${d.getDate()}/${d.getMonth() + 1}`;
    points.push({
      date: iso,
      shortLabel,
      sessions: daySessions.length,
      minutes,
    });
  }
  return points;
}

export function computeAnalyticsSummary(
  history: SessionHistoryByDate,
  rangeDays: number,
  referenceDate: Date = new Date()
): AnalyticsSummary {
  const series = computeDailySeries(history, rangeDays, referenceDate);
  const totalRangeSessions = series.reduce((acc, d) => acc + d.sessions, 0);
  const totalRangeMinutes = series.reduce((acc, d) => acc + d.minutes, 0);
  const bestDaySessions = series.reduce((max, d) => Math.max(max, d.sessions), 0);
  const averageDailyMinutes = Math.round(totalRangeMinutes / Math.max(1, rangeDays));

  // Current streak: count backwards from today (or yesterday if today has 0 sessions so far)
  const todayIso = getTodayISODate(referenceDate);
  const hasToday = (history[todayIso]?.length ?? 0) > 0;
  let currentStreak = 0;
  let cursorOffset = hasToday ? 0 : -1;

  while (cursorOffset >= -365) {
    const iso = getTodayISODate(addDays(referenceDate, cursorOffset));
    if ((history[iso]?.length ?? 0) > 0) {
      currentStreak += 1;
      cursorOffset -= 1;
    } else {
      break;
    }
  }

  // Best streak across stored dates
  const activeDates = Object.keys(history)
    .filter((k) => (history[k]?.length ?? 0) > 0)
    .sort();

  let bestStreak = currentStreak;
  let running = 0;
  let prevTime: number | null = null;

  for (const iso of activeDates) {
    const [y, m, d] = iso.split('-').map(Number);
    const currentMs = Date.UTC(y, m - 1, d);
    if (prevTime !== null && currentMs - prevTime === 86_400_000) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > bestStreak) bestStreak = running;
    prevTime = currentMs;
  }

  return {
    currentStreak,
    bestStreak,
    bestDaySessions,
    averageDailyMinutes,
    totalRangeSessions,
    totalRangeMinutes,
  };
}

function escapeCSVField(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportHistoryToCSV(history: SessionHistoryByDate): string {
  const header = 'Fecha,Hora,Duracion (min),Tarea';
  const rows: string[] = [header];
  const sortedDates = Object.keys(history).sort();

  for (const date of sortedDates) {
    for (const session of history[date] ?? []) {
      rows.push(
        [
          escapeCSVField(date),
          escapeCSVField(session.time),
          String(session.duration),
          escapeCSVField(session.task ?? ''),
        ].join(',')
      );
    }
  }

  return rows.join('\n');
}

export function parseBackupJSON(rawText: string): BackupPayload {
  const parsed: unknown = JSON.parse(rawText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('El archivo no contiene un objeto JSON válido.');
  }

  const obj = parsed as Record<string, unknown>;
  if (!obj.historyByDate || typeof obj.historyByDate !== 'object' || Array.isArray(obj.historyByDate)) {
    throw new Error('Falta el campo "historyByDate" en la copia de seguridad.');
  }

  const sanitizedHistory: SessionHistoryByDate = {};
  for (const [dateKey, list] of Object.entries(obj.historyByDate as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !Array.isArray(list)) continue;
    sanitizedHistory[dateKey] = list
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item, idx) => ({
        id: typeof item.id === 'string' && item.id ? item.id : `${dateKey}-${idx}`,
        time: typeof item.time === 'string' ? item.time : '00:00',
        duration:
          typeof item.duration === 'number' && Number.isFinite(item.duration) && item.duration > 0
            ? Math.round(item.duration)
            : 25,
        task: typeof item.task === 'string' && item.task.trim() ? item.task.trim() : undefined,
      }));
  }

  const sanitizedTasks: TaskItem[] = Array.isArray(obj.tasks)
    ? obj.tasks
        .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
        .map((t, idx) => ({
          id: typeof t.id === 'string' && t.id ? t.id : `imported-${idx}`,
          title: typeof t.title === 'string' ? t.title.slice(0, 120) : 'Tarea importada',
          estimatedPomodoros:
            typeof t.estimatedPomodoros === 'number'
              ? Math.max(1, Math.min(12, Math.round(t.estimatedPomodoros)))
              : 1,
          completedPomodoros:
            typeof t.completedPomodoros === 'number'
              ? Math.max(0, Math.round(t.completedPomodoros))
              : 0,
          completed: Boolean(t.completed),
          createdAt: typeof t.createdAt === 'number' ? t.createdAt : Date.now(),
        }))
    : [];

  const lifetimeMinutes =
    typeof obj.lifetimeMinutes === 'number' && Number.isFinite(obj.lifetimeMinutes) && obj.lifetimeMinutes >= 0
      ? Math.round(obj.lifetimeMinutes)
      : Object.values(sanitizedHistory)
          .flat()
          .reduce((sum, s) => sum + s.duration, 0);

  return {
    version: 2,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    historyByDate: pruneOldHistory(sanitizedHistory),
    lifetimeMinutes,
    tasks: sanitizedTasks,
    dailyGoal:
      typeof obj.dailyGoal === 'number' && obj.dailyGoal >= 1 && obj.dailyGoal <= 24
        ? Math.round(obj.dailyGoal)
        : undefined,
  };
}
