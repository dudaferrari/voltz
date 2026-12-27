import { useEffect, useState } from 'react';
import type { TaskWithSubtasks } from '../../types';

/** Por quanto tempo uma tarefa "todo dia" continua marcada depois de concluída */
export const DAILY_HOURS = 12;
const DAILY_MS = DAILY_HOURS * 3_600_000;

interface Markable {
  completed: boolean;
  completed_at: string | null;
}

/** Tarefas comuns ficam marcadas para sempre; as de todo dia, só por DAILY_HOURS */
export function isMarked(item: Markable, daily: boolean, now = Date.now()): boolean {
  if (!item.completed || !daily) return item.completed;
  return Boolean(item.completed_at) && now - Date.parse(item.completed_at!) < DAILY_MS;
}

/** Desmarca a tarefa diária (e os itens do checklist) cujo prazo de marcação já passou */
export function resolveDaily(task: TaskWithSubtasks, now: number): TaskWithSubtasks {
  if (!task.daily) return task;
  return {
    ...task,
    completed: isMarked(task, true, now),
    subtasks: task.subtasks.map((s) => ({ ...s, completed: isMarked(s, true, now) })),
  };
}

/** Horário em que a tarefa marcada volta a ficar pendente, ex.: "20:15" */
export function dailyReturnTime(completedAt: string): string {
  return new Date(Date.parse(completedAt) + DAILY_MS).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

/** Hora atual, atualizada a cada minuto, para desmarcar tarefas com a tela aberta */
export function useNow(intervalMs = 60_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(t);
  }, [intervalMs]);
  return now;
}
