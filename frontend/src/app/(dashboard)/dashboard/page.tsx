'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, BellRing, Plus } from 'lucide-react';
import { TaskFormModal } from '@/components/tasks/TaskFormModal';
import { TaskRowCard } from '@/components/tasks/TaskRowCard';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { StatCardSkeleton, TaskRowSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/ToastContext';
import { ApiClientError, apiFetch } from '@/lib/api';
import { Category, DashboardStats, Task } from '@/types';

export default function DashboardPage() {
  const { showToast } = useToast();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [upcomingTasks, setUpcomingTasks] = useState<Task[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, tasksRes, catsRes] = await Promise.all([
        apiFetch<{ stats: DashboardStats }>('/dashboard/stats'),
        apiFetch<{ tasks: Task[] }>('/tasks?sortBy=deadline&sortOrder=asc&limit=5&page=1'),
        apiFetch<{ categories: Category[] }>('/categories'),
      ]);
      setStats(statsRes.data.stats);
      setUpcomingTasks(tasksRes.data.tasks);
      setCategories(catsRes.data.categories);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load dashboard data.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleConfirmDelete = async () => {
    if (!taskToDelete) {
      return;
    }
    setDeleting(true);
    try {
      await apiFetch(`/tasks/${taskToDelete.id}`, { method: 'DELETE' });
      showToast('Task deleted.');
      setTaskToDelete(null);
      await loadDashboard();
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
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Productivity Overview</h2>
          <p className="mt-1 text-sm text-slate-600">
            Real-time task progress calculated in Africa/Addis_Ababa time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingTask(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add Task
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* KPI Grid */}
      {loading || !stats ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <StatCardSkeleton key={idx} />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Total Tasks</p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                {stats.total}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Pending</p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                {stats.pending}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-amber-700">In Progress</p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-amber-700">
                {stats.inProgress}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-emerald-700">Completed</p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-emerald-700">
                {stats.completed}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-red-700">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Overdue Tasks</span>
              </div>
              <p className="mt-2 text-3xl font-bold tabular-nums text-red-600">
                {stats.overdue}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Completion Rate</p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                {stats.completionPercentage}%
              </p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full bg-emerald-700 transition-all duration-300"
                  style={{ width: `${stats.completionPercentage}%` }}
                />
              </div>
            </div>
          </div>

          {stats.dueNext24Hours > 0 && (
            <div className="flex items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4">
              <div className="flex items-center gap-3 text-sm text-amber-900">
                <BellRing className="h-5 w-5 shrink-0 text-amber-700" />
                <span>
                  <strong className="tabular-nums">{stats.dueNext24Hours}</strong> incomplete{' '}
                  {stats.dueNext24Hours === 1 ? 'task is' : 'tasks are'} due within the next
                  24 hours (automated email reminder eligible).
                </span>
              </div>
              <Link
                href="/tasks"
                className="text-xs font-semibold text-amber-900 hover:underline whitespace-nowrap shrink-0"
              >
                Review tasks
              </Link>
            </div>
          )}
        </>
      )}

      {/* Upcoming Deadlines List */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            Upcoming & Earliest Deadlines
          </h3>
          <Link
            href="/tasks"
            className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:underline"
          >
            View all tasks
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3">
            <TaskRowSkeleton />
            <TaskRowSkeleton />
            <TaskRowSkeleton />
          </div>
        ) : upcomingTasks.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-sm font-medium text-slate-900">No tasks created yet</p>
            <p className="mt-1 text-sm text-slate-500">
              Create your first task to start tracking deadlines and progress.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditingTask(null);
                setFormOpen(true);
              }}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
            >
              <Plus className="h-4 w-4" />
              Create First Task
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {upcomingTasks.map((task) => (
              <TaskRowCard
                key={task.id}
                task={task}
                onEdit={(t) => {
                  setEditingTask(t);
                  setFormOpen(true);
                }}
                onDeleteRequest={(t) => setTaskToDelete(t)}
                onUpdated={() => void loadDashboard()}
              />
            ))}
          </div>
        )}
      </section>

      <TaskFormModal
        open={formOpen}
        task={editingTask}
        categories={categories}
        onClose={() => setFormOpen(false)}
        onSaved={() => void loadDashboard()}
      />

      <ConfirmDialog
        open={Boolean(taskToDelete)}
        title="Delete Task"
        description={`Are you sure you want to delete "${taskToDelete?.title ?? ''}"? This action cannot be undone.`}
        confirmLabel="Delete Task"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setTaskToDelete(null)}
      />
    </div>
  );
}
