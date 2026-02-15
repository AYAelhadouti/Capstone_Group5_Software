// AppNavigator.js - Version finale corrigée

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import OTPVerificationScreen from '../screens/OTPVerificationScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import MainTabNavigator from './MainTabNavigator';
import OnboardingScreen from '../screens/OnboardingScreen';
import ProjectDetailsScreen from '../screens/ProjectDetailsScreen';
import EditProjectScreen from '../screens/EditProjectScreen';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    <Stack.Navigator
      // CORRECTION: Changé de "Splash" à "Login" car l'écran Splash n'existe pas
      initialRouteName="Login"
      screenOptions={{
        headerStyle: {
          backgroundColor: '#fff',
        },
        headerTintColor: '#333',
        headerTitleStyle: {
          fontWeight: '600',
        },
        // Animation par défaut pour tous les écrans
        animation: 'slide_from_right',
      }}
    >
      {/* Écrans d'authentification */}
      <Stack.Screen 
        name="Login" 
        component={LoginScreen} 
        options={{ headerShown: false }}
      />
      
      <Stack.Screen 
        name="Register" 
        component={RegisterScreen} 
        options={{ headerShown: false }}
      />
      
      {/* Écran de vérification OTP */}
      <Stack.Screen 
        name="OTPVerification" 
        component={OTPVerificationScreen} 
        options={{ 
          headerShown: false,
          // Animation différente pour l'OTP (meilleure UX)
          animation: 'slide_from_bottom',
        }}
      />
      
      <Stack.Screen 
        name="ForgotPassword" 
        component={ForgotPasswordScreen} 
        options={{ 
          title: 'Mot de passe oublié',
          headerBackTitle: 'Retour',
          headerBackVisible: true,
        }}
      />
      
      {/* Écran d'onboarding (après première connexion) */}
      <Stack.Screen 
        name="Onboarding" 
        component={OnboardingScreen} 
        options={{ 
          headerShown: false,
          // Empêcher de revenir en arrière pendant l'onboarding
          gestureEnabled: false,
        }}
      />
      
      {/* Navigation principale (après authentification) */}
      <Stack.Screen 
        name="Main" 
        component={MainTabNavigator} 
        options={{ 
          headerShown: false,
          // Empêcher de revenir à l'écran de login
          gestureEnabled: false,
        }}
      />
      
      {/* Écrans de projet */}
      <Stack.Screen 
        name="ProjectDetails" 
        component={ProjectDetailsScreen} 
        options={{ 
          title: 'Détails du projet',
          headerBackTitle: 'Retour',
          headerBackVisible: true,
        }}
      />
      
      <Stack.Screen 
        name="EditProject" 
        component={EditProjectScreen} 
        options={{ 
          title: 'Modifier le projet',
          headerBackTitle: 'Annuler',
          presentation: 'modal',
          animation: 'slide_from_bottom',
        }}
      />
      
    </Stack.Navigator>
  );
}