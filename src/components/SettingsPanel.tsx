import React, { useState, useEffect } from 'react';
import { AmbientSoundType, Durations, ThemePreset } from '../types';
import { AMBIENT_SOUNDS, ModeTheme, THEME_PRESETS } from '../constants';
import { X, Volume2, VolumeX, Trash2, Waves } from './icons';
import { isWakeLockSupported } from '../hooks/useWakeLock';

interface SettingsPanelProps {
  theme: ModeTheme;
  themePreset: ThemePreset;
  setThemePreset: (value: ThemePreset) => void;
  durations: Durations;
  setDurations: (value: Durations) => void;
  dailyGoal: number;
  setDailyGoal: (value: number) => void;
  autoStartBreaks: boolean;
  setAutoStartBreaks: (value: boolean) => void;
  autoStartPomodoros: boolean;
  setAutoStartPomodoros: (value: boolean) => void;
  autoZenOnFocus: boolean;
  setAutoZenOnFocus: (value: boolean) => void;
  soundEnabled: boolean;
  setSoundEnabled: (value: boolean) => void;
  volume: number;
  setVolume: (value: number) => void;
  ambientSound: AmbientSoundType;
  setAmbientSound: (value: AmbientSoundType) => void;
  ambientVolume: number;
  setAmbientVolume: (value: number) => void;
  ambientOnlyDuringFocus: boolean;
  setAmbientOnlyDuringFocus: (value: boolean) => void;
  isPreviewingAmbient: boolean;
  onTogglePreviewAmbient: () => void;
  keepScreenAwake: boolean;
  setKeepScreenAwake: (value: boolean) => void;
  onTestSound: () => void;
  onResetStats: () => void;
  onClose: () => void;
}

interface NumberInputProps {
  id: string;
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  focusRingClass: string;
  onChange: (value: number) => void;
}

const NumberInput: React.FC<NumberInputProps> = ({
  id,
  label,
  unit,
  value,
  min,
  max,
  focusRingClass,
  onChange,
}) => {
  const [localValue, setLocalValue] = useState(value.toString());

  useEffect(() => {
    setLocalValue(value.toString());
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setLocalValue(raw);
    const parsed = parseInt(raw, 10);
    if (!Number.isNaN(parsed) && parsed >= min && parsed <= max) {
      onChange(parsed);
    }
  };

  const handleBlur = () => {
    const parsed = parseInt(localValue, 10);
    if (Number.isNaN(parsed)) {
      setLocalValue(value.toString());
      return;
    }
    const clamped = Math.max(min, Math.min(max, parsed));
    setLocalValue(clamped.toString());
    if (clamped !== value) {
      onChange(clamped);
    }
  };

  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <label htmlFor={id} className="text-[14px] text-[var(--apple-text)]">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          value={localValue}
          onChange={handleChange}
          onBlur={handleBlur}
          min={min}
          max={max}
          className={`w-16 text-center bg-[var(--apple-surface-secondary)] text-[var(--apple-text)] rounded-[10px] px-2 py-1.5 text-sm tabular-nums border border-[var(--apple-hairline)] focus:outline-none focus-visible:ring-2 ${focusRingClass} transition-colors`}
        />
        <span className="text-xs text-[var(--apple-text-secondary)] w-9">{unit}</span>
      </div>
    </div>
  );
};

interface ToggleRowProps {
  label: string;
  checked: boolean;
  activeBgClass: string;
  onChange: (next: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ label, checked, activeBgClass, onChange }) => (
  <div className="flex items-center justify-between gap-4 px-4 py-3">
    <span className="text-[14px] text-[var(--apple-text)]">{label}</span>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`w-[46px] h-[28px] rounded-full apple-spring transition-colors duration-200 cursor-pointer flex items-center px-[2px] flex-shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-black/25 dark:focus-visible:ring-white/30 ${
        checked ? activeBgClass : 'bg-[var(--apple-fill)]'
      }`}
    >
      <span
        className={`w-[24px] h-[24px] bg-white rounded-full shadow-[0_1px_3px_rgba(0,0,0,0.22)] transform apple-spring transition-transform duration-200 ${
          checked ? 'translate-x-[18px]' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);

const SettingsPanel: React.FC<SettingsPanelProps> = React.memo(
  ({
    theme,
    themePreset,
    setThemePreset,
    durations,
    setDurations,
    dailyGoal,
    setDailyGoal,
    autoStartBreaks,
    setAutoStartBreaks,
    autoStartPomodoros,
    setAutoStartPomodoros,
    autoZenOnFocus,
    setAutoZenOnFocus,
    soundEnabled,
    setSoundEnabled,
    volume,
    setVolume,
    ambientSound,
    setAmbientSound,
    ambientVolume,
    setAmbientVolume,
    ambientOnlyDuringFocus,
    setAmbientOnlyDuringFocus,
    isPreviewingAmbient,
    onTogglePreviewAmbient,
    keepScreenAwake,
    setKeepScreenAwake,
    onTestSound,
    onResetStats,
    onClose,
  }) => {
    const [confirmReset, setConfirmReset] = useState(false);
    const selectedAmbient = AMBIENT_SOUNDS.find((item) => item.id === ambientSound);

    return (
      <section
        aria-label="Configuración"
        className="mb-6 apple-surface rounded-[22px] overflow-hidden animate-fade-in"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b apple-divider">
          <h2 className="font-semibold text-[16px] tracking-[-0.02em] text-[var(--apple-text)]">
            Configuración
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar configuración"
            className="w-8 h-8 rounded-full flex items-center justify-center bg-[var(--apple-surface-secondary)] text-[var(--apple-text-secondary)] hover:text-[var(--apple-text)] transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-5">
          {/* Visual Theme Color Presets */}
          <div className="space-y-2.5">
            <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--apple-text-secondary)] px-1 block">
              Apariencia y color
            </span>
            <div
              role="radiogroup"
              aria-label="Seleccionar paleta de color"
              className="grid grid-cols-3 sm:grid-cols-5 gap-2"
            >
              {THEME_PRESETS.map((preset) => {
                const isSelected = preset.id === themePreset;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setThemePreset(preset.id)}
                    className={`flex flex-col items-center gap-1.5 py-2.5 px-1.5 rounded-[14px] border transition-all cursor-pointer focus:outline-none focus-visible:ring-2 ${theme.ringFocus} ${
                      isSelected
                        ? `${theme.softBg} ${theme.softBorder}`
                        : 'bg-[var(--apple-surface-secondary)]/70 border-transparent hover:bg-[var(--apple-surface-secondary)]'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full shadow-xs ring-2 ring-white dark:ring-[#1C1C1E]"
                      style={{
                        background: `linear-gradient(135deg, ${preset.swatchHex} 55%, ${preset.secondaryHex} 55%)`,
                      }}
                    />
                    <span className="text-[11px] font-medium text-[var(--apple-text)] truncate max-w-full">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Inset Grouped List: Durations */}
          <div>
            <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--apple-text-secondary)] px-1 mb-2 block">
              Temporizador y meta
            </span>
            <div className="rounded-[16px] bg-[var(--apple-surface-secondary)]/55 border border-[var(--apple-hairline)] divide-y divide-[var(--apple-hairline)] overflow-hidden">
              <NumberInput
                id="setting-pomodoro"
                label="Pomodoro"
                unit="min"
                value={durations.pomodoro}
                min={1}
                max={999}
                focusRingClass={theme.ringFocus}
                onChange={(v) => setDurations({ ...durations, pomodoro: v })}
              />
              <NumberInput
                id="setting-short-break"
                label="Descanso corto"
                unit="min"
                value={durations.shortBreak}
                min={1}
                max={999}
                focusRingClass={theme.ringFocus}
                onChange={(v) => setDurations({ ...durations, shortBreak: v })}
              />
              <NumberInput
                id="setting-long-break"
                label="Descanso largo"
                unit="min"
                value={durations.longBreak}
                min={1}
                max={999}
                focusRingClass={theme.ringFocus}
                onChange={(v) => setDurations({ ...durations, longBreak: v })}
              />
              <NumberInput
                id="setting-daily-goal"
                label="Meta diaria"
                unit="pom."
                value={dailyGoal}
                min={1}
                max={24}
                focusRingClass={theme.ringFocus}
                onChange={setDailyGoal}
              />
            </div>
          </div>

          {/* Inset Grouped List: Behavior */}
          <div>
            <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--apple-text-secondary)] px-1 mb-2 block">
              Flujo de enfoque
            </span>
            <div className="rounded-[16px] bg-[var(--apple-surface-secondary)]/55 border border-[var(--apple-hairline)] divide-y divide-[var(--apple-hairline)] overflow-hidden">
              <ToggleRow
                label="Auto-iniciar descansos"
                checked={autoStartBreaks}
                activeBgClass={theme.switchBg}
                onChange={setAutoStartBreaks}
              />
              <ToggleRow
                label="Auto-iniciar pomodoros"
                checked={autoStartPomodoros}
                activeBgClass={theme.switchBg}
                onChange={setAutoStartPomodoros}
              />
              <ToggleRow
                label="Auto-activar modo Zen al enfocar"
                checked={autoZenOnFocus}
                activeBgClass={theme.switchBg}
                onChange={setAutoZenOnFocus}
              />
              {isWakeLockSupported && (
                <ToggleRow
                  label="Mantener pantalla activa"
                  checked={keepScreenAwake}
                  activeBgClass={theme.switchBg}
                  onChange={setKeepScreenAwake}
                />
              )}
            </div>
          </div>

          {/* Inset Grouped List: Alerts & Sound */}
          <div>
            <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--apple-text-secondary)] px-1 mb-2 block">
              Alertas
            </span>
            <div className="rounded-[16px] bg-[var(--apple-surface-secondary)]/55 border border-[var(--apple-hairline)] divide-y divide-[var(--apple-hairline)] overflow-hidden">
              <ToggleRow
                label="Efectos de sonido"
                checked={soundEnabled}
                activeBgClass={theme.switchBg}
                onChange={setSoundEnabled}
              />

              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-2 text-[var(--apple-text-secondary)]">
                  {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                  <span className="text-xs font-medium">Volumen</span>
                </div>
                <div className="flex items-center gap-3 flex-1 max-w-[220px]">
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.1}
                    value={volume}
                    disabled={!soundEnabled}
                    aria-label="Volumen de sonido"
                    onChange={(e) => setVolume(parseFloat(e.target.value))}
                    className={`w-full ${theme.accentRange} cursor-pointer disabled:opacity-40`}
                  />
                  <button
                    type="button"
                    onClick={onTestSound}
                    className="text-xs font-medium px-3 py-1 rounded-[10px] bg-[var(--apple-surface)] border border-[var(--apple-hairline)] text-[var(--apple-text)] hover:bg-[var(--apple-fill)] transition-colors cursor-pointer flex-shrink-0"
                  >
                    Probar
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Ambient Sound / White Noise */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5">
                <Waves size={15} className="text-[var(--apple-text-secondary)]" />
                <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--apple-text-secondary)]">
                  Sonido ambiente
                </span>
              </div>
              {selectedAmbient && (
                <span className="text-xs text-[var(--apple-text-tertiary)]">
                  {selectedAmbient.description}
                </span>
              )}
            </div>

            <div
              role="radiogroup"
              aria-label="Seleccionar sonido ambiente"
              className="grid grid-cols-2 sm:grid-cols-3 gap-2"
            >
              {AMBIENT_SOUNDS.map((item) => {
                const isSelected = ambientSound === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setAmbientSound(item.id)}
                    className={`px-3 py-2 rounded-[12px] text-xs font-medium transition-all cursor-pointer text-center border focus:outline-none focus-visible:ring-2 ${theme.ringFocus} ${
                      isSelected
                        ? `${theme.pillActive} border-transparent`
                        : 'bg-[var(--apple-surface-secondary)]/70 text-[var(--apple-text)] border-transparent hover:bg-[var(--apple-surface-secondary)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {ambientSound !== 'none' && (
              <div className="rounded-[16px] bg-[var(--apple-surface-secondary)]/55 border border-[var(--apple-hairline)] divide-y divide-[var(--apple-hairline)] overflow-hidden">
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="text-xs font-medium text-[var(--apple-text-secondary)]">
                    Volumen ambiente
                  </span>
                  <div className="flex items-center gap-3 flex-1 max-w-[230px]">
                    <input
                      type="range"
                      min={0.05}
                      max={1}
                      step={0.05}
                      value={ambientVolume}
                      aria-label="Volumen de sonido ambiente"
                      onChange={(e) => setAmbientVolume(parseFloat(e.target.value))}
                      className={`w-full ${theme.accentRange} cursor-pointer`}
                    />
                    <button
                      type="button"
                      onClick={onTogglePreviewAmbient}
                      className={`text-xs font-medium px-3 py-1 rounded-[10px] transition-colors cursor-pointer flex-shrink-0 ${
                        isPreviewingAmbient
                          ? `${theme.pillActive}`
                          : 'bg-[var(--apple-surface)] border border-[var(--apple-hairline)] text-[var(--apple-text)] hover:bg-[var(--apple-fill)]'
                      }`}
                    >
                      {isPreviewingAmbient ? 'Detener' : 'Escuchar'}
                    </button>
                  </div>
                </div>

                <ToggleRow
                  label="Solo durante sesiones de enfoque"
                  checked={ambientOnlyDuringFocus}
                  activeBgClass={theme.switchBg}
                  onChange={setAmbientOnlyDuringFocus}
                />
              </div>
            )}
          </div>

          {/* Data Reset Footer */}
          <div className="pt-2 border-t apple-divider flex items-center justify-between px-1">
            <span className="text-xs text-[var(--apple-text-tertiary)]">Datos locales</span>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FF3B30] hover:opacity-80 cursor-pointer py-1"
              >
                <Trash2 size={14} />
                Reiniciar estadísticas
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="text-xs px-3 py-1.5 rounded-[10px] bg-[var(--apple-surface-secondary)] text-[var(--apple-text)] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetStats();
                    setConfirmReset(false);
                  }}
                  className="text-xs px-3 py-1.5 rounded-[10px] bg-[#FF3B30] hover:bg-[#D70015] text-white font-semibold cursor-pointer"
                >
                  Confirmar borrado
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }
);

SettingsPanel.displayName = 'SettingsPanel';

export default SettingsPanel;
