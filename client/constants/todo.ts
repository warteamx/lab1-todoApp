import type { Todo } from '@/api/todo.api';

export const CONTENT_MAX_WIDTH = 720;

export const STATUS_LABELS: Record<Todo['status'], string> = {
  pending: 'Pending',
  in_progress: 'In progress',
  completed: 'Completed',
};

export const IMPORTANCE_LABELS: Record<Todo['importance'], string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};
