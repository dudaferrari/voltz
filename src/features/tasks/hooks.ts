import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { TaskInput, TaskWithSubtasks } from '../../types';
import { folderKeys } from '../folders/hooks';
import {
  createSubtask, createTask, deleteCompletedTasks, deleteSubtask, deleteTask, fetchTasks, updateSubtask, updateTask,
  type SubtaskPatch, type TaskPatch,
} from './api';

export const taskKeys = {
  list: (folderId: string) => ['tasks', folderId] as const,
};

export function useTasks(folderId: string, enabled = true) {
  return useQuery({ queryKey: taskKeys.list(folderId), queryFn: () => fetchTasks(folderId), enabled });
}

type Optimistic<V> = (tasks: TaskWithSubtasks[], vars: V) => TaskWithSubtasks[];

/**
 * Mutação sobre a lista de tarefas de uma pasta.
 * Se `optimistic` for informado, a tela é atualizada na hora e revertida em caso de erro.
 * Ao final, recarrega a lista e os contadores das pastas.
 */
function useTaskListMutation<V, R>(folderId: string, mutationFn: (vars: V) => Promise<R>, optimistic?: Optimistic<V>) {
  const qc = useQueryClient();
  const key = taskKeys.list(folderId);
  return useMutation({
    mutationFn,
    onMutate: async (vars: V) => {
      if (!optimistic) return { previous: undefined };
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<TaskWithSubtasks[]>(key);
      if (previous) qc.setQueryData(key, optimistic(previous, vars));
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(key, ctx.previous);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: key });
      void qc.invalidateQueries({ queryKey: folderKeys.all });
    },
  });
}

/** Na tela, o horário da marcação muda junto com ela (no banco, quem grava é o servidor) */
const withMarkTime = <P extends { completed?: boolean }>(patch: P) =>
  patch.completed === undefined ? patch : { ...patch, completed_at: patch.completed ? new Date().toISOString() : null };

const mapTask = (tasks: TaskWithSubtasks[], id: string, fn: (t: TaskWithSubtasks) => TaskWithSubtasks) =>
  tasks.map((t) => (t.id === id ? fn(t) : t));

export function useCreateTask(folderId: string) {
  return useTaskListMutation(folderId, (input: TaskInput) => createTask(folderId, input));
}

export function useUpdateTask(folderId: string) {
  return useTaskListMutation(
    folderId,
    ({ id, patch }: { id: string; patch: TaskPatch }) => updateTask(id, patch),
    (tasks, { id, patch }) => mapTask(tasks, id, (t) => ({ ...t, ...withMarkTime(patch) })),
  );
}

export function useDeleteTask(folderId: string) {
  return useTaskListMutation(folderId, deleteTask, (tasks, id) => tasks.filter((t) => t.id !== id));
}

export function useClearCompleted(folderId: string) {
  return useTaskListMutation(folderId, (_: void) => deleteCompletedTasks(folderId));
}

export function useCreateSubtask(folderId: string) {
  return useTaskListMutation(folderId, ({ taskId, title, position }: { taskId: string; title: string; position: number }) =>
    createSubtask(taskId, title, position),
  );
}

export function useUpdateSubtask(folderId: string) {
  return useTaskListMutation(
    folderId,
    ({ id, patch }: { id: string; taskId: string; patch: SubtaskPatch }) => updateSubtask(id, patch),
    (tasks, { id, taskId, patch }) =>
      mapTask(tasks, taskId, (t) => ({ ...t, subtasks: t.subtasks.map((s) => (s.id === id ? { ...s, ...withMarkTime(patch) } : s)) })),
  );
}

export function useDeleteSubtask(folderId: string) {
  return useTaskListMutation(
    folderId,
    ({ id }: { id: string; taskId: string }) => deleteSubtask(id),
    (tasks, { id, taskId }) => mapTask(tasks, taskId, (t) => ({ ...t, subtasks: t.subtasks.filter((s) => s.id !== id) })),
  );
}
