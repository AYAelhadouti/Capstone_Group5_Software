// Unit tests for src/services/database/DatabaseService.js
// We mock `expo-sqlite` so tests can run in plain Node.

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

const loadDatabaseService = async (dbOverrides = {}) => {
  jest.resetModules();

  const SQLite = require('expo-sqlite');
  const fakeDb = {
    execAsync: jest.fn().mockResolvedValue(undefined),
    runAsync: jest.fn().mockResolvedValue({ changes: 1, lastInsertRowId: 1 }),
    getAllAsync: jest.fn().mockResolvedValue([]),
    ...dbOverrides,
  };

  SQLite.openDatabaseAsync.mockReset();
  SQLite.openDatabaseAsync.mockResolvedValue(fakeDb);

  // Import after mocks so the singleton gets created with our fake db.
  const databaseService = require('../DatabaseService').default;
  await databaseService.ensureInitialized();

  return { databaseService, fakeDb, SQLite };
};

describe('DatabaseService', () => {
  test('initializeDatabase opens database and creates tables', async () => {
    const { fakeDb, SQLite, databaseService } = await loadDatabaseService();

    expect(databaseService.isInitialized).toBe(true);
    expect(SQLite.openDatabaseAsync).toHaveBeenCalledWith('SmartCrochetDB');

    const execSqls = fakeDb.execAsync.mock.calls.map((c) => c[0]);

    expect(execSqls.some((s) => s.includes('CREATE TABLE IF NOT EXISTS users'))).toBe(true);
    expect(execSqls.some((s) => s.includes('CREATE TABLE IF NOT EXISTS projects'))).toBe(true);
    expect(execSqls.some((s) => s.includes('CREATE TABLE IF NOT EXISTS sessions'))).toBe(true);
    expect(execSqls.some((s) => s.includes('CREATE TABLE IF NOT EXISTS subprojects'))).toBe(true);

    // Migration calls (safe to run multiple times in production).
    expect(execSqls.some((s) => s.includes('ALTER TABLE projects ADD COLUMN pattern_rows'))).toBe(true);
    expect(execSqls.some((s) => s.includes('ALTER TABLE subprojects ADD COLUMN pattern_rows'))).toBe(true);
  });

  test('executeSql delegates to db.runAsync', async () => {
    const { databaseService, fakeDb } = await loadDatabaseService({
      runAsync: jest.fn().mockResolvedValue({ changes: 2 }),
    });

    const result = await databaseService.executeSql('UPDATE projects SET name = ? WHERE id = ?', ['A', 3]);

    expect(fakeDb.runAsync).toHaveBeenCalledWith(
      'UPDATE projects SET name = ? WHERE id = ?',
      ['A', 3]
    );
    expect(result).toEqual({ changes: 2 });
  });

  test('query delegates to db.getAllAsync', async () => {
    const { databaseService, fakeDb } = await loadDatabaseService({
      getAllAsync: jest.fn().mockResolvedValue([{ id: 1 }]),
    });

    const rows = await databaseService.query('SELECT * FROM projects WHERE id = ?', [1]);

    expect(fakeDb.getAllAsync).toHaveBeenCalledWith('SELECT * FROM projects WHERE id = ?', [1]);
    expect(rows).toEqual([{ id: 1 }]);
  });

  test('getProjectById returns first row when found', async () => {
    const { databaseService, fakeDb } = await loadDatabaseService({
      getAllAsync: jest.fn().mockResolvedValue([{ id: 5, name: 'Test' }]),
    });

    const project = await databaseService.getProjectById(5);

    expect(fakeDb.getAllAsync).toHaveBeenCalled();
    expect(project).toEqual({ id: 5, name: 'Test' });
  });

  test('getProjectById returns null when no rows', async () => {
    const { databaseService } = await loadDatabaseService({
      getAllAsync: jest.fn().mockResolvedValue([]),
    });

    const project = await databaseService.getProjectById(999);
    expect(project).toBeNull();
  });

  test('createProject returns inserted row when SELECT returns rows', async () => {
    const { databaseService } = await loadDatabaseService({
      runAsync: jest.fn().mockResolvedValue({ lastInsertRowId: 42 }),
      getAllAsync: jest.fn().mockImplementation(async (sql) => {
        if (sql.includes('FROM projects WHERE id = ?')) {
          return [{ id: 42, name: 'P1', user_id: 7, hook_size: '6.0' }];
        }
        return [];
      }),
    });

    const result = await databaseService.createProject(7, {
      name: 'P1',
      hookSize: '6.0',
      description: 'Desc',
      targetStitches: 100,
      targetRows: 50,
      color: '#ff00ff',
      patternUrl: 'https://example.com/pattern',
      notes: 'Note',
      stitches: 1,
      rows: 2,
      status: 'active',
    });

    expect(result.success).toBe(true);
    expect(result.project).toEqual(expect.objectContaining({ id: 42, name: 'P1' }));
    expect(result.message).toBe('Project created successfully');
  });

  test('createProject falls back to manual project object when SELECT returns no rows', async () => {
    const { databaseService } = await loadDatabaseService({
      runAsync: jest.fn().mockResolvedValue({ lastInsertRowId: 42 }),
      getAllAsync: jest.fn().mockResolvedValue([]),
    });

    const result = await databaseService.createProject(7, {
      name: 'P1',
      hookSize: '6.0',
      targetStitches: 100,
      targetRows: 50,
      status: 'active',
    });

    expect(result.success).toBe(true);
    expect(result.project).toEqual(
      expect.objectContaining({
        id: 42,
        user_id: 7,
        name: 'P1',
        hook_size: '6.0',
        target_stitches: 100,
        target_rows: 50,
        status: 'active',
        created_at: expect.any(String),
        updated_at: expect.any(String),
      })
    );
  });
});

