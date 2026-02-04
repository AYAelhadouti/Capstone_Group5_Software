// src/contexts/ProjectContext.js
import React, { createContext, useState, useContext, useEffect } from 'react';
import { useAuth } from './AuthContext';
import databaseService from '../services/DatabaseService';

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
    if (currentUser && databaseService.isDbInitialized) {
      loadProjects();
    } else {
      setProjects([]);
      setIsLoading(false);
    }
  }, [currentUser]);

  const loadProjects = async () => {
    try {
      setIsLoading(true);
      if (currentUser) {
        const result = await databaseService.getUserProjects(currentUser.id);
        if (result.success) {
          setProjects(result.projects);
        }
      }
    } catch (error) {
      console.error('Erreur chargement projets:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const createProject = async (projectData) => {
    try {
      if (!currentUser) {
        return { success: false, message: 'Utilisateur non connecté' };
      }

      const result = await databaseService.createProject(currentUser.id, projectData);
      
      if (result.success) {
        await loadProjects();
        
        const projectResult = await databaseService.getProjectById(result.projectId);
        if (projectResult.success) {
          return { success: true, project: projectResult.project };
        }
      }
      
      return result;
    } catch (error) {
      console.error('Erreur création projet:', error);
      return { success: false, message: 'Erreur lors de la création du projet' };
    }
  };

  const updateProject = async (projectId, updates) => {
    try {
      const result = await databaseService.updateProject(projectId, updates);
      
      if (result.success) {
        await loadProjects();
        
        if (selectedProject && selectedProject.id === projectId) {
          const projectResult = await databaseService.getProjectById(projectId);
          if (projectResult.success) {
            setSelectedProject(projectResult.project);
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
      const result = await databaseService.getProjectById(projectId);
      return result.success ? result.project : null;
    }
  };

  return (
    <ProjectContext.Provider value={value}>
      {children}
    </ProjectContext.Provider>
  );
};