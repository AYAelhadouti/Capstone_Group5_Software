import { supabase } from '../lib/supabase';
import databaseService from './database/DatabaseService';

const TABLE = 'user_backups';

function friendlyError(error) {
  const message = error?.message || String(error);
  if (/user_backups|schema cache|relation|does not exist|404/i.test(message)) {
    return 'Cloud backup is not set up yet. Create the user_backups table in Supabase, then try again.';
  }
  return message;
}

export async function backupUserData(userId) {
  const snapshot = await databaseService.exportUserData(userId);
  const updatedAt = new Date().toISOString();
  const { error } = await supabase.from(TABLE).upsert(
    {
      user_id: String(userId),
      snapshot: { ...snapshot, exportedAt: updatedAt },
      updated_at: updatedAt,
    },
    { onConflict: 'user_id' }
  );
  if (error) {
    return { success: false, message: friendlyError(error) };
  }
  return {
    success: true,
    updatedAt,
    projectCount: snapshot.projects.length,
    sessionCount: snapshot.sessions.length,
  };
}

export async function fetchBackupInfo(userId) {
  const { data, error } = await supabase
    .from(TABLE)
    .select('updated_at')
    .eq('user_id', String(userId))
    .maybeSingle();
  if (error) return { success: false, updatedAt: null };
  return { success: true, updatedAt: data?.updated_at || null };
}

export async function restoreUserData(userId) {
  const { data, error } = await supabase
    .from(TABLE)
    .select('snapshot, updated_at')
    .eq('user_id', String(userId))
    .maybeSingle();
  if (error) {
    return { success: false, message: friendlyError(error) };
  }
  if (!data?.snapshot) {
    return { success: false, empty: true };
  }
  await databaseService.replaceUserData(userId, data.snapshot);
  return { success: true, updatedAt: data.updated_at };
}
