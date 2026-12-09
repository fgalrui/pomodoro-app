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
    <div className="flex items-center justify-between gap-4">
      <label htmlFor={id} className="text-sm text-gray-700 dark:text-gray-300">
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
          className={`w-16 text-center bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg px-2 py-1.5 text-sm tabular-nums focus:ring-2 ${focusRingClass} focus:outline-none transition-colors`}
        />
        <span className="text-xs text-gray-500 dark:text-gray-400 w-9">{unit}</span>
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
  <div className="flex items-center justify-between gap-4">
    <span className="text-sm text-gray-700 dark:text-gray-300">{label}</span>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`w-11 h-6 rounded-full transition-colors cursor-pointer flex items-center px-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 ${
        checked ? activeBgClass : 'bg-gray-200 dark:bg-gray-700'
      }`}
    >
      <span
        className={`w-5 h-5 bg-white rounded-full shadow-sm transform transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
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
        className="mb-6 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md rounded-2xl p-5 sm:p-6 shadow-lg border border-gray-200/70 dark:border-gray-800 animate-fade-in transition-colors"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold text-gray-900 dark:text-gray-100">Configuración</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar configuración"
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          {/* Visual Theme Color Presets */}
          <div className="space-y-2.5">
            <span className="text-sm font-medium text-gray-800 dark:text-gray-200 block">
              Tema de color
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
                    className={`flex flex-col items-center gap-1.5 py-2 px-1 rounded-xl border transition-all cursor-pointer focus:outline-none focus-visible:ring-2 ${theme.ringFocus} ${
                      isSelected
                        ? `${theme.softBg} ${theme.softBorder}`
                        : 'bg-gray-50/80 dark:bg-gray-800/60 border-gray-200/70 dark:border-gray-700/70 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full shadow-xs ring-2 ring-white dark:ring-gray-900"
                      style={{
                        background: `linear-gradient(135deg, ${preset.swatchHex} 55%, ${preset.secondaryHex} 55%)`,
                      }}
                    />
                    <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300 truncate max-w-full">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-gray-100 dark:border-gray-800 my-4" />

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

          <div className="border-t border-gray-100 dark:border-gray-800 my-4" />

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

          <div className="border-t border-gray-100 dark:border-gray-800 my-4" />

          <ToggleRow
            label="Efectos de sonido"
            checked={soundEnabled}
            activeBgClass={theme.switchBg}
            onChange={setSoundEnabled}
          />

          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
              {soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
              <span className="text-xs">Volumen</span>
            </div>
            <div className="flex items-center gap-3 flex-1 max-w-[210px]">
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
                className="text-xs font-medium px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 transition-colors cursor-pointer flex-shrink-0"
              >
                Probar
              </button>
            </div>
          </div>

          <div className="border-t border-gray-100 dark:border-gray-800 my-4" />

          {/* Ambient Sound / White Noise */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Waves size={16} className="text-gray-500 dark:text-gray-400" />
                <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                  Sonido ambiente
                </span>
              </div>
              {selectedAmbient && (
                <span className="text-xs text-gray-400 dark:text-gray-500">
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
                    className={`px-3 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer text-center border focus:outline-none focus-visible:ring-2 ${theme.ringFocus} ${
                      isSelected
                        ? `${theme.pillActive} border-transparent`
                        : 'bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 border-gray-200/70 dark:border-gray-700/70 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {ambientSound !== 'none' && (
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-gray-500 dark:text-gray-400">Volumen ambiente</span>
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
                      className={`text-xs font-medium px-2.5 py-1 rounded-lg transition-colors cursor-pointer flex-shrink-0 ${
                        isPreviewingAmbient
                          ? `${theme.pillActive}`
                          : 'bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200'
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

          <div className="border-t border-gray-100 dark:border-gray-800 pt-4 flex items-center justify-between">
            <span className="text-xs text-gray-500 dark:text-gray-400">Datos locales</span>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                <Trash2 size={14} />
                Reiniciar estadísticas
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="text-xs px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetStats();
                    setConfirmReset(false);
                  }}
                  className="text-xs px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-medium cursor-pointer"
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
