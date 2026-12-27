import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ClipboardList, FolderX, PartyPopper, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button, ConfirmDialog, Dropdown, EmptyState, ErrorState, LoadingScreen, ProgressBar } from '../../components/ui';
import { toast } from '../../lib/toast';
import type { TaskWithSubtasks } from '../../types';
import { FolderFormModal } from '../folders/FolderFormModal';
import { FolderIcon, folderColorStyle } from '../folders/folderStyle';
import { useDeleteFolder, useFolder } from '../folders/hooks';
import { resolveDaily, useNow } from './daily';
import { useClearCompleted, useDeleteTask, useTasks } from './hooks';
import { TaskFormModal } from './TaskFormModal';
import { TaskItem } from './TaskItem';
import { SORT_OPTIONS, filterAndSortTasks, type SortKey, type StatusFilter } from './taskUtils';
import '../folders/folders.css';
import './tasks.css';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type TaskForm = { task?: TaskWithSubtasks } | null;

export function FolderPage() {
  const { folderId = '' } = useParams();
  const validId = UUID_RE.test(folderId);
  const navigate = useNavigate();

  const folder = useFolder(folderId, validId);
  const tasks = useTasks(folderId, validId);
  const deleteTask = useDeleteTask(folderId);
  const clearCompleted = useClearCompleted(folderId);
  const deleteFolder = useDeleteFolder();

  const [filter, setFilter] = useState<StatusFilter>('pending');
  const [sort, setSort] = useState<SortKey>('due');
  const [taskForm, setTaskForm] = useState<TaskForm>(null);
  const [taskToDelete, setTaskToDelete] = useState<TaskWithSubtasks | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [editingFolder, setEditingFolder] = useState(false);
  const [confirmFolderDelete, setConfirmFolderDelete] = useState(false);

  const now = useNow();
  const all = useMemo(() => (tasks.data ?? []).map((t) => resolveDaily(t, now)), [tasks.data, now]);
  const doneCount = all.filter((t) => t.completed).length;
  const clearableCount = all.filter((t) => t.completed && !t.daily).length;
  const pendingCount = all.length - doneCount;
  const pct = all.length ? (doneCount / all.length) * 100 : 0;
  const visible = useMemo(() => filterAndSortTasks(all, filter, sort), [all, filter, sort]);

  if (!validId || (folder.isSuccess && !folder.data)) {
    return (
      <main className="page">
        <EmptyState
          icon={<FolderX size={26} />}
          title="Pasta não encontrada"
          description="Ela pode ter sido excluída."
          action={
            <Button variant="secondary" onClick={() => navigate('/')}>
              Voltar para o início
            </Button>
          }
        />
      </main>
    );
  }
  if (folder.isPending) return <LoadingScreen />;
  if (folder.isError) {
    return (
      <main className="page">
        <ErrorState error={folder.error} onRetry={() => folder.refetch()} />
      </main>
    );
  }

  const f = folder.data!;

  return (
    <main className="page folder-page" style={folderColorStyle(f.color)}>
      <nav className="folder-nav">
        <Link to="/" className="back-link">
          <ChevronLeft size={20} /> Pastas
        </Link>
        <Dropdown
          label="Opções da pasta"
          items={[
            { label: 'Editar pasta', icon: <Pencil size={16} />, onSelect: () => setEditingFolder(true) },
            { label: 'Excluir pasta', icon: <Trash2 size={16} />, danger: true, onSelect: () => setConfirmFolderDelete(true) },
          ]}
        />
      </nav>

      <header className="folder-hero animate-in">
        <FolderIcon icon={f.icon} color={f.color} size="lg" />
        <div className="folder-hero-text">
          <h1>{f.name}</h1>
          <p>
            {all.length === 0
              ? 'Nenhuma tarefa ainda'
              : `${doneCount} de ${all.length} concluída${all.length > 1 ? 's' : ''}`}
          </p>
        </div>
        {all.length > 0 && <span className="folder-hero-pct">{Math.round(pct)}%</span>}
      </header>
      {all.length > 0 && (
        <div className="folder-progress animate-in">
          <ProgressBar value={pct} color={f.color} label={`Progresso de ${f.name}`} />
        </div>
      )}

      <div className="task-toolbar">
        <div className="segmented" role="tablist" aria-label="Filtrar tarefas">
          {(
            [
              ['pending', `Pendentes`, pendingCount],
              ['done', `Concluídas`, doneCount],
              ['all', 'Todas', all.length],
            ] as const
          ).map(([value, label, count]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={filter === value}
              className={`segment ${filter === value ? 'is-active' : ''}`}
              onClick={() => setFilter(value)}
            >
              {label}
              <span className="segment-count">{count}</span>
            </button>
          ))}
        </div>
        <div className="toolbar-right">
          <label className="sort-select">
            <span className="sr-only">Ordenar por</span>
            <select className="input" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <Button icon={<Plus size={18} />} onClick={() => setTaskForm({})}>
            Nova tarefa
          </Button>
        </div>
      </div>

      {filter === 'done' && clearableCount > 0 && (
        <div className="clear-done">
          <Button variant="ghost" size="sm" icon={<Trash2 size={16} />} onClick={() => setConfirmClear(true)}>
            Limpar concluídas
          </Button>
        </div>
      )}

      {tasks.isPending ? (
        <LoadingScreen label="Carregando tarefas…" />
      ) : tasks.isError ? (
        <ErrorState error={tasks.error} onRetry={() => tasks.refetch()} />
      ) : all.length === 0 ? (
        <EmptyState
          icon={<ClipboardList size={26} />}
          title="Nenhuma tarefa nesta pasta"
          description="Adicione a primeira tarefa e acompanhe seu progresso aqui."
          action={
            <Button icon={<Plus size={18} />} onClick={() => setTaskForm({})}>
              Nova tarefa
            </Button>
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={filter === 'pending' ? <PartyPopper size={26} /> : <ClipboardList size={26} />}
          title={filter === 'pending' ? 'Tudo em dia!' : 'Nada concluído ainda'}
          description={
            filter === 'pending'
              ? 'Você concluiu todas as tarefas desta pasta.'
              : 'Quando concluir tarefas, elas aparecem aqui.'
          }
        />
      ) : (
        <div className="task-list">
          {visible.map((task, i) => (
            <TaskItem
              key={task.id}
              task={task}
              index={i}
              onEdit={() => setTaskForm({ task })}
              onDelete={() => setTaskToDelete(task)}
            />
          ))}
        </div>
      )}

      {taskForm && <TaskFormModal folderId={f.id} task={taskForm.task} onClose={() => setTaskForm(null)} />}
      {editingFolder && <FolderFormModal folder={f} onClose={() => setEditingFolder(false)} />}

      <ConfirmDialog
        open={Boolean(taskToDelete)}
        title="Excluir tarefa?"
        loading={deleteTask.isPending}
        onCancel={() => setTaskToDelete(null)}
        onConfirm={() =>
          taskToDelete &&
          deleteTask.mutate(taskToDelete.id, {
            onSuccess: () => {
              toast('Tarefa excluída', 'success');
              setTaskToDelete(null);
            },
          })
        }
        message={
          taskToDelete && (
            <>
              <strong>{taskToDelete.title}</strong> e seu checklist serão apagados permanentemente.
            </>
          )
        }
      />

      <ConfirmDialog
        open={confirmClear}
        title="Limpar concluídas?"
        loading={clearCompleted.isPending}
        onCancel={() => setConfirmClear(false)}
        onConfirm={() =>
          clearCompleted.mutate(undefined, {
            onSuccess: () => {
              toast('Concluídas apagadas', 'success');
              setConfirmClear(false);
            },
          })
        }
        message={
          <>
            <strong>
              {clearableCount} tarefa{clearableCount > 1 ? 's' : ''} concluída{clearableCount > 1 ? 's' : ''}
            </strong>{' '}
            desta pasta {clearableCount > 1 ? 'serão apagadas' : 'será apagada'} permanentemente. As de todo dia continuam.
          </>
        }
      />

      <ConfirmDialog
        open={confirmFolderDelete}
        title="Excluir pasta?"
        loading={deleteFolder.isPending}
        onCancel={() => setConfirmFolderDelete(false)}
        onConfirm={() =>
          deleteFolder.mutate(f.id, {
            onSuccess: () => {
              toast('Pasta excluída', 'success');
              navigate('/', { replace: true });
            },
          })
        }
        message={
          <>
            A pasta <strong>{f.name}</strong> será apagada permanentemente
            {all.length > 0 ? `, junto com ${all.length} tarefa${all.length > 1 ? 's' : ''}.` : '.'}
          </>
        }
      />
    </main>
  );
}
