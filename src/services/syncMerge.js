const TABLES = ['projects', 'subprojects', 'sessions'];

export function toMs(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'number') return value;
  const s = String(value).trim();
  const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(s) && !/[zZ]|[+-]\d{2}:?\d{2}$/.test(s)
    ? `${s.replace(' ', 'T')}Z`
    : s;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? null : ms;
}

const sameTime = (a, b) => {
  const x = toMs(a);
  const y = toMs(b);
  return x == null || y == null || Math.abs(x - y) < 1000;
};

const byId = (rows) => new Map((rows || []).map((r) => [Number(r.id), r]));
const maxId = (...lists) => lists.flat().reduce((m, r) => Math.max(m, Number(r?.id) || 0), 0);

const IDENT = { projects: 'created_at', subprojects: 'created_at', sessions: 'start_time' };
const identOf = (table, row) => row?.[IDENT[table]] ?? null;

const toTomb = (t) => (typeof t === 'object' && t !== null
  ? { id: Number(t.id), ident: t.ident || null }
  : { id: Number(t), ident: null });
const tombKey = (t) => `${t.id}|${t.ident || ''}`;

function normalize(snapshot) {
  const s = snapshot || {};
  const deleted = {};
  TABLES.forEach((t) => { deleted[t] = (s.deleted?.[t] || []).map(toTomb); });
  return {
    projects: s.projects || [],
    subprojects: s.subprojects || [],
    sessions: s.sessions || [],
    stitchEvents: s.stitchEvents || [],
    deleted,
  };
}

const localIsNewer = (local, remote) => (toMs(local.updated_at) || 0) > (toMs(remote.updated_at) || 0);
const sessionScore = (s) => (s.end_time ? 1e9 : 0) + (Number(s.total_stitches) || 0) + (Number(s.total_rows) || 0);
const sameNamed = (l, r) => (l.name == null || r.name == null || l.name === r.name);

const eventKey = (e) => e.event_uid || `legacy:${e.session_id}:${e.timestamp}:${e.stitch_count}`;

export function mergeSnapshots(localSnapshot, remoteSnapshot) {
  const local = normalize(localSnapshot);
  const remote = normalize(remoteSnapshot);
  let localContributed = false;

  const tombs = {};
  TABLES.forEach((t) => {
    const m = new Map();
    remote.deleted[t].forEach((x) => m.set(tombKey(x), x));
    local.deleted[t].forEach((x) => {
      if (!m.has(tombKey(x))) { m.set(tombKey(x), x); localContributed = true; }
    });
    tombs[t] = [...m.values()];
  });
  const isDeleted = (table, row) => tombs[table].some((t) => t.id === Number(row.id)
    && (t.ident == null || sameTime(t.ident, identOf(table, row))));

  const next = {};
  TABLES.forEach((t) => {
    next[t] = maxId(local[t], remote[t], tombs[t]) + 1;
  });

  const dropped = {
    local: { projects: new Set(), subprojects: new Set(), sessions: new Set() },
    remote: { projects: new Set(), subprojects: new Set(), sessions: new Set() },
  };

  function mergeTable(table, localRows, remoteRows, { same, preferLocal, remapLocal }) {
    const remoteById = new Map();
    const out = new Map();
    const idMap = new Map();
    for (const r of remoteRows) {
      if (isDeleted(table, r)) { dropped.remote[table].add(Number(r.id)); continue; }
      remoteById.set(Number(r.id), r);
      out.set(Number(r.id), r);
    }
    for (const l0 of localRows) {
      const id = Number(l0.id);
      if (isDeleted(table, l0)) { dropped.local[table].add(id); continue; }
      const l = remapLocal ? remapLocal(l0) : l0;
      const r = remoteById.get(id);
      if (!r && !out.has(id)) {
        out.set(id, l); idMap.set(id, id); localContributed = true;
      } else if (r && same(l, r)) {
        idMap.set(id, id);
        if (preferLocal(l, r)) { out.set(id, l); localContributed = true; }
      } else {
        const nid = next[table]++;
        out.set(nid, { ...l, id: nid }); idMap.set(id, nid); localContributed = true;
      }
    }
    return { rows: [...out.values()], idMap };
  }

  const proj = mergeTable('projects', local.projects, remote.projects, {
    same: (l, r) => sameTime(l.created_at, r.created_at) && sameNamed(l, r),
    preferLocal: localIsNewer,
  });
  const mapProject = (id) => (id == null ? id : (proj.idMap.get(Number(id)) ?? Number(id)));

  const localSubIds = new Set(local.subprojects.map((s) => Number(s.id)));
  const sub = mergeTable('subprojects', local.subprojects, remote.subprojects, {
    same: (l, r) => sameTime(l.created_at, r.created_at) && sameNamed(l, r),
    preferLocal: localIsNewer,
    remapLocal: (s) => ({ ...s, project_id: mapProject(s.project_id) }),
  });
  const mapSub = (id) => (id == null ? id : (sub.idMap.get(Number(id)) ?? Number(id)));

  const sess = mergeTable('sessions', local.sessions, remote.sessions, {
    same: (l, r) => sameTime(l.start_time, r.start_time),
    preferLocal: (l, r) => sessionScore(l) > sessionScore(r),
    remapLocal: (s) => ({
      ...s,
      project_id: localSubIds.has(Number(s.project_id)) ? mapSub(s.project_id) : mapProject(s.project_id),
    }),
  });
  const mapSession = (id) => (id && !Number.isNaN(Number(id)) ? (sess.idMap.get(Number(id)) ?? Number(id)) : id);

  const removedWith = (side, e) => (e.project_id != null && dropped[side].projects.has(Number(e.project_id)))
    || (e.subproject_id != null && dropped[side].subprojects.has(Number(e.subproject_id)))
    || (e.session_id && dropped[side].sessions.has(Number(e.session_id)));

  const events = new Map();
  for (const e of remote.stitchEvents) {
    if (!removedWith('remote', e)) events.set(eventKey(e), e);
  }
  const remoteKeys = new Set(remote.stitchEvents.map(eventKey));
  for (const e0 of local.stitchEvents) {
    const key = eventKey(e0);
    if (events.has(key) || remoteKeys.has(key)) continue;
    if (removedWith('local', e0)) continue;
    const m = /^s(\d+)$/.exec(String(e0.session_key || ''));
    events.set(key, {
      ...e0,
      project_id: mapProject(e0.project_id),
      subproject_id: mapSub(e0.subproject_id),
      session_id: mapSession(e0.session_id),
      session_key: m ? `s${mapSession(Number(m[1]))}` : e0.session_key,
    });
    localContributed = true;
  }

  return {
    snapshot: {
      version: 2,
      projects: proj.rows,
      subprojects: sub.rows,
      sessions: sess.rows,
      stitchEvents: [...events.values()],
      deleted: Object.fromEntries(TABLES.map((t) => [t, tombs[t].map((x) => (x.ident ? { id: x.id, ident: x.ident } : x.id))])),
    },
    localContributed,
  };
}
