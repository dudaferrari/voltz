import type { Priority, TaskWithSubtasks } from '../../types';

export const PRIORITIES: { value: Priority; label: string }[] = [
  { value: 'low', label: 'Baixa' },
  { value: 'medium', label: 'Média' },
  { value: 'high', label: 'Alta' },
];

export const PRIORITY_LABEL: Record<Priority, string> = { low: 'Baixa', medium: 'Média', high: 'Alta' };
const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export type StatusFilter = 'pending' | 'done' | 'all';
export type SortKey = 'due' | 'priority' | 'recent';

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'due', label: 'Prazo' },
  { value: 'priority', label: 'Prioridade' },
  { value: 'recent', label: 'Mais recentes' },
];

/** Chave comparável do prazo; tarefas sem prazo vão para o fim */
function dueKey(t: TaskWithSubtasks): string {
  return t.due_date ? `${t.due_date} ${t.due_time ?? '23:59:59'}` : '9999';
}

const compare: Record<SortKey, (a: TaskWithSubtasks, b: TaskWithSubtasks) => number> = {
  due: (a, b) => dueKey(a).localeCompare(dueKey(b)) || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority],
  priority: (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || dueKey(a).localeCompare(dueKey(b)),
  recent: (a, b) => b.created_at.localeCompare(a.created_at),
};

export function filterAndSortTasks(tasks: TaskWithSubtasks[], filter: StatusFilter, sort: SortKey) {
  // As de todo dia continuam em "Pendentes" mesmo marcadas
  const filtered = tasks.filter((t) =>
    filter === 'all' ? true : filter === 'done' ? t.completed : !t.completed || t.daily,
  );
  // Concluídas depois das pendentes; as de todo dia não mudam de lugar ao marcar
  const rank = (t: TaskWithSubtasks) => Number(t.completed && !t.daily);
  return filtered.sort((a, b) => rank(a) - rank(b) || compare[sort](a, b));
}
