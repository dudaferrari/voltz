import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { FolderInput } from '../../types';
import { createFolder, deleteFolder, fetchFolder, fetchFolders, updateFolder } from './api';

export const folderKeys = {
  all: ['folders'] as const,
  detail: (id: string) => ['folders', id] as const,
};

export function useFolders() {
  return useQuery({ queryKey: folderKeys.all, queryFn: fetchFolders });
}

export function useFolder(id: string, enabled = true) {
  return useQuery({ queryKey: folderKeys.detail(id), queryFn: () => fetchFolder(id), enabled });
}

export function useCreateFolder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createFolder,
    onSuccess: () => qc.invalidateQueries({ queryKey: folderKeys.all }),
  });
}

export function useUpdateFolder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: FolderInput }) => updateFolder(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: folderKeys.all }),
  });
}

export function useDeleteFolder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteFolder,
    onSuccess: (_data, id) => {
      qc.removeQueries({ queryKey: ['tasks', id] });
      return qc.invalidateQueries({ queryKey: folderKeys.all });
    },
  });
}
