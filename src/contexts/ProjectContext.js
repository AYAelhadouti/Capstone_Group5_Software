// src/contexts/ProjectContext.js
import React, { createContext, useState, useContext, useEffect } from 'react';
import { useAuth } from './AuthContext';
import databaseService from '../services/database/DatabaseService';

const ProjectContext = createContext();

export const useProjects = () => {
  const context = useContext(ProjectContext);
  if (!context) {
    throw new Error('useProjects doit être utilisé dans ProjectProvider');
  }
  return context;
};

export const ProjectProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState(null);

  useEffect(() => {
    console.log('ProjectContext: currentUser changé', currentUser?.id);
    loadProjects();
  }, [currentUser]);

  const loadProjects = async () => {
    try {
      setIsLoading(true);
      console.log('Chargement des projets pour user:', currentUser?.id);
      
      if (!currentUser) {
        console.log('Aucun user connecté, vidage des projets');
        setProjects([]);
        setIsLoading(false);
        return;
      }

      // Vérifier si la DB est initialisée
      const dbStatus = await databaseService.checkDatabaseStatus();
      console.log('Statut DB:', dbStatus);
      
      const result = await databaseService.getUserProjects(currentUser.id);
      console.log('Résultat getUserProjects:', result);
      
      if (result.success) {
        console.log(`${result.projects.length} projets chargés`);
        setProjects(result.projects || []);
      } else {
        console.error('Erreur chargement projets:', result.message);
        setProjects([]);
      }
    } catch (error) {
      console.error('Erreur dans loadProjects:', error);
      setProjects([]);
    } finally {
      setIsLoading(false);
    }
  };

  const createProject = async (projectData) => {
    try {
      console.log('Création projet appelée:', projectData);
      
      if (!currentUser) {
        return { success: false, message: 'Utilisateur non connecté' };
      }

      const result = await databaseService.createProject(currentUser.id, projectData);
      console.log('Résultat DB createProject:', result);
      
      if (result.success && result.project) {
        // Ajouter le nouveau projet à la liste
        setProjects(prev => {
          const newProjects = [result.project, ...prev];
          console.log('Projets après création:', newProjects.length);
          return newProjects;
        });
        
        return { 
          success: true, 
          project: result.project,
          message: result.message || 'Projet créé avec succès' 
        };
      }
      
      return {
        success: false,
        message: result.message || 'Erreur inconnue'
      };
      
    } catch (error) {
      console.error('Erreur création projet:', error);
      return { 
        success: false, 
        message: 'Erreur lors de la création du projet: ' + error.message 
      };
    }
  };

  const updateProject = async (projectId, updates) => {
    try {
      const result = await databaseService.updateProject(projectId, updates);
      
      if (result.success) {
        await loadProjects();
        
        if (selectedProject && selectedProject.id === projectId) {
          const project = await databaseService.getProjectById(projectId);
          if (project) {
            setSelectedProject(project);
          }
        }
      }
      
      return result;
    } catch (error) {
      console.error('Erreur mise à jour projet:', error);
      return { success: false, message: 'Erreur mise à jour projet' };
    }
  };

  const deleteProject = async (projectId) => {
    try {
      const result = await databaseService.deleteProject(projectId);
      
      if (result.success) {
        setProjects(prev => prev.filter(p => p.id !== projectId));
        
        if (selectedProject && selectedProject.id === projectId) {
          setSelectedProject(null);
        }
      }
      
      return result;
    } catch (error) {
      console.error('Erreur suppression projet:', error);
      return { success: false, message: 'Erreur suppression projet' };
    }
  };

  // Les autres méthodes restent inchangées
  const startSession = async (projectId) => {
    try {
      const result = await databaseService.startSession(projectId);
      return result;
    } catch (error) {
      console.error('Erreur démarrage session:', error);
      return { success: false, message: 'Erreur démarrage session' };
    }
  };

  const endSession = async (sessionId, totalStitches, totalRows, notes = '') => {
    try {
      const result = await databaseService.endSession(sessionId, totalStitches, totalRows, notes);
      if (result.success) {
        await loadProjects();  
      }
      return result;
    } catch (error) {
      console.error('Erreur fin session:', error);
      return { success: false, message: 'Erreur fin session' };
    }
  };

  const addStitchToSession = async (sessionId, stitchCount = 1, rowCount = 0, stitchType = 'sc') => {
    try {
      const result = await databaseService.addStitch(sessionId, stitchCount, rowCount, stitchType);
      return result;
    } catch (error) {
      console.error('Erreur ajout point:', error);
      return { success: false, message: 'Erreur ajout point' };
    }
  };

  const getProjectSessions = async (projectId, limit = 50) => {
    try {
      const result = await databaseService.getProjectSessions(projectId, limit);
      return result;
    } catch (error) {
      console.error('Erreur récupération sessions:', error);
      return { success: false, message: 'Erreur récupération sessions' };
    }
  };

  const getProjectProgressHistory = async (projectId, days = 30) => {
    try {
      const result = await databaseService.getProjectProgressHistory(projectId, days);
      return result;
    } catch (error) {
      console.error('Erreur historique progression:', error);
      return { success: false, message: 'Erreur historique progression' };
    }
  };

  const createSubproject = async (projectId, name, description = '', parentId = null) => {
    try {
      const result = await databaseService.createSubproject(projectId, name, description, parentId);
      return result;
    } catch (error) {
      console.error('Erreur création sous-projet:', error);
      return { success: false, message: 'Erreur création sous-projet' };
    }
  };

  const getProjectSubprojects = async (projectId) => {
    try {
      const result = await databaseService.getProjectSubprojects(projectId);
      return result;
    } catch (error) {
      console.error('Erreur récupération sous-projets:', error);
      return { success: false, message: 'Erreur récupération sous-projets' };
    }
  };

  const getUserStatistics = async () => {
    if (!currentUser) {
      return { success: false, message: 'Utilisateur non connecté' };
    }
    
    try {
      const result = await databaseService.getUserStatistics(currentUser.id);
      return result;
    } catch (error) {
      console.error('Erreur statistiques:', error);
      return { success: false, message: 'Erreur statistiques' };
    }
  };

  console.log('ProjectContext rendu avec:', {
    currentUser: currentUser?.id,
    projectsCount: projects.length,
    isLoading
  });

  const value = {
    projects,
    isLoading,
    selectedProject,
    setSelectedProject,
    createProject,
    updateProject,
    deleteProject,
    startSession,
    endSession,
    addStitchToSession,
    getProjectSessions,
    getProjectProgressHistory,
    createSubproject,
    getProjectSubprojects,
    getUserStatistics,
    loadProjects,
    getProjectById: async (projectId) => {
      try {
        console.log('getProjectById appelé pour:', projectId);
        const project = await databaseService.getProjectById(projectId);
        console.log('Projet récupéré:', project);
        return project;
      } catch (error) {
        console.error('Erreur getProjectById:', error);
        return null;
      }
    }
  };

  return (
    <ProjectContext.Provider value={value}>
      {children}
    </ProjectContext.Provider>
  );
};