import { useState, type FormEvent } from 'react';
import { Button, Field, Modal, TextArea, TextInput } from '../../components/ui';
import { toast } from '../../lib/toast';
import type { Priority, TaskInput, TaskWithSubtasks } from '../../types';
import { DAILY_HOURS } from './daily';
import { useCreateTask, useUpdateSubtask, useUpdateTask } from './hooks';
import { PRIORITIES } from './taskUtils';

interface TaskFormModalProps {
  folderId: string;
  task?: TaskWithSubtasks;
  onClose: () => void;
}

const MAX_TITLE = 200;
const MAX_DESC = 2000;

interface FormValues {
  title: string;
  description: string;
  priority: Priority;
  dueDate: string;
  dueTime: string;
  daily: boolean;
}

type Errors = Partial<Record<keyof FormValues, string>>;

function validate(v: FormValues): Errors {
  const errors: Errors = {};
  if (!v.title.trim()) errors.title = 'Dê um título para a tarefa.';
  else if (v.title.trim().length > MAX_TITLE) errors.title = `Use no máximo ${MAX_TITLE} caracteres.`;
  if (v.description.length > MAX_DESC) errors.description = `Use no máximo ${MAX_DESC} caracteres.`;
  if (v.dueTime && !v.dueDate) errors.dueTime = 'Escolha uma data para definir o horário.';
  return errors;
}

export function TaskFormModal({ folderId, task, onClose }: TaskFormModalProps) {
  const isEdit = Boolean(task);
  const [values, setValues] = useState<FormValues>({
    title: task?.title ?? '',
    description: task?.description ?? '',
    priority: task?.priority ?? 'medium',
    dueDate: task?.due_date ?? '',
    dueTime: task?.due_time?.slice(0, 5) ?? '',
    daily: task?.daily ?? false,
  });
  const [errors, setErrors] = useState<Errors>({});
  const create = useCreateTask(folderId);
  const update = useUpdateTask(folderId);
  const updateSubtask = useUpdateSubtask(folderId);
  const saving = create.isPending || update.isPending;

  function set<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const found = validate(values);
    if (Object.keys(found).length) return setErrors(found);

    const input: TaskInput = {
      title: values.title.trim(),
      description: values.description.trim() || null,
      priority: values.priority,
      // Tarefa de todo dia não tem prazo
      due_date: (!values.daily && values.dueDate) || null,
      due_time: !values.daily && values.dueDate && values.dueTime ? values.dueTime : null,
      daily: values.daily,
    };
    const options = {
      onSuccess: () => {
        toast(isEdit ? 'Tarefa atualizada' : 'Tarefa criada', 'success');
        onClose();
      },
    };
    if (!task) return create.mutate(input, options);

    // Ao deixar de ser diária, marcações que já expiraram não podem reaparecer
    const stopsDaily = task.daily && !input.daily;
    if (stopsDaily) {
      task.subtasks
        .filter((s) => !s.completed && s.completed_at)
        .forEach((s) => updateSubtask.mutate({ id: s.id, taskId: task.id, patch: { completed: false } }));
    }
    const patch = stopsDaily && !task.completed ? { ...input, completed: false } : input;
    update.mutate({ id: task.id, patch }, options);
  }

  return (
    <Modal
      open
      title={isEdit ? 'Editar tarefa' : 'Nova tarefa'}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form="task-form" loading={saving}>
            {isEdit ? 'Salvar' : 'Criar tarefa'}
          </Button>
        </>
      }
    >
      <form id="task-form" className="task-form" onSubmit={onSubmit} noValidate>
        <Field label="Título" error={errors.title}>
          {(id, describedBy) => (
            <TextInput
              id={id}
              value={values.title}
              maxLength={MAX_TITLE}
              placeholder="O que precisa ser feito?"
              aria-describedby={describedBy}
              aria-invalid={Boolean(errors.title)}
              onChange={(e) => set('title', e.target.value)}
            />
          )}
        </Field>

        <Field
          label="Descrição (opcional)"
          error={errors.description}
          hint={values.description.length > MAX_DESC * 0.8 ? `${values.description.length}/${MAX_DESC}` : undefined}
        >
          {(id, describedBy) => (
            <TextArea
              id={id}
              value={values.description}
              maxLength={MAX_DESC}
              rows={3}
              placeholder="Detalhes, links, observações…"
              aria-describedby={describedBy}
              onChange={(e) => set('description', e.target.value)}
            />
          )}
        </Field>

        <fieldset className="picker">
          <legend className="field-label">Prioridade</legend>
          <div className="segmented segmented-prio">
            {PRIORITIES.map((p) => (
              <label key={p.value} className={`segment prio-option-${p.value}`}>
                <input
                  type="radio"
                  name="priority"
                  className="sr-only"
                  value={p.value}
                  checked={values.priority === p.value}
                  onChange={() => set('priority', p.value)}
                />
                <span>{p.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="switch-row">
          <input type="checkbox" role="switch" className="sr-only" checked={values.daily} onChange={(e) => set('daily', e.target.checked)} />
          <span className="switch" aria-hidden="true" />
          <span>
            <strong>Repetir todo dia</strong>
            <span className="field-hint">
              Continua em Pendentes: ao concluir, fica marcada por {DAILY_HOURS} horas e depois desmarca sozinha.
            </span>
          </span>
        </label>

        {!values.daily && (
          <div className="form-row">
            <Field label="Prazo (opcional)">
              {(id) => (
                <TextInput
                  id={id}
                  type="date"
                  value={values.dueDate}
                  onChange={(e) => {
                    set('dueDate', e.target.value);
                    if (!e.target.value) set('dueTime', '');
                  }}
                />
              )}
            </Field>
            <Field label="Horário (opcional)" error={errors.dueTime}>
              {(id, describedBy) => (
                <TextInput
                  id={id}
                  type="time"
                  value={values.dueTime}
                  disabled={!values.dueDate}
                  aria-describedby={describedBy}
                  onChange={(e) => set('dueTime', e.target.value)}
                />
              )}
            </Field>
          </div>
        )}
        {!isEdit && <p className="field-hint">Depois de criar, abra a tarefa para adicionar itens de checklist.</p>}
      </form>
    </Modal>
  );
}
