'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Edit2,
  Plus,
  Trash2,
} from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import { ApiClientError, apiFetch } from '@/lib/api';
import { formatDeadline } from '@/lib/date';
import { Task, TaskPriority, TaskStatus } from '@/types';

interface TaskRowCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDeleteRequest: (task: Task) => void;
  onUpdated: (task: Task) => void;
}

const PRIORITY_TEXT_CLASS: Record<TaskPriority, string> = {
  High: 'text-red-700 font-semibold',
  Medium: 'text-amber-700 font-medium',
  Low: 'text-slate-600 font-medium',
};

const STATUS_TEXT_CLASS: Record<TaskStatus, string> = {
  Completed: 'text-emerald-700 font-medium',
  'In Progress': 'text-amber-700 font-medium',
  Pending: 'text-slate-700 font-medium',
};

export function TaskRowCard({
  task,
  onEdit,
  onDeleteRequest,
  onUpdated,
}: TaskRowCardProps) {
  const { showToast } = useToast();
  const [expanded, setExpanded] = useState(false);
  const [newSubtask, setNewSubtask] = useState('');
  const [busy, setBusy] = useState(false);

  const handleQuickComplete = async () => {
    setBusy(true);
    try {
      const nextStatus: TaskStatus =
        task.status === 'Completed' ? 'Pending' : 'Completed';
      const res =
        nextStatus === 'Completed'
          ? await apiFetch<{ task: Task }>(`/tasks/${task.id}/complete`, {
              method: 'PATCH',
            })
          : await apiFetch<{ task: Task }>(`/tasks/${task.id}`, {
              method: 'PATCH',
              body: JSON.stringify({ status: 'Pending' }),
            });
      onUpdated(res.data.task);
      showToast(
        nextStatus === 'Completed'
          ? 'Task marked as completed.'
          : 'Task reopened as pending.'
      );
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Failed to update task.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleStatusChange = async (nextStatus: TaskStatus) => {
    setBusy(true);
    try {
      const res = await apiFetch<{ task: Task }>(`/tasks/${task.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      onUpdated(res.data.task);
      showToast(`Status updated to ${nextStatus}.`);
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Failed to update status.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const handlePriorityChange = async (nextPriority: TaskPriority) => {
    setBusy(true);
    try {
      const res = await apiFetch<{ task: Task }>(`/tasks/${task.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ priority: nextPriority }),
      });
      onUpdated(res.data.task);
      showToast(`Priority updated to ${nextPriority}.`);
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Failed to update priority.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleToggleSubtask = async (subtaskId: string, currentCompleted: boolean) => {
    setBusy(true);
    try {
      const res = await apiFetch<{ task: Task }>(
        `/tasks/${task.id}/subtasks/${subtaskId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ completed: !currentCompleted }),
        }
      );
      onUpdated(res.data.task);
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Failed to update subtask.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newSubtask.trim();
    if (!title) {
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch<{ task: Task }>(`/tasks/${task.id}/subtasks`, {
        method: 'POST',
        body: JSON.stringify({ title }),
      });
      onUpdated(res.data.task);
      setNewSubtask('');
      setExpanded(true);
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Failed to add subtask.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSubtask = async (subtaskId: string) => {
    setBusy(true);
    try {
      const res = await apiFetch<{ task: Task }>(
        `/tasks/${task.id}/subtasks/${subtaskId}`,
        { method: 'DELETE' }
      );
      onUpdated(res.data.task);
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Failed to remove subtask.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <button
            type="button"
            onClick={handleQuickComplete}
            disabled={busy}
            aria-label={
              task.status === 'Completed'
                ? `Reopen task ${task.title}`
                : `Mark ${task.title} as completed`
            }
            className={`mt-0.5 shrink-0 rounded-md p-1 transition-colors ${
              task.status === 'Completed'
                ? 'text-emerald-700 hover:bg-emerald-50'
                : 'text-slate-400 hover:bg-slate-100 hover:text-emerald-700'
            }`}
          >
            <CheckCircle2 className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h3
                className={`text-base font-semibold leading-snug ${
                  task.status === 'Completed'
                    ? 'text-slate-400 line-through'
                    : 'text-slate-900'
                }`}
              >
                {task.title}
              </h3>

              {task.isOverdue && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Overdue
                </span>
              )}
            </div>

            {task.description && (
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {task.description}
              </p>
            )}

            {/* Clean Unboxed Metadata Line */}
            <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
              <span className={PRIORITY_TEXT_CLASS[task.priority]}>
                {task.priority} Priority
              </span>
              <span aria-hidden="true">·</span>
              <span className={STATUS_TEXT_CLASS[task.status]}>{task.status}</span>
              <span aria-hidden="true">·</span>
              <span>{task.category ? task.category.name : 'Uncategorized'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-slate-600">
                Due {formatDeadline(task.deadline)}
              </span>
              {task.subtaskStats.total > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums text-slate-700">
                    Subtasks {task.subtaskStats.completed}/{task.subtaskStats.total}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            aria-label={`Change priority for ${task.title}`}
            value={task.priority}
            disabled={busy}
            onChange={(e) => void handlePriorityChange(e.target.value as TaskPriority)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:outline-none"
          >
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>

          <select
            aria-label={`Change status for ${task.title}`}
            value={task.status}
            disabled={busy}
            onChange={(e) => void handleStatusChange(e.target.value as TaskStatus)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:outline-none"
          >
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            {expanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
            Subtasks
          </button>

          <button
            type="button"
            onClick={() => onEdit(task)}
            aria-label={`Edit ${task.title}`}
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          >
            <Edit2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onDeleteRequest(task)}
            aria-label={`Delete ${task.title}`}
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Expandable Subtasks Checklist */}
      {expanded && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <span>Checklist Items</span>
            <span className="tabular-nums">
              {task.subtaskStats.completed} of {task.subtaskStats.total} completed
            </span>
          </div>

          {task.subtasks.length > 0 ? (
            <ul className="mt-2.5 space-y-2">
              {task.subtasks.map((sub) => (
                <li
                  key={sub.id}
                  className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm"
                >
                  <label className="flex flex-1 cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={sub.completed}
                      disabled={busy}
                      onChange={() => void handleToggleSubtask(sub.id, sub.completed)}
                      className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                    />
                    <span
                      className={
                        sub.completed ? 'text-slate-400 line-through' : 'text-slate-800'
                      }
                    >
                      {sub.title}
                    </span>
                  </label>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleDeleteSubtask(sub.id)}
                    aria-label={`Delete subtask ${sub.title}`}
                    className="rounded p-1 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-slate-500">
              No subtasks yet. Add one below.
            </p>
          )}

          <form onSubmit={handleAddSubtask} className="mt-3 flex gap-2">
            <input
              type="text"
              value={newSubtask}
              onChange={(e) => setNewSubtask(e.target.value)}
              placeholder="Add subtask..."
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !newSubtask.trim()}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Item
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
