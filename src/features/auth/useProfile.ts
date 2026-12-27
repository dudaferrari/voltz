import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchProfile, updateDisplayName } from './profileApi';
import { useCurrentUser } from './AuthProvider';

export const profileKey = (userId: string) => ['profile', userId] as const;

export function useProfile() {
  const user = useCurrentUser();
  return useQuery({ queryKey: profileKey(user.id), queryFn: () => fetchProfile(user.id) });
}

export function useUpdateDisplayName() {
  const user = useCurrentUser();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => updateDisplayName(user.id, name),
    onSuccess: (profile) => qc.setQueryData(profileKey(user.id), profile),
  });
}
