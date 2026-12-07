import React from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import databaseService from './database/DatabaseService';
import { backupUserData, fetchBackupInfo, restoreUserData, mergeFromCloud, getDeviceId } from './BackupService';
import { supabase } from '../lib/supabase';
import useStore from '../store/useStore';

export const DEBOUNCE_MS = 5 * 1000;
export const MAX_WAIT_MS = 30 * 1000;
const RETRY_MS = [15, 30, 60, 120, 300].map((s) => s * 1000);
export const POLL_MS = 60 * 1000;

const dirtyKey = (userId) => `@smartcrochet_backup_dirty_${userId}`;
const seenKey = (userId) => `@smartcrochet_backup_seen_${userId}`;

export const useBackupStatus = create(() => ({
  status: 'off',
  lastBackupAt: null,
  lastError: null,
  lastSource: 'local',
  waitingRemote: false,
  live: false,
  remoteVersion: 0,
}));

export const isFetchingFromCloud = () => ['checking', 'downloading'].includes(useBackupStatus.getState().status);

export function useRemoteRefresh(reload) {
  const version = useBackupStatus((s) => s.remoteVersion);
  const first = React.useRef(true);
  React.useEffect(() => {
    if (first.current) { first.current = false; return; }
    reload();
  }, [version]);
}
const setStatus = (patch) => useBackupStatus.setState(patch);

const isNetworkError = (message = '') =>
  /network|fetch|offline|timed? ?out|connection|ECONN|ENOTFOUND/i.test(message)
  || (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.onLine === false);

class AutoBackup {
  constructor() {
    this.userId = null;
    this.ready = false;
    this.dirty = false;
    this.saving = false;
    this.firstDirtyAt = null;
    this.timer = null;
    this.retryIndex = 0;
    this.cleanups = [];
    this.onRestored = null;
    this.deviceId = null;
    this.lastSeenAt = null;
    this.applying = false;
    this.remotePending = false;
    this.initializing = false;
  }

  async start(userId, { onRestored } = {}) {
    this.stop();
    if (!userId) return;
    this.userId = String(userId);
    this.onRestored = onRestored || null;
    setStatus({ status: 'checking', lastError: null });

    this.deviceId = await getDeviceId();
    try { this.lastSeenAt = await AsyncStorage.getItem(seenKey(this.userId)); } catch (e) {}

    this.cleanups.push(databaseService.onChange(() => this.markDirty()));

    this.cleanups.push(useStore.subscribe((state, prev) => {
      if (prev.activeSession && !state.activeSession && this.remotePending) this.checkRemote();
    }));

    this.subscribeRealtime();

    const poll = setInterval(() => {
      const visible = Platform.OS === 'web'
        ? typeof document === 'undefined' || document.visibilityState === 'visible'
        : AppState.currentState !== 'background' && AppState.currentState !== 'inactive';
      if (visible) this.checkRemote();
    }, POLL_MS);
    this.cleanups.push(() => clearInterval(poll));

    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') this.flush();
      if (state === 'active') this.wake();
    });
    this.cleanups.push(() => appState.remove());

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const onOnline = () => this.wake();
      const onHide = () => {
        if (document.visibilityState === 'hidden') this.flush();
        else this.wake();
      };
      const onPageHide = () => this.flush();
      window.addEventListener('online', onOnline);
      document.addEventListener('visibilitychange', onHide);
      window.addEventListener('pagehide', onPageHide);
      this.cleanups.push(() => {
        window.removeEventListener('online', onOnline);
        document.removeEventListener('visibilitychange', onHide);
        window.removeEventListener('pagehide', onPageHide);
      });
    }

    try {
      if ((await AsyncStorage.getItem(dirtyKey(this.userId))) === '1') this.dirty = true;
    } catch (e) {}

    await this.init();
  }

  stop() {
    this.cleanups.forEach((fn) => { try { fn(); } catch (e) {} });
    this.cleanups = [];
    clearTimeout(this.timer);
    this.timer = null;
    this.userId = null;
    this.ready = false;
    this.dirty = false;
    this.saving = false;
    this.firstDirtyAt = null;
    this.retryIndex = 0;
    this.applying = false;
    this.remotePending = false;
    this.lastSeenAt = null;
    setStatus({ status: 'off', lastBackupAt: null, lastError: null, lastSource: 'local', waitingRemote: false, live: false });
  }

  subscribeRealtime() {
    const userId = this.userId;
    try {
      const channel = supabase
        .channel(`user-backup-${userId}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'user_backups', filter: `user_id=eq.${userId}` },
          () => this.checkRemote()
        )
        .on('broadcast', { event: 'backup-saved' }, (msg) => {
          if (msg?.payload?.deviceId !== this.deviceId) this.checkRemote();
        })
        .subscribe((state) => {
          if (userId !== this.userId) return;
          setStatus({ live: state === 'SUBSCRIBED' });
          if (state === 'SUBSCRIBED') this.checkRemote();
        });
      this.channel = channel;
      this.cleanups.push(() => { this.channel = null; supabase.removeChannel(channel); });
    } catch (e) {
      setStatus({ live: false });
    }
  }

  wake() {
    if (!this.userId) return;
    if (!this.ready) { this.init(); return; }
    this.flush();
    this.checkRemote();
  }

  async checkRemote() {
    if (!this.userId || !this.ready || this.applying) return;
    const userId = this.userId;
    const info = await fetchBackupInfo(userId);
    if (userId !== this.userId || !info.success) return;
    await this.considerRemote(info);
  }

  async considerRemote(info) {
    console.log(`[sync] cloud copy from ${info.deviceId} at ${info.updatedAt}; this device ${this.deviceId}, last seen ${this.lastSeenAt}, unsaved changes here: ${this.dirty || this.saving}`);
    if (!info.updatedAt || info.updatedAt === this.lastSeenAt) return;
    if (!info.deviceId || info.deviceId === this.deviceId) {
      await this.setSeen(info.updatedAt);
      return;
    }
    if (this.dirty || this.saving) return;
    if (useStore.getState().activeSession) {
      this.remotePending = true;
      setStatus({ waitingRemote: true });
      return;
    }
    await this.applyRemote(info);
  }

  async applyRemote(info) {
    const userId = this.userId;
    this.applying = true;
    this.remotePending = false;
    setStatus({ status: 'downloading', waitingRemote: false });
    let pushBack = false;
    try {
      const res = await mergeFromCloud(userId);
      if (userId !== this.userId) return;
      if (res.success) {
        pushBack = res.localContributed;
        await this.setSeen(res.updatedAt || info.updatedAt);
        setStatus({ lastBackupAt: res.updatedAt || info.updatedAt, lastSource: 'remote', lastError: null });
        await this.onRestored?.();
        setStatus({ remoteVersion: useBackupStatus.getState().remoteVersion + 1 });
      }
    } catch (e) {
      console.warn('[sync] download/merge error:', e?.message || e);
    } finally {
      this.applying = false;
      if (userId === this.userId) {
        if (pushBack) this.markDirty();
        setStatus({ status: this.dirty ? 'pending' : 'saved' });
        if (this.dirty) this.schedule(DEBOUNCE_MS);
      }
    }
  }

  async setSeen(updatedAt) {
    this.lastSeenAt = updatedAt || null;
    if (!this.userId) return;
    try {
      if (updatedAt) await AsyncStorage.setItem(seenKey(this.userId), updatedAt);
    } catch (e) {}
  }

  async init() {
    if (!this.userId || this.ready || this.initializing) return;
    this.initializing = true;
    try {
      await this.initOnce();
    } finally {
      this.initializing = false;
    }
  }

  async initOnce() {
    const userId = this.userId;
    console.log(`[sync] starting: this device ${this.deviceId}, last seen ${this.lastSeenAt}, unsaved changes: ${this.dirty}`);
    const info = await fetchBackupInfo(userId);
    if (userId !== this.userId) return;
    if (!info.success) {
      this.fail(info.message);
      return;
    }
    try {
      const hasLocal = await databaseService.hasLocalData(userId);
      if (!hasLocal && info.updatedAt) {
        const res = await restoreUserData(userId);
        if (!res.success && !res.empty) { this.fail(res.message); return; }
        this.dirty = false;
        await this.setDirtyFlag(false);
        await this.setSeen(info.updatedAt);
        await this.onRestored?.();
        setStatus({ remoteVersion: useBackupStatus.getState().remoteVersion + 1, lastSource: 'remote' });
      } else if (hasLocal && info.updatedAt && info.deviceId && info.deviceId !== this.deviceId
        && info.updatedAt !== this.lastSeenAt && !this.dirty) {
        this.ready = true;
        await this.applyRemote(info);
        this.retryIndex = 0;
        return;
      }
    } catch (e) {
      this.fail(e.message);
      return;
    }
    this.ready = true;
    this.retryIndex = 0;
    setStatus({ lastBackupAt: info.updatedAt || null, lastError: null });
    if (this.dirty) {
      setStatus({ status: 'pending' });
      this.schedule(0);
    } else {
      setStatus({ status: 'saved' });
    }
  }

  flushOrInit() {
    this.wake();
  }

  markDirty() {
    if (!this.userId) return;
    this.dirty = true;
    if (!this.firstDirtyAt) {
      this.firstDirtyAt = Date.now();
      this.setDirtyFlag(true);
    }
    if (!this.saving) setStatus({ status: 'pending' });
    const waited = Date.now() - this.firstDirtyAt;
    this.schedule(Math.max(0, Math.min(DEBOUNCE_MS, MAX_WAIT_MS - waited)));
  }

  schedule(delay) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), delay);
  }

  async flush() {
    clearTimeout(this.timer);
    this.timer = null;
    if (!this.userId) return;
    if (!this.ready) { this.init(); return; }
    if (this.saving || !this.dirty) return;

    const userId = this.userId;
    this.saving = true;
    this.dirty = false;
    this.firstDirtyAt = null;
    setStatus({ status: 'saving' });
    let result;
    try {
      const info = await fetchBackupInfo(userId);
      if (!info.success) throw new Error(info.message || 'Network request failed');
      console.log(`[sync] before upload: cloud copy from ${info.deviceId} at ${info.updatedAt}; this device ${this.deviceId}, last seen ${this.lastSeenAt}`);
      if (info.updatedAt && info.deviceId && info.deviceId !== this.deviceId && info.updatedAt !== this.lastSeenAt) {
        console.log('[sync] another device saved since: merging its copy first');
        setStatus({ status: 'downloading' });
        const merged = await mergeFromCloud(userId);
        if (!merged.success && !merged.empty) throw new Error(merged.message);
        if (merged.success) {
          await this.setSeen(merged.updatedAt);
          setStatus({ lastSource: 'remote', remoteVersion: useBackupStatus.getState().remoteVersion + 1 });
          await this.onRestored?.();
        }
        setStatus({ status: 'saving' });
      }
      result = await backupUserData(userId);
      console.log(`[sync] upload ${result.success ? 'ok' : 'failed'}: ${result.success ? `${result.projectCount} projects, ${result.eventCount} stitch events at ${result.updatedAt}` : result.message}`);
    } catch (e) {
      console.warn('[sync] upload error:', e?.message);
      result = { success: false, message: e.message };
    }
    this.saving = false;
    if (userId !== this.userId) return;

    if (result.success) {
      this.retryIndex = 0;
      await this.setSeen(result.updatedAt);
      setStatus({ lastBackupAt: result.updatedAt, lastError: null, lastSource: 'local' });
      try {
        Promise.resolve(this.channel?.send({ type: 'broadcast', event: 'backup-saved', payload: { deviceId: this.deviceId, updatedAt: result.updatedAt } })).catch(() => {});
      } catch (e) {}
      if (this.dirty) {
        setStatus({ status: 'pending' });
        this.schedule(DEBOUNCE_MS);
      } else {
        await this.setDirtyFlag(false);
        setStatus({ status: 'saved' });
      }
    } else {
      this.dirty = true;
      this.fail(result.message);
    }
  }

  async backupNow() {
    if (!this.userId) return { success: false };
    if (!this.ready) await this.init();
    if (!this.ready) return { success: false, message: useBackupStatus.getState().lastError };
    this.dirty = true;
    await this.flush();
    const { status, lastError } = useBackupStatus.getState();
    return status === 'saved' ? { success: true } : { success: false, message: lastError };
  }

  markRestored(updatedAt) {
    if (updatedAt) this.setSeen(updatedAt);
    this.dirty = false;
    this.firstDirtyAt = null;
    clearTimeout(this.timer);
    this.setDirtyFlag(false);
    setStatus({ status: 'saved', lastBackupAt: updatedAt || useBackupStatus.getState().lastBackupAt, lastError: null });
  }

  fail(message) {
    const offline = isNetworkError(message);
    setStatus({ status: offline ? 'offline' : 'error', lastError: message || null });
    const delay = RETRY_MS[Math.min(this.retryIndex, RETRY_MS.length - 1)];
    this.retryIndex += 1;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flushOrInit(), delay);
  }

  async setDirtyFlag(on) {
    if (!this.userId) return;
    try {
      if (on) await AsyncStorage.setItem(dirtyKey(this.userId), '1');
      else await AsyncStorage.removeItem(dirtyKey(this.userId));
    } catch (e) {}
  }
}

const autoBackup = new AutoBackup();
export default autoBackup;
