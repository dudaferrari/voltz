import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { IconButton } from '../../components/ui';
import { toast } from '../../lib/toast';
import type { Subtask, TaskWithSubtasks } from '../../types';
import { useCreateSubtask, useDeleteSubtask, useUpdateSubtask } from './hooks';

const MAX = 200;

function SubtaskRow({ subtask, folderId }: { subtask: Subtask; folderId: string }) {
  const update = useUpdateSubtask(folderId);
  const remove = useDeleteSubtask(folderId);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(subtask.title);

  function save() {
    const title = draft.trim();
    setEditing(false);
    if (!title) {
      setDraft(subtask.title);
      toast('O item não pode ficar vazio.', 'error');
      return;
    }
    if (title !== subtask.title) update.mutate({ id: subtask.id, taskId: subtask.task_id, patch: { title } });
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') save();
    if (e.key === 'Escape') {
      setDraft(subtask.title);
      setEditing(false);
    }
  }

  return (
    <li className={`subtask ${subtask.completed ? 'is-done' : ''}`}>
      <button
        type="button"
        className="check check-sm"
        aria-pressed={subtask.completed}
        aria-label={subtask.completed ? `Desmarcar "${subtask.title}"` : `Concluir "${subtask.title}"`}
        onClick={() =>
          update.mutate({ id: subtask.id, taskId: subtask.task_id, patch: { completed: !subtask.completed } })
        }
      >
        {subtask.completed && <Check size={12} strokeWidth={3.5} />}
      </button>
      {editing ? (
        <input
          className="subtask-edit"
          value={draft}
          maxLength={MAX}
          autoFocus
          aria-label="Editar item"
          onChange={(e) => setDraft(e.target.value)}
          onBlur={save}
          onKeyDown={onKeyDown}
        />
      ) : (
        <button type="button" className="subtask-title" title="Clique para editar" onClick={() => setEditing(true)}>
          {subtask.title}
        </button>
      )}
      <IconButton label={`Remover "${subtask.title}"`} className="subtask-remove" onClick={() => remove.mutate({ id: subtask.id, taskId: subtask.task_id })}>
        <X size={16} />
      </IconButton>
    </li>
  );
}

export function SubtaskList({ task }: { task: TaskWithSubtasks }) {
  const create = useCreateSubtask(task.folder_id);
  const [title, setTitle] = useState('');
  const done = task.subtasks.filter((s) => s.completed).length;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const value = title.trim();
    if (!value) return;
    const position = task.subtasks.reduce((max, s) => Math.max(max, s.position), -1) + 1;
    create.mutate({ taskId: task.id, title: value, position }, { onSuccess: () => setTitle('') });
  }

  return (
    <div className="subtasks">
      <div className="subtasks-head">
        <span>Checklist</span>
        {task.subtasks.length > 0 && (
          <span className="subtasks-count">
            {done}/{task.subtasks.length}
          </span>
        )}
      </div>
      {task.subtasks.length > 0 && (
        <ul className="subtask-list">
          {task.subtasks.map((s) => (
            <SubtaskRow key={s.id} subtask={s} folderId={task.folder_id} />
          ))}
        </ul>
      )}
      <form className="subtask-add" onSubmit={onSubmit}>
        <input
          className="input"
          placeholder="Adicionar item…"
          aria-label="Novo item do checklist"
          value={title}
          maxLength={MAX}
          onChange={(e) => setTitle(e.target.value)}
          disabled={create.isPending}
        />
        <IconButton type="submit" variant="soft" label="Adicionar item" disabled={!title.trim() || create.isPending}>
          <Plus size={18} />
        </IconButton>
      </form>
    </div>
  );
}
