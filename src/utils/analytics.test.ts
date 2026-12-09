import { describe, expect, it } from 'vitest';
import {
  computeAnalyticsSummary,
  computeDailySeries,
  computeNextTickDelayMs,
  computeRemainingSeconds,
  exportHistoryToCSV,
  parseBackupJSON,
  pruneOldHistory,
} from './analytics';
import { SessionHistoryByDate } from '../types';

describe('Timer boundary math (drift-free)', () => {
  it('computes exact remaining seconds using ceiling', () => {
    const end = 10_000;
    expect(computeRemainingSeconds(end, 9_999)).toBe(1);
    expect(computeRemainingSeconds(end, 9_001)).toBe(1);
    expect(computeRemainingSeconds(end, 9_000)).toBe(1);
    expect(computeRemainingSeconds(end, 8_999)).toBe(2);
    expect(computeRemainingSeconds(end, 10_000)).toBe(0);
    expect(computeRemainingSeconds(end, 12_500)).toBe(0);
  });

  it('aligns next tick timeout to exact second boundary + 15ms buffer', () => {
    expect(computeNextTickDelayMs(10_000, 9_650)).toBe(365);
    expect(computeNextTickDelayMs(10_000, 9_000)).toBe(1015);
    expect(computeNextTickDelayMs(10_000, 10_000)).toBe(0);
  });
});

describe('History pruning & midnight rollover series', () => {
  it('prunes history keeping the most recent N days in ISO order', () => {
    const history: SessionHistoryByDate = {
      '2026-11-01': [{ id: '1', time: '09:00', duration: 25 }],
      '2026-11-02': [{ id: '2', time: '09:00', duration: 25 }],
      '2026-11-03': [{ id: '3', time: '09:00', duration: 25 }],
      '2026-11-04': [{ id: '4', time: '09:00', duration: 25 }],
    };
    const pruned = pruneOldHistory(history, 2);
    expect(Object.keys(pruned)).toEqual(['2026-11-03', '2026-11-04']);
  });

  it('builds a 7-day daily series filling missing days with zero', () => {
    const ref = new Date(2026, 11, 9); // 2026-12-09
    const history: SessionHistoryByDate = {
      '2026-12-07': [{ id: 'a', time: '10:00', duration: 25 }],
      '2026-12-09': [
        { id: 'b', time: '09:00', duration: 25 },
        { id: 'c', time: '10:00', duration: 30 },
      ],
    };
    const series = computeDailySeries(history, 7, ref);
    expect(series).toHaveLength(7);
    expect(series[0].date).toBe('2026-12-03');
    expect(series[4]).toMatchObject({ date: '2026-12-07', sessions: 1, minutes: 25 });
    expect(series[5]).toMatchObject({ date: '2026-12-08', sessions: 0, minutes: 0 });
    expect(series[6]).toMatchObject({ date: '2026-12-09', sessions: 2, minutes: 55 });
  });
});

describe('Streak & analytics summary', () => {
  it('counts streak including today and keeps grace window if today has 0 sessions', () => {
    const ref = new Date(2026, 11, 9); // 2026-12-09
    const historyWithToday: SessionHistoryByDate = {
      '2026-12-07': [{ id: '1', time: '09:00', duration: 25 }],
      '2026-12-08': [{ id: '2', time: '09:00', duration: 25 }],
      '2026-12-09': [{ id: '3', time: '09:00', duration: 25 }],
    };
    expect(computeAnalyticsSummary(historyWithToday, 7, ref).currentStreak).toBe(3);

    const historyYesterdayOnly: SessionHistoryByDate = {
      '2026-12-07': [{ id: '1', time: '09:00', duration: 25 }],
      '2026-12-08': [{ id: '2', time: '09:00', duration: 25 }],
    };
    expect(computeAnalyticsSummary(historyYesterdayOnly, 7, ref).currentStreak).toBe(2);

    const brokenHistory: SessionHistoryByDate = {
      '2026-12-06': [{ id: '1', time: '09:00', duration: 25 }],
      '2026-12-07': [{ id: '2', time: '09:00', duration: 25 }],
    };
    const brokenSummary = computeAnalyticsSummary(brokenHistory, 7, ref);
    expect(brokenSummary.currentStreak).toBe(0);
    expect(brokenSummary.bestStreak).toBe(2);
  });
});

describe('CSV export & JSON backup validation', () => {
  it('escapes commas and quotes in CSV output', () => {
    const history: SessionHistoryByDate = {
      '2026-12-09': [
        { id: '1', time: '10:30', duration: 25, task: 'Informe "Q4", revisión final' },
      ],
    };
    const csv = exportHistoryToCSV(history);
    expect(csv).toBe(
      'Fecha,Hora,Duracion (min),Tarea\n2026-12-09,10:30,25,"Informe ""Q4"", revisión final"'
    );
  });

  it('parses and sanitizes valid backup JSON and rejects invalid payloads', () => {
    const raw = JSON.stringify({
      version: 2,
      historyByDate: {
        '2026-12-09': [{ id: 's1', time: '11:00', duration: 25, task: 'Focus' }],
        'bad-key': [{ id: 'x', time: '00:00', duration: 25 }],
      },
      tasks: [{ id: 't1', title: 'Estudiar', estimatedPomodoros: 99, completedPomodoros: 2, completed: false }],
      lifetimeMinutes: 25,
    });
    const parsed = parseBackupJSON(raw);
    expect(Object.keys(parsed.historyByDate)).toEqual(['2026-12-09']);
    expect(parsed.tasks[0].estimatedPomodoros).toBe(12); // clamped
    expect(() => parseBackupJSON('{}')).toThrow();
  });
});
