'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { TaskFormModal } from '@/components/tasks/TaskFormModal';
import { TaskRowCard } from '@/components/tasks/TaskRowCard';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { TaskRowSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/ToastContext';
import { ApiClientError, apiFetch } from '@/lib/api';
import { getLocalDateKey } from '@/lib/date';
import { ByDateTasksResponse, Category, Task } from '@/types';

export default function ByDateViewPage() {
  const { showToast } = useToast();

  const [selectedDate, setSelectedDate] = useState<string>(() => getLocalDateKey());
  const [dateData, setDateData] = useState<ByDateTasksResponse | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadByDate = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dateRes, catsRes] = await Promise.all([
        apiFetch<ByDateTasksResponse>(
          `/dashboard/by-date?date=${encodeURIComponent(selectedDate)}`
        ),
        apiFetch<{ categories: Category[] }>('/categories'),
      ]);
      setDateData(dateRes.data);
      setCategories(catsRes.data.categories);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load tasks for date.'
      );
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    void loadByDate();
  }, [loadByDate]);

  const handleConfirmDelete = async () => {
    if (!taskToDelete) return;
    setDeleting(true);
    try {
      await apiFetch(`/tasks/${taskToDelete.id}`, { method: 'DELETE' });
      showToast('Task deleted.');
      setTaskToDelete(null);
      await loadByDate();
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
          <h2 className="text-xl font-bold text-slate-900">Tasks by Specific Date</h2>
          <p className="mt-1 text-sm text-slate-600">
            Pick a calendar date to inspect deadlines in Africa/Addis_Ababa time.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="date-picker" className="text-sm font-medium text-slate-700">
            Select Date:
          </label>
          <input
            id="date-picker"
            type="date"
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) {
                setSelectedDate(e.target.value);
              }
            }}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
          />
        </div>
      </div>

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
      ) : (dateData?.tasks ?? []).length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-900">
            No tasks due on {selectedDate}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Choose another date using the date picker above.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {dateData?.tasks.map((task) => (
            <TaskRowCard
              key={task.id}
              task={task}
              onEdit={(t) => {
                setEditingTask(t);
                setFormOpen(true);
              }}
              onDeleteRequest={(t) => setTaskToDelete(t)}
              onUpdated={() => void loadByDate()}
            />
          ))}
        </div>
      )}

      <TaskFormModal
        open={formOpen}
        task={editingTask}
        categories={categories}
        onClose={() => setFormOpen(false)}
        onSaved={() => void loadByDate()}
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
