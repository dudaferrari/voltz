import { supabase } from '../../lib/supabase';
import { unwrap } from '../../lib/errors';
import type { Folder, Profile, Subtask, Task } from '../../types';

export const BACKUP_VERSION = 1;

/** Baixa todos os dados do usuário em um único arquivo JSON */
export async function exportBackup(userId: string): Promise<void> {
  const [profile, folders, tasks, subtasks] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle().then(unwrap) as Promise<Profile | null>,
    supabase.from('folders').select('*').order('created_at').then(unwrap) as Promise<Folder[]>,
    supabase.from('tasks').select('*').order('created_at').then(unwrap) as Promise<Task[]>,
    supabase.from('subtasks').select('*').order('position').then(unwrap) as Promise<Subtask[]>,
  ]);

  const backup = {
    app: 'organizador-pessoal',
    version: BACKUP_VERSION,
    exported_at: new Date().toISOString(),
    profile,
    folders: folders.map((folder) => ({
      ...folder,
      tasks: tasks
        .filter((t) => t.folder_id === folder.id)
        .map((task) => ({ ...task, subtasks: subtasks.filter((s) => s.task_id === task.id) })),
    })),
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `organizador-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
