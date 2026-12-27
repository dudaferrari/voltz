import { supabase } from '../../lib/supabase';
import { unwrap } from '../../lib/errors';
import type { Subtask, Task, TaskInput, TaskWithSubtasks } from '../../types';

const TASK_SELECT = '*, subtasks(*)';

function sortSubtasks(task: TaskWithSubtasks): TaskWithSubtasks {
  const subtasks = [...(task.subtasks ?? [])].sort(
    (a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at),
  );
  return { ...task, subtasks };
}

export async function fetchTasks(folderId: string): Promise<TaskWithSubtasks[]> {
  const data = unwrap(
    await supabase.from('tasks').select(TASK_SELECT).eq('folder_id', folderId).order('created_at'),
  ) as TaskWithSubtasks[];
  return data.map(sortSubtasks);
}

export async function createTask(folderId: string, input: TaskInput): Promise<TaskWithSubtasks> {
  const data = unwrap(
    await supabase.from('tasks').insert({ ...input, folder_id: folderId }).select(TASK_SELECT).single(),
  ) as TaskWithSubtasks;
  return sortSubtasks(data);
}

export type TaskPatch = Partial<TaskInput> & { completed?: boolean };

export async function updateTask(id: string, patch: TaskPatch): Promise<Task> {
  return unwrap(await supabase.from('tasks').update(patch).eq('id', id).select().single()) as Task;
}

export async function deleteTask(id: string): Promise<void> {
  unwrap(await supabase.from('tasks').delete().eq('id', id));
}

/** Apaga as concluídas de uma pasta; as de todo dia nunca entram, mesmo marcadas */
export async function deleteCompletedTasks(folderId: string): Promise<void> {
  unwrap(await supabase.from('tasks').delete().eq('folder_id', folderId).eq('completed', true).eq('daily', false));
}

export async function createSubtask(taskId: string, title: string, position: number): Promise<Subtask> {
  return unwrap(
    await supabase.from('subtasks').insert({ task_id: taskId, title, position }).select().single(),
  ) as Subtask;
}

export type SubtaskPatch = Partial<Pick<Subtask, 'title' | 'completed'>>;

export async function updateSubtask(id: string, patch: SubtaskPatch): Promise<Subtask> {
  return unwrap(await supabase.from('subtasks').update(patch).eq('id', id).select().single()) as Subtask;
}

export async function deleteSubtask(id: string): Promise<void> {
  unwrap(await supabase.from('subtasks').delete().eq('id', id));
}
