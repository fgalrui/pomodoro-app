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
      <section
        aria-label="Lista de tareas"
        className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm rounded-2xl p-4 sm:p-5 mb-6 shadow-sm border border-white/70 dark:border-gray-800/80 transition-colors"
      >
        <div className={`flex items-center justify-between gap-2 ${isCollapsed ? '' : 'mb-4'}`}>
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-expanded={!isCollapsed}
            className="flex items-center gap-2 min-w-0 text-left cursor-pointer group focus:outline-none"
          >
            <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${theme.dotBg}`} />
            <h2 className="text-sm font-medium text-gray-700 dark:text-gray-200 flex items-center gap-1.5">
              Tareas
              {tasks.length > 0 && (
                <span className="text-xs font-normal text-gray-400 dark:text-gray-500">
                  ({completedCount}/{tasks.length})
                </span>
              )}
            </h2>
            {isCollapsed && activeTask && (
              <span className="text-xs text-gray-400 dark:text-gray-500 truncate max-w-[180px] sm:max-w-[260px]">
                · {activeTask.title}
              </span>
            )}
            <ChevronDown
              size={15}
              className={`text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-200 transition-transform duration-300 flex-shrink-0 ${
                isCollapsed ? '-rotate-90' : 'rotate-0'
              }`}
            />
          </button>

          {!isCollapsed && completedCount > 0 && (
            <button
              type="button"
              onClick={onClearCompleted}
              className="text-xs text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer flex-shrink-0"
            >
              Limpiar completadas
            </button>
          )}
        </div>

        {!isCollapsed && (
          <div className="animate-fade-in">
            {/* Add Task Form */}
            <form onSubmit={handleSubmit} className="flex items-center gap-2 mb-4">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Añadir una tarea..."
            aria-label="Nueva tarea"
            maxLength={120}
            className={`flex-1 min-w-0 bg-gray-50 dark:bg-gray-800/80 px-3.5 py-2.5 rounded-xl text-sm text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 border border-gray-200/70 dark:border-gray-700/70 focus:ring-2 ${theme.ringFocus} focus:outline-none transition-colors`}
          />

          <div
            className="flex items-center bg-gray-50 dark:bg-gray-800/80 border border-gray-200/70 dark:border-gray-700/70 rounded-xl px-1.5 py-1 flex-shrink-0"
            title="Pomodoros estimados"
          >
            <button
              type="button"
              onClick={() => setNewEstimate((v) => Math.max(1, v - 1))}
              aria-label="Reducir pomodoros estimados"
              className="w-6 h-6 flex items-center justify-center rounded-lg text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200/70 dark:hover:bg-gray-700 text-sm cursor-pointer"
            >
              −
            </button>
            <span className="w-8 text-center text-xs font-medium text-gray-700 dark:text-gray-200 tabular-nums select-none">
              {newEstimate}🍅
            </span>
            <button
              type="button"
              onClick={() => setNewEstimate((v) => Math.min(12, v + 1))}
              aria-label="Aumentar pomodoros estimados"
              className="w-6 h-6 flex items-center justify-center rounded-lg text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200/70 dark:hover:bg-gray-700 text-sm cursor-pointer"
            >
              +
            </button>
          </div>

          <button
            type="submit"
            disabled={!newTitle.trim()}
            aria-label="Añadir tarea"
            className={`${theme.buttonBg} p-2.5 rounded-xl transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0`}
          >
            <Plus size={18} />
          </button>
        </form>

        {/* Task Items */}
        {tasks.length === 0 ? (
          <p className="text-center text-xs text-gray-400 dark:text-gray-500 py-3">
            Añade tareas y selecciona una para llevar la cuenta de tus pomodoros.
          </p>
        ) : (
          <ul className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {tasks.map((task) => {
              const isActive = task.id === activeTaskId;
              const progressRatio = Math.min(
                1,
                task.completedPomodoros / Math.max(1, task.estimatedPomodoros)
              );
              return (
                <li
                  key={task.id}
                  className={`group relative overflow-hidden flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl border transition-all ${
                    isActive
                      ? `${theme.softBg} ${theme.softBorder} shadow-xs`
                      : 'bg-gray-50/70 dark:bg-gray-800/50 border-transparent hover:border-gray-200 dark:hover:border-gray-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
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
                      className={`w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 transition-all duration-200 active:scale-90 cursor-pointer ${
                        task.completed
                          ? `${theme.accentBg} ${theme.accentCheckText} border-transparent scale-105`
                          : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-400'
                      }`}
                    >
                      {task.completed && <Check size={12} />}
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectTask(isActive ? null : task.id)}
                      className="text-left min-w-0 flex-1 cursor-pointer focus:outline-none"
                      title={
                        isActive
                          ? 'Tarea activa (clic para deseleccionar)'
                          : 'Seleccionar como tarea activa'
                      }
                    >
                      <span
                        className={`block text-sm truncate transition-colors ${
                          task.completed
                            ? 'line-through text-gray-400 dark:text-gray-500'
                            : isActive
                              ? 'font-medium text-gray-900 dark:text-white'
                              : 'text-gray-700 dark:text-gray-200'
                        }`}
                      >
                        {task.title}
                      </span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {isActive && !task.completed && (
                      <span
                        className={`hidden sm:inline-block text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded ${theme.softBg} ${theme.softText}`}
                      >
                        Activa
                      </span>
                    )}

                    <div className="inline-flex items-center gap-0.5 text-xs tabular-nums bg-white/80 dark:bg-gray-900/70 border border-gray-200/70 dark:border-gray-700/70 rounded-lg px-1.5 py-0.5">
                      <button
                        type="button"
                        onClick={() => onUpdateEstimate(task.id, -1)}
                        aria-label="Restar 1 pomodoro estimado"
                        className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 px-0.5 cursor-pointer"
                      >
                        −
                      </button>
                      <span className="text-gray-600 dark:text-gray-300 font-medium px-0.5">
                        {task.completedPomodoros}/{task.estimatedPomodoros}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateEstimate(task.id, 1)}
                        aria-label="Sumar 1 pomodoro estimado"
                        className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 px-0.5 cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Eliminar "${task.title}"`}
                      className="p-1 text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  {/* Subtle bottom task progress bar */}
                  <div
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-gray-200/60 dark:bg-gray-700/50"
                  >
                    <div
                      className={`h-full w-full origin-left ${theme.accentBg} transition-transform duration-500 ease-out`}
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
