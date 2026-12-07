import { useEffect, useMemo, useState } from 'react';
import useEventStore from './eventStore';
import { USE_MOCK_DATA } from './config';
import { generateProjectHistory } from './mockData';
import { useProjects } from '../contexts/ProjectContext';
import {
  rangeWindow, filterEvents, buildSessions, summarize, timeSeries,
  stitchTypeMix, projectProgress, liveSession,
} from './metrics';

const mockCache = new Map();
function mockHistoryFor(project) {
  const key = `${project.id}|${project.created_at || ''}`;
  if (!mockCache.has(key)) mockCache.set(key, generateProjectHistory(project));
  return mockCache.get(key);
}

const roundUp = (n, step) => Math.ceil(n / step) * step;

export function useAnalytics({ range = 'week', projectId = 'all', lang = 'en' } = {}) {
  const recorded = useEventStore((s) => s.events);
  const openSessions = useEventStore((s) => s.openSessions);
  const loadFromDb = useEventStore((s) => s.loadFromDb);
  const { projects, subprojects = [] } = useProjects();

  const projectKey = projects.map((p) => p.id).join(',');
  useEffect(() => { if (projects.length) loadFromDb(projects.map((p) => p.id)); }, [projectKey, loadFromDb]);

  const events = useMemo(() => {
    const ids = new Set(projects.map((p) => String(p.id)));
    const mock = USE_MOCK_DATA ? projects.flatMap(mockHistoryFor) : [];
    return [...mock, ...recorded.filter((e) => ids.has(e.projectId))].sort((a, b) => a.ts - b.ts);
  }, [projects, recorded]);

  const [now, setNow] = useState(Date.now());
  const lastTs = events.length ? events[events.length - 1].ts : 0;
  const isLiveish = Date.now() - lastTs < 3 * 60 * 1000;
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), isLiveish ? 1000 : 30000);
    return () => clearInterval(id);
  }, [isLiveish]);

  const minute = Math.floor(now / 60000);

  const windowed = useMemo(() => {
    const win = rangeWindow(range, Date.now(), lang);
    const scoped = filterEvents(events, { projectId, start: win.start, end: win.end });
    const sessions = buildSessions(scoped);
    return {
      window: win,
      summary: summarize(scoped, sessions),
      series: timeSeries(scoped, win.buckets),
      stitchMix: stitchTypeMix(scoped),
      sessions,
    };
  }, [events, range, projectId, lang, minute]);

  const stitchTotals = useMemo(() => {
    const byProject = {};
    const bySub = {};
    for (const e of events) {
      if (e.type !== 'stitch') continue;
      byProject[e.projectId] = (byProject[e.projectId] || 0) + e.count;
      if (e.subprojectId != null) bySub[e.subprojectId] = (bySub[e.subprojectId] || 0) + e.count;
    }
    return { byProject, bySub };
  }, [events]);

  const progress = useMemo(() => {
    const list = projectId === 'all' ? projects : projects.filter((p) => String(p.id) === String(projectId));
    return list.map((p) => {
      if (!USE_MOCK_DATA) {
        const pid = String(p.id);
        const subs = subprojects.filter((s) => String(s.project_id) === pid);
        const sum = (key) => subs.reduce((a, s) => a + (Number(s[key]) || 0), 0);
        const targetRows = Number(p.target_rows) || sum('target_rows') || null;
        const targetStitches = Number(p.target_stitches) || sum('target_stitches') || null;
        const projectEvents = events.filter((e) => e.projectId === pid);
        const effective = {
          ...p,
          stitches: stitchTotals.byProject[pid] || 0,
          rows: (Number(p.rows) || 0) + sum('rows'),
          target_rows: targetRows,
          target_stitches: targetRows ? null : targetStitches,
        };
        const result = projectProgress(effective, projectEvents, Date.now());
        result.parts = subs.map((s) => {
          const sid = String(s.id);
          const rows = Number(s.rows) || 0;
          const stitches = stitchTotals.bySub[sid] || 0;
          const tRows = Number(s.target_rows) || null;
          const tSt = Number(s.target_stitches) || null;
          const target = tRows || tSt;
          const done = tRows ? rows : stitches;
          return { id: sid, name: s.name, stitches, rows, target, unit: tRows ? 'rows' : 'stitches', pct: target ? Math.min(1, done / target) : null };
        });
        return result;
      }
      const pid = String(p.id);
      let mockStitches = 0;
      for (const e of mockHistoryFor(p)) if (e.type === 'stitch') mockStitches += e.count;
      const demoTarget = !Number(p.target_stitches) && !Number(p.target_rows);
      const effective = {
        ...p,
        stitches: undefined,
        rows: undefined,
        target_stitches: demoTarget ? Math.max(1000, roundUp(mockStitches * 1.6, 500)) : p.target_stitches,
      };
      const result = projectProgress(effective, events.filter((e) => e.projectId === pid), Date.now());
      return { ...result, demoTarget };
    });
  }, [projects, subprojects, events, stitchTotals, projectId, minute]);

  const live = useMemo(() => {
    const scoped = projectId === 'all' ? events : events.filter((e) => e.projectId === String(projectId));
    const s = liveSession(scoped, now);
    if (!s || openSessions[s.projectId]?.sessionId !== s.id) return null;
    const project = projects.find((p) => String(p.id) === s.projectId);
    return { ...s, projectName: project?.name };
  }, [events, projectId, projects, now, openSessions]);

  const subprojectNames = useMemo(
    () => Object.fromEntries(subprojects.map((s) => [String(s.id), s.name])),
    [subprojects],
  );

  return { ...windowed, progress, live, projects, subprojectNames, isMock: USE_MOCK_DATA };
}
