import React, { useState } from 'react';
import { TaskItem } from '../types';
import { ModeTheme } from '../constants';
import { Check, ChevronDown, Plus, Trash2 } from './icons';

interface TaskListProps {
  theme: ModeTheme;
  tasks: TaskItem[];
  activeTaskId: string | null;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onSelectTask: (id: string | null) => void;
  onAddTask: (title: string, estimatedPomodoros: number) => void;
  onToggleComplete: (id: string) => void;
  onUpdateEstimate: (id: string, delta: number) => void;
  onDeleteTask: (id: string) => void;
  onClearCompleted: () => void;
}

const TaskList: React.FC<TaskListProps> = React.memo(
  ({
    theme,
    tasks,
    activeTaskId,
    isCollapsed,
    onToggleCollapse,
    onSelectTask,
    onAddTask,
    onToggleComplete,
    onUpdateEstimate,
    onDeleteTask,
    onClearCompleted,
  }) => {
    const [newTitle, setNewTitle] = useState('');
    const [newEstimate, setNewEstimate] = useState(1);

    const completedCount = tasks.filter((t) => t.completed).length;
    const activeTask = tasks.find((t) => t.id === activeTaskId);

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = newTitle.trim();
      if (!trimmed) return;
      onAddTask(trimmed, newEstimate);
      setNewTitle('');
      setNewEstimate(1);
    };

    return (
      <section aria-label="Lista de tareas" className="apple-surface-sm rounded-[20px] overflow-hidden mb-6">
        {/* Inset Grouped Header */}
        <div
          className={`flex items-center justify-between gap-2 px-4 sm:px-5 py-3.5 ${
            !isCollapsed ? 'border-b apple-divider' : ''
          }`}
        >
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-expanded={!isCollapsed}
            className="flex items-center gap-2 min-w-0 text-left cursor-pointer group focus:outline-none min-h-[28px]"
          >
            <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${theme.dotBg}`} />
            <h2 className="text-[13px] font-semibold tracking-[0.005em] text-[var(--apple-text)] flex items-center gap-1.5">
              Tareas
              {tasks.length > 0 && (
                <span className="text-xs font-medium text-[var(--apple-text-secondary)] tabular-nums">
                  {completedCount}/{tasks.length}
                </span>
              )}
            </h2>
            {isCollapsed && activeTask && (
              <span className="text-xs text-[var(--apple-text-secondary)] truncate max-w-[180px] sm:max-w-[260px]">
                · {activeTask.title}
              </span>
            )}
            <ChevronDown
              size={15}
              className={`text-[var(--apple-text-tertiary)] group-hover:text-[var(--apple-text)] apple-spring transition-transform duration-300 flex-shrink-0 ${
                isCollapsed ? '-rotate-90' : 'rotate-0'
              }`}
            />
          </button>

          {!isCollapsed && completedCount > 0 && (
            <button
              type="button"
              onClick={onClearCompleted}
              className={`text-xs font-medium ${theme.softText} hover:opacity-80 transition-opacity cursor-pointer flex-shrink-0`}
            >
              Limpiar completadas
            </button>
          )}
        </div>

        {!isCollapsed && (
          <div className="animate-fade-in">
            {/* Add Task Form */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 px-4 sm:px-5 py-3 border-b apple-divider bg-[var(--apple-surface-secondary)]/55"
            >
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Añadir una tarea..."
                aria-label="Nueva tarea"
                maxLength={120}
                className={`flex-1 min-w-0 bg-[var(--apple-surface)] px-3.5 py-2 rounded-[12px] text-sm text-[var(--apple-text)] placeholder-[var(--apple-text-tertiary)] border border-[var(--apple-hairline)] focus:outline-none focus-visible:ring-2 ${theme.ringFocus} transition-colors`}
              />

              <div
                className="flex items-center bg-[var(--apple-surface)] border border-[var(--apple-hairline)] rounded-[12px] px-1 py-0.5 flex-shrink-0"
                title="Pomodoros estimados"
              >
                <button
                  type="button"
                  onClick={() => setNewEstimate((v) => Math.max(1, v - 1))}
                  aria-label="Reducir pomodoros estimados"
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-[var(--apple-text-secondary)] hover:text-[var(--apple-text)] hover:bg-[var(--apple-fill)] text-sm cursor-pointer"
                >
                  −
                </button>
                <span className="w-8 text-center text-xs font-medium text-[var(--apple-text)] tabular-nums select-none">
                  {newEstimate}🍅
                </span>
                <button
                  type="button"
                  onClick={() => setNewEstimate((v) => Math.min(12, v + 1))}
                  aria-label="Aumentar pomodoros estimados"
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-[var(--apple-text-secondary)] hover:text-[var(--apple-text)] hover:bg-[var(--apple-fill)] text-sm cursor-pointer"
                >
                  +
                </button>
              </div>

              <button
                type="submit"
                disabled={!newTitle.trim()}
                aria-label="Añadir tarea"
                className={`${theme.buttonBg} w-9 h-9 rounded-[12px] flex items-center justify-center transition-all active:scale-[0.96] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0`}
              >
                <Plus size={18} />
              </button>
            </form>

            {/* Inset Grouped Task Rows with 1px hairlines */}
            {tasks.length === 0 ? (
              <p className="text-center text-xs text-[var(--apple-text-tertiary)] py-5 px-4">
                Añade tareas y selecciona una para llevar la cuenta de tus pomodoros.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--apple-hairline)] max-h-64 overflow-y-auto">
                {tasks.map((task) => {
                  const isActive = task.id === activeTaskId;
                  const progressRatio = Math.min(
                    1,
                    task.completedPomodoros / Math.max(1, task.estimatedPomodoros)
                  );
                  return (
                    <li
                      key={task.id}
                      className={`group relative flex items-center justify-between gap-2.5 px-4 sm:px-5 py-3 transition-colors ${
                        isActive
                          ? `${theme.softBg}`
                          : 'hover:bg-[var(--apple-surface-secondary)]/50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={task.completed}
                          aria-label={
                            task.completed
                              ? `Marcar "${task.title}" como pendiente`
                              : `Marcar "${task.title}" como completada`
                          }
                          onClick={() => onToggleComplete(task.id)}
                          className={`w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 apple-spring transition-all duration-200 active:scale-90 cursor-pointer ${
                            task.completed
                              ? `${theme.accentBg} ${theme.accentCheckText} border-transparent scale-105`
                              : 'border-[var(--apple-text-tertiary)] hover:border-[var(--apple-text)]'
                          }`}
                        >
                          {task.completed && <Check size={12} />}
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectTask(isActive ? null : task.id)}
                          className="text-left min-w-0 flex-1 cursor-pointer focus:outline-none py-0.5"
                          title={
                            isActive
                              ? 'Tarea activa (clic para deseleccionar)'
                              : 'Seleccionar como tarea activa'
                          }
                        >
                          <span
                            className={`block text-[14px] truncate transition-colors ${
                              task.completed
                                ? 'line-through text-[var(--apple-text-tertiary)]'
                                : isActive
                                  ? 'font-semibold text-[var(--apple-text)]'
                                  : 'font-normal text-[var(--apple-text)]'
                            }`}
                          >
                            {task.title}
                          </span>
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {isActive && !task.completed && (
                          <span
                            className={`hidden sm:inline-block text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full ${theme.softBg} ${theme.softText}`}
                          >
                            Activa
                          </span>
                        )}

                        <div className="inline-flex items-center gap-0.5 text-xs tabular-nums bg-[var(--apple-surface-secondary)] rounded-lg px-1.5 py-0.5">
                          <button
                            type="button"
                            onClick={() => onUpdateEstimate(task.id, -1)}
                            aria-label="Restar 1 pomodoro estimado"
                            className="text-[var(--apple-text-secondary)] hover:text-[var(--apple-text)] px-1 cursor-pointer"
                          >
                            −
                          </button>
                          <span className="text-[var(--apple-text)] font-medium px-0.5">
                            {task.completedPomodoros}/{task.estimatedPomodoros}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateEstimate(task.id, 1)}
                            aria-label="Sumar 1 pomodoro estimado"
                            className="text-[var(--apple-text-secondary)] hover:text-[var(--apple-text)] px-1 cursor-pointer"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          aria-label={`Eliminar "${task.title}"`}
                          className="p-1.5 rounded-lg text-[var(--apple-text-tertiary)] hover:text-[#FF3B30] hover:bg-[var(--apple-fill)] transition-colors cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      {/* Subtle bottom task progress hairline */}
                      <div
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 right-0 h-[2px] bg-transparent"
                      >
                        <div
                          className={`h-full w-full origin-left ${theme.accentBg} opacity-75 apple-spring transition-transform duration-500`}
                          style={{ transform: `scaleX(${task.completed ? 1 : progressRatio})` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </section>
    );
  }
);

TaskList.displayName = 'TaskList';

export default TaskList;
