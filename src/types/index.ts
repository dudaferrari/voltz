export type Priority = 'low' | 'medium' | 'high';

export interface Profile {
  id: string;
  display_name: string;
  created_at: string;
  updated_at: string;
}

export interface Folder {
  id: string;
  user_id: string;
  name: string;
  color: string;
  icon: string;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface FolderSummary extends Folder {
  total_tasks: number;
  pending_tasks: number;
}

export interface Subtask {
  id: string;
  user_id: string;
  task_id: string;
  title: string;
  completed: boolean;
  completed_at: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  folder_id: string;
  title: string;
  description: string | null;
  priority: Priority;
  due_date: string | null; // YYYY-MM-DD
  due_time: string | null; // HH:MM:SS
  daily: boolean; // repete todo dia: a marcação expira sozinha (ver features/tasks/daily.ts)
  completed: boolean;
  completed_at: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface TaskWithSubtasks extends Task {
  subtasks: Subtask[];
}

/** Campos editáveis de uma pasta */
export interface FolderInput {
  name: string;
  color: string;
  icon: string;
}

/** Campos editáveis de uma tarefa */
export interface TaskInput {
  title: string;
  description: string | null;
  priority: Priority;
  due_date: string | null;
  due_time: string | null;
  daily: boolean;
}
