// src/services/DatabaseService.js - Version corrigée
import * as SQLite from 'expo-sqlite';

class DatabaseService {
  constructor() {
    this.db = null;
    this.isInitialized = false;
    this.initPromise = this.initializeDatabase();
  }

  async initializeDatabase() {
    try {
      console.log('🔧 Initialisation de la base de données...');
      
      // 1. Ouvrir la base de données
      this.db = await SQLite.openDatabaseAsync('SmartCrochetDB');
      console.log('✅ Base de données ouverte');
      
      // 2. Créer les tables
      await this.createTables();
      
      this.isInitialized = true;
      console.log('✅ Base de données initialisée avec succès');
      return true;
    } catch (error) {
      console.error('❌ Erreur initialisation DB:', error);
      this.isInitialized = false;
      throw error;
    }
  }

  async createTables() {
    try {
      // Table users
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL,
          name TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);
      console.log('✅ Table users créée');

      // Table projects
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS projects (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          name TEXT NOT NULL,
          description TEXT,
          hook_size TEXT,
          yarn_type TEXT,
          color TEXT,
          target_stitches INTEGER,
          target_rows INTEGER,
          pattern_url TEXT,
          notes TEXT,
          stitches INTEGER DEFAULT 0,
          rows INTEGER DEFAULT 0,
          status TEXT DEFAULT 'active',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);
      console.log('✅ Table projects créée');

      // Table sessions
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS sessions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          project_id INTEGER NOT NULL,
          start_time DATETIME NOT NULL,
          end_time DATETIME,
          total_stitches INTEGER DEFAULT 0,
          total_rows INTEGER DEFAULT 0,
          notes TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);
      console.log('✅ Table sessions créée');

    } catch (error) {
      console.error('❌ Erreur création tables:', error);
      throw error;
    }
  }

  // Méthode pour attendre l'initialisation
  async ensureInitialized() {
    if (!this.isInitialized) {
      await this.initPromise;
    }
    return true;
  }

  // Méthode pour exécuter des requêtes
  async executeSql(sql, params = []) {
    await this.ensureInitialized();
    
    try {
      const result = await this.db.runAsync(sql, params);
      return result;
    } catch (error) {
      console.error('SQL Error:', sql, params, error);
      throw error;
    }
  }

  async query(sql, params = []) {
    await this.ensureInitialized();
    
    try {
      const result = await this.db.getAllAsync(sql, params);
      return result;
    } catch (error) {
      console.error('Query Error:', sql, params, error);
      throw error;
    }
  }

  // === CRUD Méthodes ===

  // Créer un projet
  async createProject(userId, projectData) {
    try {
      await this.ensureInitialized();
      
      const result = await this.executeSql(
        `INSERT INTO projects (
          user_id, name, description, hook_size, yarn_type, color,
          target_stitches, target_rows, pattern_url, notes, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          projectData.name,
          projectData.description || '',
          projectData.hookSize || '5.0',
          projectData.yarnType || '',
          projectData.color || '',
          projectData.targetStitches || null,
          projectData.targetRows || null,
          projectData.patternUrl || '',
          projectData.notes || '',
          projectData.status || 'active'
        ]
      );

      return { 
        success: true, 
        projectId: result.lastInsertRowId,
        message: 'Projet créé avec succès'
      };
    } catch (error) {
      console.error('Erreur création projet:', error);
      return { 
        success: false, 
        message: 'Erreur création projet: ' + error.message 
      };
    }
  }

  // Récupérer les projets d'un utilisateur
  async getUserProjects(userId) {
    try {
      await this.ensureInitialized();
      
      const projects = await this.query(
        `SELECT * FROM projects 
         WHERE user_id = ? 
         ORDER BY created_at DESC`,
        [userId]
      );

      return { 
        success: true, 
        projects: projects || [] 
      };
    } catch (error) {
      console.error('Erreur récupération projets:', error);
      return { 
        success: false, 
        message: error.message,
        projects: [] 
      };
    }
  }

  // Créer un utilisateur
  async createUser(email, password, name) {
    try {
      await this.ensureInitialized();
      
      const result = await this.executeSql(
        'INSERT INTO users (email, password, name) VALUES (?, ?, ?)',
        [email, password, name]
      );
      
      return { 
        success: true, 
        userId: result.lastInsertRowId 
      };
    } catch (error) {
      if (error.message.includes('UNIQUE')) {
        return { 
          success: false, 
          message: 'Cet email est déjà utilisé' 
        };
      }
      return { 
        success: false, 
        message: error.message 
      };
    }
  }

  // Récupérer un utilisateur par email
  async getUserByEmail(email) {
    try {
      await this.ensureInitialized();
      
      const users = await this.query(
        'SELECT * FROM users WHERE email = ?',
        [email]
      );
      
      if (users.length > 0) {
        return { 
          success: true, 
          user: users[0] 
        };
      }
      return { 
        success: false, 
        message: 'Utilisateur non trouvé' 
      };
    } catch (error) {
      return { 
        success: false, 
        message: error.message 
      };
    }
  }

  // Vérifier si la base est initialisée
  async checkDatabaseStatus() {
    try {
      await this.ensureInitialized();
      
      const tables = await this.query(
        "SELECT name FROM sqlite_master WHERE type='table'"
      );
      
      return {
        success: true,
        isInitialized: this.isInitialized,
        tables: tables.map(t => t.name),
        tableCount: tables.length
      };
    } catch (error) {
      return {
        success: false,
        isInitialized: this.isInitialized,
        error: error.message
      };
    }
  }
}

// Export singleton instance
const databaseService = new DatabaseService();
export default databaseService;