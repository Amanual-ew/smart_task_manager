'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Check, Edit2, Plus, Trash2, X } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { TaskRowSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/ToastContext';
import { ApiClientError, apiFetch } from '@/lib/api';
import { Category } from '@/types';

export default function CategoriesPage() {
  const { showToast } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ categories: Category[] }>('/categories');
      setCategories(res.data.categories);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to load categories.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch('/categories', {
        method: 'POST',
        body: JSON.stringify({ name: trimmed }),
      });
      setNewName('');
      showToast('Category created.');
      await loadCategories();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Unable to create category.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRename = async (categoryId: string) => {
    const trimmed = editingName.trim();
    if (!trimmed) {
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch(`/categories/${categoryId}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: trimmed }),
      });
      setEditingId(null);
      setEditingName('');
      showToast('Category renamed.');
      await loadCategories();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Unable to rename category.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!categoryToDelete) {
      return;
    }
    setDeleting(true);
    try {
      const res = await apiFetch<{ unassignedTasksCount: number }>(
        `/categories/${categoryToDelete.id}`,
        { method: 'DELETE' }
      );
      showToast(
        `Category deleted. ${res.data.unassignedTasksCount} task(s) unassigned safely.`
      );
      setCategoryToDelete(null);
      await loadCategories();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Unable to delete category.',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Categories</h2>
        <p className="mt-1 text-sm text-slate-600">
          Organize tasks into personal categories. Deleting a category unassigns its tasks
          instead of deleting them.
        </p>
      </div>

      {/* Create Category Form */}
      <form
        onSubmit={handleCreate}
        className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row"
      >
        <input
          type="text"
          maxLength={50}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New category name (e.g., Work, Study, Personal)"
          aria-label="New category name"
          className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
        />
        <button
          type="submit"
          disabled={submitting || !newName.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add Category
        </button>
      </form>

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
      ) : categories.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-900">No categories yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Create categories like Work, Study, or Personal above.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="px-5 py-3">Category Name</th>
                <th className="px-5 py-3 text-right">Assigned Tasks</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categories.map((category) => (
                <tr key={category.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-medium text-slate-900">
                    {editingId === category.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={50}
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              void handleRename(category.id);
                            } else if (e.key === 'Escape') {
                              setEditingId(null);
                            }
                          }}
                          className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-emerald-600 focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void handleRename(category.id)}
                          aria-label="Save category name"
                          className="rounded-lg bg-emerald-700 p-1.5 text-white hover:bg-emerald-800"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Cancel rename"
                          className="rounded-lg border border-slate-300 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      category.name
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-slate-600">
                    {category.taskCount}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(category.id);
                          setEditingName(category.name);
                        }}
                        aria-label={`Rename ${category.name}`}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setCategoryToDelete(category)}
                        aria-label={`Delete ${category.name}`}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(categoryToDelete)}
        title="Delete Category"
        description={`Delete "${categoryToDelete?.name ?? ''}"? Any tasks currently assigned to this category (${categoryToDelete?.taskCount ?? 0}) will be unassigned and preserved.`}
        confirmLabel="Delete Category"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setCategoryToDelete(null)}
      />
    </div>
  );
}
