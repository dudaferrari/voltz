import { useState } from 'react';
import { CalendarClock, Check, ChevronDown, Flag, ListChecks, Pencil, Repeat, Trash2 } from 'lucide-react';
import { Dropdown } from '../../components/ui';
import { formatDueDate, formatTime, isOverdue } from '../../lib/date';
import type { TaskWithSubtasks } from '../../types';
import { dailyReturnTime } from './daily';
import { useUpdateTask } from './hooks';
import { SubtaskList } from './SubtaskList';
import { PRIORITY_LABEL } from './taskUtils';

interface TaskItemProps {
  task: TaskWithSubtasks;
  index: number;
  onEdit: () => void;
  onDelete: () => void;
}

export function TaskItem({ task, index, onEdit, onDelete }: TaskItemProps) {
  const [expanded, setExpanded] = useState(false);
  const update = useUpdateTask(task.folder_id);
  const overdue = !task.completed && isOverdue(task.due_date, task.due_time);
  const subDone = task.subtasks.filter((s) => s.completed).length;
  const detailsId = `task-details-${task.id}`;

  return (
    <article
      className={`task-card prio-${task.priority} ${task.completed ? 'is-done' : ''} animate-in`}
      style={{ ['--i' as string]: Math.min(index, 10) }}
    >
      <div className="task-main">
        <button
          type="button"
          className="check"
          aria-pressed={task.completed}
          aria-label={task.completed ? `Marcar "${task.title}" como pendente` : `Concluir "${task.title}"`}
          onClick={() => update.mutate({ id: task.id, patch: { completed: !task.completed } })}
        >
          {task.completed && <Check size={15} strokeWidth={3.5} />}
        </button>

        <button
          type="button"
          className="task-body"
          aria-expanded={expanded}
          aria-controls={detailsId}
          onClick={() => setExpanded((e) => !e)}
        >
          <span className="task-title">{task.title}</span>
          <span className="task-meta">
            <span className={`chip chip-prio-${task.priority}`}>
              <Flag size={12} /> {PRIORITY_LABEL[task.priority]}
            </span>
            {task.daily && (
              <span className="chip chip-daily">
                <Repeat size={12} /> Todo dia
                {task.completed && task.completed_at && ` · volta às ${dailyReturnTime(task.completed_at)}`}
              </span>
            )}
            {task.due_date && (
              <span className={`chip ${overdue ? 'chip-overdue' : ''}`}>
                <CalendarClock size={12} />
                {formatDueDate(task.due_date)}
                {task.due_time && ` · ${formatTime(task.due_time)}`}
                {overdue && ' · atrasada'}
              </span>
            )}
            {task.subtasks.length > 0 && (
              <span className="chip">
                <ListChecks size={12} /> {subDone}/{task.subtasks.length}
              </span>
            )}
          </span>
        </button>

        <ChevronDown size={18} className={`task-chevron ${expanded ? 'is-open' : ''}`} aria-hidden="true" />
        <Dropdown
          label={`Opções da tarefa ${task.title}`}
          items={[
            { label: 'Editar', icon: <Pencil size={16} />, onSelect: onEdit },
            { label: 'Excluir', icon: <Trash2 size={16} />, danger: true, onSelect: onDelete },
          ]}
        />
      </div>

      {expanded && (
        <div className="task-details" id={detailsId}>
          {task.description && <p className="task-description">{task.description}</p>}
          <SubtaskList task={task} />
        </div>
      )}
    </article>
  );
}
