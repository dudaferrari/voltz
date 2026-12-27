import { supabase } from '../../lib/supabase';
import { unwrap } from '../../lib/errors';
import type { Profile } from '../../types';

export async function fetchProfile(userId: string): Promise<Profile | null> {
  return unwrap(await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()) as Profile | null;
}

export async function updateDisplayName(userId: string, displayName: string): Promise<Profile> {
  return unwrap(
    await supabase.from('profiles').update({ display_name: displayName }).eq('id', userId).select().single(),
  ) as Profile;
}
