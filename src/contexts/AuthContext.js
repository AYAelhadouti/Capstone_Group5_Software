// src/contexts/AuthContext.js 
import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import databaseService from '../services/database/DatabaseService';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth doit être utilisé dans AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [dbStatus, setDbStatus] = useState({ initialized: false });

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      console.log(' Initialisation de l\'application...');
      
      const status = await databaseService.checkDatabaseStatus();
      setDbStatus(status);
      console.log('État DB:', status);
      
      const savedUser = await AsyncStorage.getItem('@smartcrochet_user');
      if (savedUser) {
        const user = JSON.parse(savedUser);
        setCurrentUser(user);
        console.log('Utilisateur chargé:', user.email);
      }
      
    } catch (error) {
      console.error('Erreur initialisation:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (email, password, name) => {
    console.log('Tentative d\'inscription:', { email, name });
    
    try {
      const dbResult = await databaseService.createUser(email, password, name);
      
      console.log('Résultat DB:', dbResult);
      
      if (!dbResult.success) {
        return { success: false, message: dbResult.message };
      }
      
      const user = {
        id: dbResult.userId,
        email,
        name,
        createdAt: new Date().toISOString()
      };
      
      await AsyncStorage.setItem('@smartcrochet_user', JSON.stringify(user));
      setCurrentUser(user);
      
      console.log('Utilisateur créé:', user);
      
      return {
        success: true,
        message: 'Compte créé avec succès!',
        user
      };
      
    } catch (error) {
      console.error('Erreur inscription:', error);
      return { success: false, message: 'Erreur création compte: ' + error.message };
    }
  };

  const login = async (email, password) => {
    console.log('Tentative de connexion:', { email });
    
    try {
      const dbResult = await databaseService.getUserByEmail(email);
      
      console.log('Résultat recherche:', dbResult);
      
      if (!dbResult.success) {
        return { success: false, message: dbResult.message };
      }
      
      if (dbResult.user.password !== password) {
        return { success: false, message: 'Mot de passe incorrect' };
      }
      
      const user = {
        id: dbResult.user.id,
        email: dbResult.user.email,
        name: dbResult.user.name,
        createdAt: dbResult.user.created_at
      };
      
      await AsyncStorage.setItem('@smartcrochet_user', JSON.stringify(user));
      setCurrentUser(user);
      
      console.log(' Connexion réussie:', user);
      
      return {
        success: true,
        message: 'Connexion réussie!',
        user
      };
      
    } catch (error) {
      console.error('Erreur connexion:', error);
      return { success: false, message: 'Erreur connexion: ' + error.message };
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem('@smartcrochet_user');
      setCurrentUser(null);
      return { success: true, message: 'Déconnexion réussie' };
    } catch (error) {
      return { success: false, message: 'Erreur déconnexion' };
    }
  };

  const value = {
    currentUser,
    isLoading,
    dbStatus,
    register,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};