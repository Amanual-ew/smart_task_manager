'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { TaskFormModal } from '@/components/tasks/TaskFormModal';
import { TaskRowCard } from '@/components/tasks/TaskRowCard';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { TaskRowSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/ToastContext';
import { ApiClientError, apiFetch } from '@/lib/api';
import { getLocalDateKey } from '@/lib/date';
import { Category, Task, YearlyTasksResponse } from '@/types';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export default function YearlyViewPage() {
  const { showToast } = useToast();

  const [year, setYear] = useState<number>(() => Number(getLocalDateKey().slice(0, 4)));
  const [yearlyData, setYearlyData] = useState<YearlyTasksResponse | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadYearly = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [yearRes, catsRes] = await Promise.all([
        apiFetch<YearlyTasksResponse>(`/dashboard/yearly?year=${year}`),
        apiFetch<{ categories: Category[] }>('/categories'),
      ]);
      setYearlyData(yearRes.data);
      setCategories(catsRes.data.categories);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load yearly tasks.'
      );
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => {
    void loadYearly();
  }, [loadYearly]);

  const handleConfirmDelete = async () => {
    if (!taskToDelete) return;
    setDeleting(true);
    try {
      await apiFetch(`/tasks/${taskToDelete.id}`, { method: 'DELETE' });
      showToast('Task deleted.');
      setTaskToDelete(null);
      await loadYearly();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Failed to delete task.',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Yearly Task Overview</h2>
          <p className="mt-1 text-sm text-slate-600">
            All tasks due within calendar year {year} ({yearlyData?.timezone || 'Africa/Addis_Ababa'}).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setYear((y) => y - 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <ChevronLeft className="h-4 w-4" />
            {year - 1}
          </button>
          <span className="rounded-lg border border-slate-200 bg-white px-4 py-2 font-mono text-sm font-semibold tabular-nums text-slate-900">
            {year}
          </span>
          <button
            type="button"
            onClick={() => setYear((y) => y + 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {year + 1}
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {yearlyData && (
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {yearlyData.monthlySummary.map((item) => (
            <div
              key={item.month}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3"
            >
              <p className="text-xs font-medium text-slate-500">
                {MONTH_NAMES[item.month - 1]}
              </p>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-lg font-bold tabular-nums text-slate-900">
                  {item.total}
                </span>
                <span className="text-xs tabular-nums text-emerald-700">
                  {item.completed} completed
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          <TaskRowSkeleton />
          <TaskRowSkeleton />
        </div>
      ) : (yearlyData?.tasks ?? []).length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-900">No tasks due in {year}</p>
          <p className="mt-1 text-sm text-slate-500">
            Select another year or create a task with a deadline in {year}.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {yearlyData?.tasks.map((task) => (
            <TaskRowCard
              key={task.id}
              task={task}
              onEdit={(t) => {
                setEditingTask(t);
                setFormOpen(true);
              }}
              onDeleteRequest={(t) => setTaskToDelete(t)}
              onUpdated={() => void loadYearly()}
            />
          ))}
        </div>
      )}

      <TaskFormModal
        open={formOpen}
        task={editingTask}
        categories={categories}
        onClose={() => setFormOpen(false)}
        onSaved={() => void loadYearly()}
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
