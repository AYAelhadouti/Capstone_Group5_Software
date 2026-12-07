import { create } from 'zustand';
import { SESSION_TIMEOUT_MS } from './config';
import databaseService from '../services/database/DatabaseService';

const uid = () => {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
};

export const sessionKey = (dbSessionId) => (dbSessionId == null ? null : `s${dbSessionId}`);

const useEventStore = create((set, get) => ({
  events: [],
  loadedKey: null,
  loadSeq: 0,
  openSessions: {},
  simulation: null,

  loadFromDb: async (projectIds, { force = false, replace = false } = {}) => {
    const ids = [...new Set(projectIds.map(String))].sort();
    const key = ids.join(',');
    if (!force && get().loadedKey === key) return;
    const seq = get().loadSeq + 1;
    set({ loadedKey: key, loadSeq: seq });
    const res = await databaseService.getStitchEvents(ids);
    if (!res?.success || get().loadSeq !== seq) return;
    if (replace) {
      set({ events: [...res.events].sort((a, b) => a.ts - b.ts) });
      return;
    }
    set((s) => {
      const known = new Set(res.events.map((e) => e.id));
      const merged = [...res.events, ...s.events.filter((e) => !known.has(e.id))].sort((a, b) => a.ts - b.ts);
      return { events: merged };
    });
  },

  reload: () => {
    const key = get().loadedKey;
    set({ events: [], openSessions: {} });
    if (key) get().loadFromDb(key.split(','), { force: true, replace: true });
  },

  record: (partial) => {
    const ts = partial.ts ?? Date.now();
    const projectId = String(partial.projectId);
    const open = get().openSessions[projectId];
    let sessionId = partial.sessionId;
    if (!sessionId) {
      sessionId = open && ts - open.lastTs < SESSION_TIMEOUT_MS ? open.sessionId : uid();
    }
    const event = {
      id: uid(),
      count: 1,
      source: 'manual',
      ...partial,
      projectId,
      subprojectId: partial.subprojectId != null ? String(partial.subprojectId) : undefined,
      ts,
      sessionId,
    };
    set((s) => ({
      events: [...s.events, event],
      openSessions: { ...s.openSessions, [projectId]: { sessionId, lastTs: ts } },
    }));
    if (event.source !== 'mock') databaseService.addStitchEvent(event);
    return event;
  },

  recordStitch: ({ projectId, subprojectId, sessionId, count = 1, stitchType, source = 'manual', ts }) =>
    get().record({ type: 'stitch', projectId, subprojectId, sessionId, count, stitchType, source, ts }),

  recordRow: ({ projectId, subprojectId, sessionId, count = 1, source = 'manual', ts }) =>
    get().record({ type: 'row', projectId, subprojectId, sessionId, count, source, ts }),

  endSession: (projectId) =>
    set((s) => {
      const next = { ...s.openSessions };
      delete next[String(projectId)];
      return { openSessions: next };
    }),

  forgetSession: (dbSessionId) => {
    const key = sessionKey(dbSessionId);
    set((s) => ({ events: s.events.filter((e) => e.sessionId !== key) }));
  },

  forgetSubproject: (subprojectId) => {
    const sid = String(subprojectId);
    set((s) => ({ events: s.events.filter((e) => String(e.subprojectId) !== sid) }));
  },

  forgetProject: (projectId) => {
    const pid = String(projectId);
    if (get().simulation?.projectId === pid) get().stopSimulation();
    set((s) => {
      const open = { ...s.openSessions };
      delete open[pid];
      return { events: s.events.filter((e) => e.projectId !== pid), openSessions: open };
    });
  },

  startSimulation: (projectId) => {
    get().stopSimulation();
    const pid = String(projectId);
    const types = ['sc', 'sc', 'sc', 'hdc', 'dc'];
    let n = 0;
    const tick = () => {
      get().recordStitch({ projectId: pid, stitchType: types[Math.floor(Math.random() * types.length)], source: 'mock' });
      n += 1;
      if (n % 20 === 0) get().recordRow({ projectId: pid, source: 'mock' });
      const timer = setTimeout(tick, 3000 + Math.random() * 3000);
      set({ simulation: { projectId: pid, timer } });
    };
    tick();
  },

  stopSimulation: () => {
    const sim = get().simulation;
    if (sim) {
      clearTimeout(sim.timer);
      get().endSession(sim.projectId);
    }
    set({ simulation: null });
  },
}));

export default useEventStore;
