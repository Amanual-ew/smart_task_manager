'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { TaskFormModal } from '@/components/tasks/TaskFormModal';
import { TaskRowCard } from '@/components/tasks/TaskRowCard';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { TaskRowSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/ToastContext';
import { ApiClientError, apiFetch } from '@/lib/api';
import {
  addDaysToDateKey,
  formatReadableDay,
  getLocalDateKey,
} from '@/lib/date';
import { Category, Task, WeeklyTasksResponse } from '@/types';

export default function WeeklyViewPage() {
  const { showToast } = useToast();

  const [referenceDate, setReferenceDate] = useState<string>(() => getLocalDateKey());
  const [weeklyData, setWeeklyData] = useState<WeeklyTasksResponse | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadWeekly = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [weekRes, catsRes] = await Promise.all([
        apiFetch<WeeklyTasksResponse>(
          `/dashboard/weekly?date=${encodeURIComponent(referenceDate)}`
        ),
        apiFetch<{ categories: Category[] }>('/categories'),
      ]);
      setWeeklyData(weekRes.data);
      setCategories(catsRes.data.categories);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load weekly schedule.'
      );
    } finally {
      setLoading(false);
    }
  }, [referenceDate]);

  useEffect(() => {
    void loadWeekly();
  }, [loadWeekly]);

  const handleConfirmDelete = async () => {
    if (!taskToDelete) return;
    setDeleting(true);
    try {
      await apiFetch(`/tasks/${taskToDelete.id}`, { method: 'DELETE' });
      showToast('Task deleted.');
      setTaskToDelete(null);
      await loadWeekly();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Failed to delete task.',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  const daysOfWeek = weeklyData
    ? Array.from({ length: 7 }, (_, idx) =>
        addDaysToDateKey(weeklyData.weekStartDate, idx)
      )
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Weekly Task Schedule</h2>
          <p className="mt-1 text-sm text-slate-600">
            Monday through Sunday deadlines ({weeklyData?.timezone || 'Africa/Addis_Ababa'}).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setReferenceDate((d) => addDaysToDateKey(d, -7))}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <ChevronLeft className="h-4 w-4" />
            Prev Week
          </button>
          <button
            type="button"
            onClick={() => setReferenceDate(getLocalDateKey())}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Current Week
          </button>
          <button
            type="button"
            onClick={() => setReferenceDate((d) => addDaysToDateKey(d, 7))}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Next Week
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {weeklyData && (
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-medium text-slate-800">
          Week Window:{' '}
          <span className="font-mono tabular-nums text-emerald-800">
            {weeklyData.weekStartDate} to {weeklyData.weekEndDate}
          </span>{' '}
          · <span className="tabular-nums">{weeklyData.tasks.length}</span> task(s) due
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          <TaskRowSkeleton />
          <TaskRowSkeleton />
        </div>
      ) : (
        <div className="space-y-6">
          {daysOfWeek.map((dayKey) => {
            const dayTasks = (weeklyData?.tasks ?? []).filter(
              (task) => getLocalDateKey(task.deadline) === dayKey
            );
            return (
              <section key={dayKey} className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {formatReadableDay(dayKey)}{' '}
                    <span className="ml-2 font-mono text-xs font-normal text-slate-500 tabular-nums">
                      {dayKey}
                    </span>
                  </h3>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {dayTasks.length} {dayTasks.length === 1 ? 'task' : 'tasks'}
                  </span>
                </div>

                {dayTasks.length === 0 ? (
                  <p className="text-xs text-slate-400">No tasks due on this day.</p>
                ) : (
                  <div className="space-y-3">
                    {dayTasks.map((task) => (
                      <TaskRowCard
                        key={task.id}
                        task={task}
                        onEdit={(t) => {
                          setEditingTask(t);
                          setFormOpen(true);
                        }}
                        onDeleteRequest={(t) => setTaskToDelete(t)}
                        onUpdated={() => void loadWeekly()}
                      />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <TaskFormModal
        open={formOpen}
        task={editingTask}
        categories={categories}
        onClose={() => setFormOpen(false)}
        onSaved={() => void loadWeekly()}
      />

      <ConfirmDialog
        open={Boolean(taskToDelete)}
        title="Delete Task"
        description={`Are you sure you want to delete "${taskToDelete?.title ?? ''}"?`}
        confirmLabel="Delete Task"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setTaskToDelete(null)}
      />
    </div>
  );
}
