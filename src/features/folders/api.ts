import { supabase } from '../../lib/supabase';
import { unwrap } from '../../lib/errors';
import type { Folder, FolderInput, FolderSummary } from '../../types';

export async function fetchFolders(): Promise<FolderSummary[]> {
  return unwrap(
    await supabase.from('folder_summaries').select('*').order('position').order('created_at'),
  ) as FolderSummary[];
}

export async function fetchFolder(id: string): Promise<FolderSummary | null> {
  return unwrap(await supabase.from('folder_summaries').select('*').eq('id', id).maybeSingle()) as FolderSummary | null;
}

export async function createFolder(input: FolderInput): Promise<Folder> {
  return unwrap(await supabase.from('folders').insert(input).select().single()) as Folder;
}

export async function updateFolder(id: string, input: FolderInput): Promise<Folder> {
  return unwrap(await supabase.from('folders').update(input).eq('id', id).select().single()) as Folder;
}

export async function deleteFolder(id: string): Promise<void> {
  unwrap(await supabase.from('folders').delete().eq('id', id));
}
