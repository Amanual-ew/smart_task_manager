'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/context/ToastContext';
import { ApiClientError, apiFetch } from '@/lib/api';
import { fromAddisAbabaDateTimeInput, toAddisAbabaDateTimeInput } from '@/lib/date';
import { Category, Task, TaskPriority, TaskStatus } from '@/types';

interface SubtaskDraft {
  title: string;
  completed: boolean;
}

interface TaskFormModalProps {
  open: boolean;
  task?: Task | null;
  categories: Category[];
  onClose: () => void;
  onSaved: (task: Task) => void;
}

function getDefaultDeadlineInput(): string {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return toAddisAbabaDateTimeInput(tomorrow.toISOString());
}

export function TaskFormModal({
  open,
  task,
  categories,
  onClose,
  onSaved,
}: TaskFormModalProps) {
  const { showToast } = useToast();
  const isEditing = Boolean(task);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [status, setStatus] = useState<TaskStatus>('Pending');
  const [deadlineInput, setDeadlineInput] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [subtasks, setSubtasks] = useState<SubtaskDraft[]>([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    setError(null);
    setNewSubtaskTitle('');
    if (task) {
      setTitle(task.title);
      setDescription(task.description ?? '');
      setPriority(task.priority);
      setStatus(task.status);
      setDeadlineInput(toAddisAbabaDateTimeInput(task.deadline));
      setCategoryId(task.categoryId ?? '');
      setSubtasks(
        task.subtasks.map((s) => ({ title: s.title, completed: s.completed }))
      );
    } else {
      setTitle('');
      setDescription('');
      setPriority('Medium');
      setStatus('Pending');
      setDeadlineInput(getDefaultDeadlineInput());
      setCategoryId('');
      setSubtasks([]);
    }
  }, [open, task]);

  const handleAddSubtaskDraft = () => {
    const trimmed = newSubtaskTitle.trim();
    if (!trimmed) {
      return;
    }
    setSubtasks((prev) => [...prev, { title: trimmed, completed: false }]);
    setNewSubtaskTitle('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Task title is required.');
      return;
    }
    if (!deadlineInput) {
      setError('Deadline date and time are required.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        priority,
        status,
        deadline: fromAddisAbabaDateTimeInput(deadlineInput),
        categoryId: categoryId || null,
        subtasks,
      };

      const res = isEditing && task
        ? await apiFetch<{ task: Task }>(`/tasks/${task.id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await apiFetch<{ task: Task }>('/tasks', {
            method: 'POST',
            body: JSON.stringify(payload),
          });

      showToast(isEditing ? 'Task updated successfully.' : 'Task created successfully.');
      onSaved(res.data.task);
      onClose();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.errors?.[0]?.message || err.message);
      } else {
        setError('Unable to save task.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      title={isEditing ? 'Edit Task' : 'Create New Task'}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="task-title" className="block text-sm font-medium text-slate-800">
            Title <span className="text-red-600">*</span>
          </label>
          <input
            id="task-title"
            type="text"
            required
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Finalize TradeEthiopia API documentation"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        <div>
          <label
            htmlFor="task-description"
            className="block text-sm font-medium text-slate-800"
          >
            Description
          </label>
          <textarea
            id="task-description"
            rows={3}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional details, acceptance criteria, or notes..."
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="task-priority"
              className="block text-sm font-medium text-slate-800"
            >
              Priority
            </label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="task-status"
              className="block text-sm font-medium text-slate-800"
            >
              Status
            </label>
            <select
              id="task-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            >
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="task-deadline"
              className="block text-sm font-medium text-slate-800"
            >
              Deadline (Africa/Addis_Ababa) <span className="text-red-600">*</span>
            </label>
            <input
              id="task-deadline"
              type="datetime-local"
              required
              value={deadlineInput}
              onChange={(e) => setDeadlineInput(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="task-category"
              className="block text-sm font-medium text-slate-800"
            >
              Category
            </label>
            <select
              id="task-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            >
              <option value="">Uncategorized</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-4">
          <p className="text-sm font-medium text-slate-800">Subtasks Checklist</p>
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={newSubtaskTitle}
              onChange={(e) => setNewSubtaskTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSubtaskDraft();
                }
              }}
              placeholder="Add a checklist item..."
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddSubtaskDraft}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>

          {subtasks.length > 0 && (
            <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
              {subtasks.map((sub, idx) => (
                <li
                  key={`${idx}-${sub.title}`}
                  className="flex items-center justify-between gap-3 px-3.5 py-2 text-sm"
                >
                  <label className="flex flex-1 cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={sub.completed}
                      onChange={() =>
                        setSubtasks((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, completed: !item.completed } : item
                          )
                        )
                      }
                      className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                    />
                    <span className={sub.completed ? 'text-slate-400 line-through' : 'text-slate-800'}>
                      {sub.title}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setSubtasks((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label={`Remove subtask ${sub.title}`}
                    className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Task'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
