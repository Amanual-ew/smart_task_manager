export type TaskPriority = 'Low' | 'Medium' | 'High';
export type TaskStatus = 'Pending' | 'In Progress' | 'Completed';

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  taskCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  deadline: string;
  isOverdue: boolean;
  categoryId: string | null;
  category: { id: string; name: string } | null;
  subtasks: Subtask[];
  subtaskStats: {
    completed: number;
    total: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface DashboardStats {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  overdue: number;
  dueNext24Hours: number;
  completionPercentage: number;
  timezone: string;
}

export interface WeeklyTasksResponse {
  weekStartDate: string;
  weekEndDate: string;
  timezone: string;
  tasks: Task[];
}

export interface YearlyTasksResponse {
  year: number;
  timezone: string;
  tasks: Task[];
  monthlySummary: Array<{
    month: number;
    total: number;
    completed: number;
  }>;
}

export interface ByDateTasksResponse {
  date: string;
  timezone: string;
  tasks: Task[];
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
  errors?: Array<{ field: string; message: string }>;
}
