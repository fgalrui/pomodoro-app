import React, { useMemo, useRef, useState } from 'react';
import { Durations, SessionHistoryByDate, TaskItem, ThemePreset } from '../types';
import { ModeTheme, getTodayISODate } from '../constants';
import {
  BackupPayload,
  computeAnalyticsSummary,
  computeDailySeries,
  exportHistoryToCSV,
  parseBackupJSON,
} from '../utils/analytics';
import { BarChart3, Download, Flame, Upload, X } from './icons';

interface AnalyticsModalProps {
  theme: ModeTheme;
  themePreset: ThemePreset;
  historyByDate: SessionHistoryByDate;
  lifetimeMinutes: number;
  dailyGoal: number;
  durations: Durations;
  tasks: TaskItem[];
  onImportBackup: (payload: BackupPayload) => void;
  onClose: () => void;
}

function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const AnalyticsModal: React.FC<AnalyticsModalProps> = React.memo(
  ({
    theme,
    themePreset,
    historyByDate,
    lifetimeMinutes,
    dailyGoal,
    durations,
    tasks,
    onImportBackup,
    onClose,
  }) => {
    const [rangeDays, setRangeDays] = useState<7 | 14>(7);
    const [hoveredDate, setHoveredDate] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const series = useMemo(
      () => computeDailySeries(historyByDate, rangeDays),
      [historyByDate, rangeDays]
    );
    const summary = useMemo(
      () => computeAnalyticsSummary(historyByDate, rangeDays),
      [historyByDate, rangeDays]
    );

    const hoveredPoint = useMemo(
      () => series.find((d) => d.date === hoveredDate) ?? null,
      [hoveredDate, series]
    );

    const maxSessions = Math.max(dailyGoal, ...series.map((d) => d.sessions), 4);
    const goalLineY = 128 - (dailyGoal / maxSessions) * 108;

    const handleExportCSV = () => {
      const csv = exportHistoryToCSV(historyByDate);
      triggerFileDownload(
        `pomodoro-historial-${getTodayISODate()}.csv`,
        `\uFEFF${csv}`,
        'text/csv;charset=utf-8'
      );
      setFeedback({ type: 'ok', text: 'Historial exportado en CSV.' });
    };

    const handleExportJSON = () => {
      const payload: BackupPayload = {
        version: 2,
        exportedAt: new Date().toISOString(),
        historyByDate,
        lifetimeMinutes,
        tasks,
        durations,
        dailyGoal,
        themePreset,
      };
      triggerFileDownload(
        `pomodoro-backup-${getTodayISODate()}.json`,
        JSON.stringify(payload, null, 2),
        'application/json'
      );
      setFeedback({ type: 'ok', text: 'Copia de seguridad JSON descargada.' });
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = parseBackupJSON(String(reader.result ?? ''));
          onImportBackup(parsed);
          setFeedback({ type: 'ok', text: 'Copia de seguridad restaurada correctamente.' });
        } catch (err) {
          setFeedback({
            type: 'err',
            text: err instanceof Error ? err.message : 'No se pudo leer el archivo JSON.',
          });
        }
      };
      reader.readAsText(file);
    };

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="analytics-modal-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/55 backdrop-blur-xs animate-fade-in"
        onClick={onClose}
      >
        <div
          className="w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-white dark:bg-gray-900 rounded-3xl p-5 sm:p-6 shadow-2xl border border-gray-200/80 dark:border-gray-800"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className={`p-2 rounded-xl ${theme.softBg}`}>
                <BarChart3 size={18} className={theme.softText} />
              </div>
              <div>
                <h2
                  id="analytics-modal-title"
                  className="font-semibold text-gray-900 dark:text-gray-100 text-base"
                >
                  Estadísticas e historial
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Últimos {rangeDays} días · acumulado total {lifetimeMinutes} min
                </p>
              </div>
            </div>

            <button
              type="button"
              autoFocus
              onClick={onClose}
              aria-label="Cerrar estadísticas"
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* KPI Summary Row */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 mb-5">
            <div className="rounded-2xl bg-gray-50 dark:bg-gray-800/70 p-3.5 text-center border border-gray-100 dark:border-gray-800">
              <div className="flex items-center justify-center gap-1 text-amber-500 mb-1">
                <Flame size={15} />
                <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                  Racha
                </span>
              </div>
              <div className="text-2xl font-light text-gray-900 dark:text-gray-50 tabular-nums">
                {summary.currentStreak}
                <span className="text-xs text-gray-400 ml-0.5">d</span>
              </div>
              <div className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">
                récord: {summary.bestStreak} d
              </div>
            </div>

            <div className="rounded-2xl bg-gray-50 dark:bg-gray-800/70 p-3.5 text-center border border-gray-100 dark:border-gray-800">
              <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                Promedio
              </div>
              <div className="text-2xl font-light text-gray-900 dark:text-gray-50 tabular-nums">
                {summary.averageDailyMinutes}
                <span className="text-xs text-gray-400 ml-0.5">m</span>
              </div>
              <div className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">por día</div>
            </div>

            <div className="rounded-2xl bg-gray-50 dark:bg-gray-800/70 p-3.5 text-center border border-gray-100 dark:border-gray-800">
              <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                Periodo
              </div>
              <div className="text-2xl font-light text-gray-900 dark:text-gray-50 tabular-nums">
                {summary.totalRangeSessions}
              </div>
              <div className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">
                {summary.totalRangeMinutes} min
              </div>
            </div>
          </div>

          {/* Range Switcher + Hover Readout */}
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-gray-500 dark:text-gray-400 h-4">
              {hoveredPoint
                ? `${hoveredPoint.date}: ${hoveredPoint.sessions} pomodoros (${hoveredPoint.minutes} min)`
                : `Meta diaria: ${dailyGoal} pomodoros`}
            </span>

            <div className="inline-flex p-0.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-xs">
              {([7, 14] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setRangeDays(days)}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                    rangeDays === days
                      ? theme.pillActive
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                  }`}
                >
                  {days} días
                </button>
              ))}
            </div>
          </div>

          {/* Pure SVG Bar Chart */}
          <div className="rounded-2xl bg-gray-50/80 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 p-3 mb-5">
            <svg
              viewBox="0 0 420 156"
              className="w-full h-40 overflow-visible"
              role="img"
              aria-label={`Gráfico de pomodoros de los últimos ${rangeDays} días`}
            >
              {/* Daily goal dashed line */}
              <line
                x1="8"
                x2="412"
                y1={goalLineY}
                y2={goalLineY}
                stroke="currentColor"
                strokeDasharray="4 4"
                className="text-gray-300 dark:text-gray-700"
                strokeWidth="1"
              />

              {/* Baseline */}
              <line
                x1="8"
                x2="412"
                y1="128"
                y2="128"
                stroke="currentColor"
                className="text-gray-200 dark:text-gray-800"
                strokeWidth="1"
              />

              {series.map((point, idx) => {
                const slotWidth = 404 / series.length;
                const barWidth = Math.min(26, slotWidth * 0.56);
                const x = 8 + idx * slotWidth + (slotWidth - barWidth) / 2;
                const barHeight =
                  point.sessions > 0
                    ? Math.max(6, (point.sessions / maxSessions) * 108)
                    : 3;
                const y = 128 - barHeight;
                const isHovered = hoveredDate === point.date;

                return (
                  <g
                    key={point.date}
                    onMouseEnter={() => setHoveredDate(point.date)}
                    onMouseLeave={() => setHoveredDate(null)}
                    className="cursor-pointer"
                  >
                    <title>
                      {point.date}: {point.sessions} pomodoros ({point.minutes} min)
                    </title>
                    {/* Invisible hit area */}
                    <rect
                      x={8 + idx * slotWidth}
                      y="10"
                      width={slotWidth}
                      height="136"
                      fill="transparent"
                    />
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={barHeight}
                      rx={Math.min(6, barWidth / 2)}
                      className={
                        point.sessions > 0
                          ? `${theme.ringFill} transition-opacity duration-200 ${
                              isHovered ? 'opacity-100' : 'opacity-85'
                            }`
                          : 'fill-gray-200 dark:fill-gray-700'
                      }
                    />
                    {point.sessions > 0 && (
                      <text
                        x={x + barWidth / 2}
                        y={y - 5}
                        textAnchor="middle"
                        className="fill-gray-500 dark:fill-gray-400 text-[9px] font-medium tabular-nums"
                      >
                        {point.sessions}
                      </text>
                    )}
                    <text
                      x={x + barWidth / 2}
                      y="145"
                      textAnchor="middle"
                      className="fill-gray-400 dark:fill-gray-500 text-[9px]"
                    >
                      {point.shortLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Export / Import Backup Actions */}
          <div className="border-t border-gray-100 dark:border-gray-800 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-gray-600 dark:text-gray-300">
                Exportar e importar datos
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 transition-colors cursor-pointer"
                >
                  <Download size={14} />
                  CSV
                </button>
                <button
                  type="button"
                  onClick={handleExportJSON}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 transition-colors cursor-pointer"
                >
                  <Download size={14} />
                  Backup JSON
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium ${theme.buttonBg} transition-colors cursor-pointer`}
                >
                  <Upload size={14} />
                  Importar
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            </div>

            {feedback && (
              <p
                role="status"
                className={`mt-2.5 text-xs ${
                  feedback.type === 'ok'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {feedback.text}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }
);

AnalyticsModal.displayName = 'AnalyticsModal';

export default AnalyticsModal;
