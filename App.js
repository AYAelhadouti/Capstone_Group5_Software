import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { View, ActivityIndicator, StyleSheet, Text } from 'react-native';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { ProjectProvider } from './src/contexts/ProjectContext';
import { LanguageProvider, useLanguage } from './src/contexts/LanguageContext';
import './src/lib/polyfills';

// Screen imports
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import OTPVerificationScreen from './src/screens/OTPVerificationScreen';
import HomeScreen from './src/screens/HomeScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ProjectsScreen from './src/screens/ProjectsScreen';
import AnalyticsScreen from './src/screens/AnalyticsScreen';
import CreateProjectScreen from './src/screens/CreateProjectScreen';
import EditProjectScreen from './src/screens/EditProjectScreen';
import ProjectDetailScreen from './src/screens/ProjectDetailScreen';
import CreateSubprojectScreen from './src/screens/Createsubprojectscreen';
import SubprojectDetailScreen from './src/screens/Subprojectdetailscreen';
import CounterScreen from './src/screens/CounterScreen';
import SessionHistoryScreen from './src/screens/SessionHistoryScreen';
import ForgotPasswordScreen from './src/screens/Forgotpasswordscreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const TAB_LABELS = {
  en: { Home: 'Home', Projects: 'Projects', Pattern: 'Pattern', Analytics: 'Stats', Profile: 'Profile' },
  fr: { Home: 'Accueil', Projects: 'Projets', Pattern: 'Modèles', Analytics: 'Stats', Profile: 'Profil' },
};

function LoadingScreen() {
  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#dc267f" />
      <Text style={styles.loadingText}>Loading...</Text>
    </View>
  );
}

function MainTabs() {
  const { language } = useLanguage();
  const labels = TAB_LABELS[language] || TAB_LABELS.en;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          let iconName;
          if (route.name === 'Home') iconName = 'home';
          else if (route.name === 'Projects') iconName = 'folder-multiple';
          else if (route.name === 'Analytics') iconName = 'chart-line';
          else if (route.name === 'Profile') iconName = 'account';
          return <MaterialCommunityIcons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#dc267f',
        tabBarInactiveTintColor: '#999',
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopColor: '#eee',
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarLabel: labels.Home }} />
      <Tab.Screen name="Projects" component={ProjectsScreen} options={{ tabBarLabel: labels.Projects }} />
      <Tab.Screen name="Analytics" component={AnalyticsScreen} options={{ tabBarLabel: labels.Analytics }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarLabel: labels.Profile }} />
    </Tab.Navigator>
  );
}

function AppNavigation() {
  const { currentUser, isLoading } = useAuth();

  if (isLoading) return <LoadingScreen />;

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          cardStyle: { backgroundColor: '#fff' },
        }}
      >
        {!currentUser ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
            <Stack.Screen name="OTPVerification" component={OTPVerificationScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="Main" component={MainTabs} options={{ gestureEnabled: false }} />
            <Stack.Screen name="CreateProject" component={CreateProjectScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="EditProject" component={EditProjectScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="ProjectDetail" component={ProjectDetailScreen} options={{ presentation: 'card' }} />
            <Stack.Screen name="CreateSubproject" component={CreateSubprojectScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="SubprojectDetail" component={SubprojectDetailScreen} options={{ presentation: 'card' }} />
            <Stack.Screen name="Counter" component={CounterScreen} options={{ presentation: 'card' }} />
            <Stack.Screen name="SessionHistory" component={SessionHistoryScreen} options={{ presentation: 'card' }} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <ProjectProvider>
          <AppNavigation />
        </ProjectProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
});