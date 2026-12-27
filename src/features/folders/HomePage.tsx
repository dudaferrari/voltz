import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, FolderPlus, Plus, Search, Settings } from 'lucide-react';
import { Button, ConfirmDialog, EmptyState, ErrorState, LoadingScreen, TextInput } from '../../components/ui';
import { formatLongDate, greeting } from '../../lib/date';
import { toast } from '../../lib/toast';
import type { FolderInput, FolderSummary } from '../../types';
import { useProfile } from '../auth/useProfile';
import { FolderCard } from './FolderCard';
import { FolderFormModal } from './FolderFormModal';
import { FOLDER_SUGGESTIONS, FolderIcon } from './folderStyle';
import { useDeleteFolder, useFolders } from './hooks';
import './folders.css';

type FormState = { mode: 'create'; initial?: FolderInput } | { mode: 'edit'; folder: FolderSummary } | null;

export function HomePage() {
  const profile = useProfile();
  const folders = useFolders();
  const deleteFolder = useDeleteFolder();
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<FormState>(null);
  const [toDelete, setToDelete] = useState<FolderSummary | null>(null);

  const name = profile.data?.display_name.trim();
  const list = folders.data ?? [];
  const query = search.trim().toLowerCase();
  const visible = useMemo(
    () => (query ? list.filter((f) => f.name.toLowerCase().includes(query)) : list),
    [list, query],
  );

  function confirmDelete() {
    if (!toDelete) return;
    deleteFolder.mutate(toDelete.id, {
      onSuccess: () => {
        toast('Pasta excluída', 'success');
        setToDelete(null);
      },
    });
  }

  return (
    <main className="page">
      <header className="home-header">
        <div className="home-hello">
          <div className="avatar" aria-hidden="true">
            {name ? name.charAt(0).toUpperCase() : '✦'}
          </div>
          <div>
            <h1>
              {greeting()}
              {name ? `, ${name}` : ''}!
            </h1>
            <p className="home-date">
              <CalendarDays size={16} /> {formatLongDate()}
            </p>
          </div>
        </div>
        <Link to="/configuracoes" className="icon-btn icon-btn-soft" aria-label="Configurações" title="Configurações">
          <Settings size={20} />
        </Link>
      </header>

      {profile.isSuccess && !name && (
        <Link to="/configuracoes" className="name-nudge animate-in">
          Como você quer ser chamado(a)? <strong>Definir nome →</strong>
        </Link>
      )}

      <section className="home-section" aria-labelledby="folders-title">
        <div className="section-head">
          <h2 id="folders-title">Minhas pastas</h2>
          {list.length > 0 && <span className="count-pill">{list.length}</span>}
        </div>

        {list.length > 3 && (
          <div className="search-box">
            <Search size={18} aria-hidden="true" />
            <TextInput
              type="search"
              placeholder="Buscar pasta…"
              aria-label="Buscar pasta"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        )}

        {folders.isPending ? (
          <LoadingScreen label="Carregando pastas…" />
        ) : folders.isError ? (
          <ErrorState error={folders.error} onRetry={() => folders.refetch()} />
        ) : list.length === 0 ? (
          <EmptyState
            icon={<FolderPlus size={26} />}
            title="Crie sua primeira pasta"
            description="Organize tudo por áreas da sua vida. Comece com uma sugestão ou crie do seu jeito."
            action={
              <>
                <div className="suggestions">
                  {FOLDER_SUGGESTIONS.map((s) => (
                    <button key={s.name} type="button" className="suggestion" onClick={() => setForm({ mode: 'create', initial: s })}>
                      <FolderIcon icon={s.icon} color={s.color} size="sm" />
                      {s.name}
                    </button>
                  ))}
                </div>
                <Button icon={<Plus size={18} />} onClick={() => setForm({ mode: 'create' })}>
                  Nova pasta
                </Button>
              </>
            }
          />
        ) : (
          <>
            <div className="folder-grid">
              {visible.map((folder, i) => (
                <FolderCard
                  key={folder.id}
                  folder={folder}
                  index={i}
                  onEdit={() => setForm({ mode: 'edit', folder })}
                  onDelete={() => setToDelete(folder)}
                />
              ))}
              {!query && (
                <button
                  type="button"
                  className="folder-add animate-in"
                  style={{ ['--i' as string]: visible.length }}
                  onClick={() => setForm({ mode: 'create' })}
                >
                  <Plus size={26} />
                  <span>Nova pasta</span>
                </button>
              )}
            </div>
            {query && visible.length === 0 && <p className="muted-center">Nenhuma pasta com “{search.trim()}”.</p>}
          </>
        )}
      </section>

      {form && (
        <FolderFormModal
          folder={form.mode === 'edit' ? form.folder : undefined}
          initial={form.mode === 'create' ? form.initial : undefined}
          onClose={() => setForm(null)}
        />
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Excluir pasta?"
        loading={deleteFolder.isPending}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
        message={
          toDelete && (
            <>
              A pasta <strong>{toDelete.name}</strong> será apagada permanentemente
              {toDelete.total_tasks > 0
                ? `, junto com ${toDelete.total_tasks} tarefa${toDelete.total_tasks > 1 ? 's' : ''}.`
                : '.'}
            </>
          )
        }
      />
    </main>
  );
}
