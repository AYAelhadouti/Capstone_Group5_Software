import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, getRedirectUrl } from '../lib/supabase';
import { AppState, Platform } from 'react-native';
import * as Linking from 'expo-linking';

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
  const [needsVerification, setNeedsVerification] = useState(false);
  const [pendingEmail, setPendingEmail] = useState(null);
  const [pendingUserId, setPendingUserId] = useState(null);

  useEffect(() => {
    initializeApp();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session?.user?.email);
        
        if (session?.user) {
          // Check if email is verified (for OTP, this will be set after verification)
          if (session.user.email_confirmed_at) {
            const user = {
              id: session.user.id,
              email: session.user.email,
              name: session.user.user_metadata?.full_name || '',
              createdAt: session.user.created_at,
              isVerified: true
            };
            setCurrentUser(user);
            await AsyncStorage.setItem('@smartcrochet_user', JSON.stringify(user));
            setNeedsVerification(false);
            setPendingEmail(null);
            setPendingUserId(null);
          } else {
            // User exists but email not verified
            setNeedsVerification(true);
            setPendingEmail(session.user.email);
            setPendingUserId(session.user.id);
            setCurrentUser(null);
            await AsyncStorage.removeItem('@smartcrochet_user');
          }
        } else {
          setCurrentUser(null);
          await AsyncStorage.removeItem('@smartcrochet_user');
        }
      }
    );

    // Handle app state changes for session refresh
    const subscription2 = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        supabase.auth.startAutoRefresh();
      } else {
        supabase.auth.stopAutoRefresh();
      }
    });

    return () => {
      subscription.unsubscribe();
      subscription2.remove();
    };
  }, []);

  const initializeApp = async () => {
    try {
      console.log('Initialisation de l\'application...');
      
      // Handle deep link if app was opened from email (fallback)
      const initialUrl = await Linking.getInitialURL();
      if (initialUrl) {
        await handleAuthDeepLink(initialUrl);
      }
      
      // Check for existing session
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.user) {
        if (session.user.email_confirmed_at) {
          const user = {
            id: session.user.id,
            email: session.user.email,
            name: session.user.user_metadata?.full_name || '',
            createdAt: session.user.created_at,
            isVerified: true
          };
          setCurrentUser(user);
          console.log('Session chargée:', user.email);
        } else {
          setNeedsVerification(true);
          setPendingEmail(session.user.email);
          setPendingUserId(session.user.id);
          console.log('Email non vérifié:', session.user.email);
        }
      } else {
        // Check local storage as fallback
        const savedUser = await AsyncStorage.getItem('@smartcrochet_user');
        if (savedUser) {
          const user = JSON.parse(savedUser);
          setCurrentUser(user);
          console.log('Utilisateur chargé local:', user.email);
        }
      }
      
    } catch (error) {
      console.error('Erreur initialisation:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle deep links (fallback for OTP)
  const handleAuthDeepLink = async (url) => {
    try {
      console.log('Traitement du deep link:', url);
      
      // Vérifier si c'est un lien de confirmation (fallback)
      if (url.includes('access_token') || url.includes('token=')) {
        // Extraire le token
        const params = new URLSearchParams(url.split('#')[1] || url.split('?')[1]);
        const accessToken = params.get('access_token');
        const refreshToken = params.get('refresh_token');
        
        if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          });
          
          if (error) throw error;
        }
      }
    } catch (error) {
      console.error('Erreur traitement deep link:', error);
    }
  };

  // NOUVELLE MÉTHODE: Inscription avec OTP
  const registerWithOTP = async (email, password, name) => {
    console.log('Tentative d\'inscription avec OTP:', { email, name });
    
    try {
      // Utiliser signUp de Supabase qui enverra automatiquement un OTP
      const { data, error } = await supabase.auth.signUp({
        email: email.toLowerCase().trim(),
        password,
        options: {
          data: {
            full_name: name,
          },
          // Pas besoin de redirect URL pour OTP
        }
      });

      if (error) throw error;

      if (data.user) {
        // Vérifier si l'utilisateur existe déjà
        if (data.user.identities && data.user.identities.length === 0) {
          return { 
            success: false, 
            message: 'Cet email est déjà utilisé. Veuillez vous connecter.' 
          };
        }

        // L'OTP a été envoyé automatiquement par Supabase
        setNeedsVerification(true);
        setPendingEmail(data.user.email);
        setPendingUserId(data.user.id);
        
        return { 
          success: true, 
          requiresVerification: true,
          message: 'Inscription réussie! Un code de confirmation a été envoyé à votre email.',
          email: data.user.email,
          userId: data.user.id
        };
      }

      return {
        success: true,
        message: 'Compte créé avec succès!',
        user: data.user
      };
      
    } catch (error) {
      console.error('Erreur inscription:', error);
      
      if (error.message.includes('User already registered')) {
        return { success: false, message: 'Cet email est déjà enregistré' };
      }
      
      return { success: false, message: 'Erreur création compte: ' + error.message };
    }
  };

  // NOUVELLE MÉTHODE: Vérification OTP
  const verifyOTP = async (email, token) => {
    console.log('Vérification OTP pour:', email);
    
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: email.toLowerCase().trim(),
        token: token,
        type: 'signup'
      });

      if (error) throw error;

      if (data?.user) {
        const user = {
          id: data.user.id,
          email: data.user.email,
          name: data.user.user_metadata?.full_name || '',
          createdAt: data.user.created_at,
          isVerified: true
        };
        
        await AsyncStorage.setItem('@smartcrochet_user', JSON.stringify(user));
        setCurrentUser(user);
        setNeedsVerification(false);
        setPendingEmail(null);
        setPendingUserId(null);
        
        return { 
          success: true, 
          message: 'Email vérifié avec succès!',
          user 
        };
      }
      
      return { success: false, message: 'Erreur de vérification' };
      
    } catch (error) {
      console.error('Erreur vérification OTP:', error);
      
      if (error.message.includes('Token has expired')) {
        return { 
          success: false, 
          message: 'Le code a expiré. Demandez un nouveau code.',
          expired: true
        };
      }
      
      if (error.message.includes('Invalid token')) {
        return { 
          success: false, 
          message: 'Code invalide. Vérifiez le code et réessayez.' 
        };
      }
      
      return { 
        success: false, 
        message: 'Erreur lors de la vérification: ' + error.message 
      };
    }
  };

  // NOUVELLE MÉTHODE: Renvoyer OTP
  const resendOTP = async (email) => {
    console.log('Renvoi OTP pour:', email);
    
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.toLowerCase().trim(),
      });

      if (error) throw error;

      return {
        success: true,
        message: 'Un nouveau code vous a été envoyé par email.'
      };
    } catch (error) {
      console.error('Erreur renvoi OTP:', error);
      return {
        success: false,
        message: 'Erreur lors de l\'envoi du code: ' + error.message
      };
    }
  };

  // Méthode existante modifiée (connexion)
  const login = async (email, password) => {
    console.log('Tentative de connexion:', { email });
    
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.toLowerCase().trim(),
        password,
      });

      if (error) throw error;

      // Vérifier si l'email est vérifié (via OTP)
      if (!data.user.email_confirmed_at) {
        setNeedsVerification(true);
        setPendingEmail(data.user.email);
        setPendingUserId(data.user.id);
        
        // Déconnexion car email non vérifié
        await supabase.auth.signOut();
        
        return { 
          success: false, 
          requiresVerification: true,
          message: 'Veuillez vérifier votre email avant de vous connecter. Un code vous a été envoyé.',
          email: data.user.email
        };
      }

      const user = {
        id: data.user.id,
        email: data.user.email,
        name: data.user.user_metadata?.full_name || '',
        createdAt: data.user.created_at,
        isVerified: true
      };
      
      await AsyncStorage.setItem('@smartcrochet_user', JSON.stringify(user));
      setCurrentUser(user);
      setNeedsVerification(false);
      setPendingEmail(null);
      setPendingUserId(null);
      
      console.log('Connexion réussie:', user);
      
      return {
        success: true,
        message: 'Connexion réussie!',
        user
      };
      
    } catch (error) {
      console.error('Erreur connexion:', error);
      
      if (error.message.includes('Invalid login credentials')) {
        return { success: false, message: 'Email ou mot de passe incorrect' };
      }
      
      return { success: false, message: 'Erreur connexion: ' + error.message };
    }
  };

  // Méthode existante (déconnexion)
  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      
      await AsyncStorage.removeItem('@smartcrochet_user');
      setCurrentUser(null);
      setNeedsVerification(false);
      setPendingEmail(null);
      setPendingUserId(null);
      
      return { success: true, message: 'Déconnexion réussie' };
    } catch (error) {
      return { success: false, message: 'Erreur déconnexion' };
    }
  };

  // Méthode existante (renvoi email) - conservée pour compatibilité
  const resendVerificationEmail = async (email) => {
    // Rediriger vers la nouvelle méthode OTP
    return resendOTP(email);
  };

  // Méthode existante modifiée (vérification statut)
  const checkVerificationStatus = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.user && session.user.email_confirmed_at) {
        const user = {
          id: session.user.id,
          email: session.user.email,
          name: session.user.user_metadata?.full_name || '',
          createdAt: session.user.created_at,
          isVerified: true
        };
        setCurrentUser(user);
        setNeedsVerification(false);
        setPendingEmail(null);
        setPendingUserId(null);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Erreur vérification statut:', error);
      return false;
    }
  };

  // Méthode pour nettoyer l'état de vérification
  const clearVerificationState = () => {
    setNeedsVerification(false);
    setPendingEmail(null);
    setPendingUserId(null);
  };

  const value = {
    currentUser,
    isLoading,
    needsVerification,
    pendingEmail,
    pendingUserId,
    register: registerWithOTP, // Remplacé par la version OTP
    login,
    logout,
    verifyOTP, // Nouvelle méthode
    resendOTP, // Nouvelle méthode
    resendVerificationEmail, // Conservé pour compatibilité
    checkVerificationStatus,
    clearVerificationState,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};