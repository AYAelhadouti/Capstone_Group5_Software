import React from 'react';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { View, ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { ProjectProvider } from './src/contexts/ProjectContext';
import { LanguageProvider, useLanguage } from './src/contexts/LanguageContext';
import { PaperProvider } from 'react-native-paper';
import paperTheme from './src/theme/paperTheme';
import useStore from './src/store/useStore';
import { colors } from './src/theme/tokens';
import './src/lib/polyfills';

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
const navigationRef = createNavigationContainerRef();

const TAB_LABELS = {
  en: { Home: 'Home', Projects: 'Projects', Pattern: 'Pattern', Analytics: 'Stats', Profile: 'Profile' },
  fr: { Home: 'Accueil', Projects: 'Projets', Pattern: 'Modèles', Analytics: 'Stats', Profile: 'Profil' },
};

function LoadingScreen() {
  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color={colors.primary} />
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
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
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

function ActiveSessionBar({ routeName }) {
  const { t } = useLanguage();
  const activeSession = useStore((state) => state.activeSession);
  if (!activeSession || routeName === 'Counter') return null;

  const aboveTabs = routeName === 'Home' || routeName === 'Projects' || routeName === 'Analytics' || routeName === 'Profile';

  return (
    <TouchableOpacity
      style={[styles.sessionBar, aboveTabs && styles.sessionBarAboveTabs]}
      activeOpacity={0.85}
      onPress={() => {
        if (!navigationRef.isReady()) return;
        navigationRef.navigate('Counter', {
          type: activeSession.type,
          id: activeSession.id,
          name: activeSession.name,
          stitches: activeSession.stitches || 0,
          rows: activeSession.rows || 0,
          sessionId: activeSession.sessionId,
          ...(activeSession.projectId != null ? { projectId: activeSession.projectId } : {}),
        });
      }}
    >
      <View style={styles.sessionBarIcon}>
        <MaterialCommunityIcons name="play-circle" size={22} color={colors.onPrimary} />
      </View>
      <View style={styles.sessionBarText}>
        <Text style={styles.sessionBarTitle}>{t('session_bar_title')}</Text>
        <Text style={styles.sessionBarName} numberOfLines={1}>
          {activeSession.name || ''}
        </Text>
      </View>
      <Text style={styles.sessionBarReturn}>{t('session_bar_return')}</Text>
    </TouchableOpacity>
  );
}

function AppNavigation() {
  const { currentUser, isLoading } = useAuth();
  const [routeName, setRouteName] = React.useState(null);

  React.useEffect(() => {
    if (!currentUser) useStore.getState().clearActiveSession();
  }, [currentUser]);

  if (isLoading) return <LoadingScreen />;

  return (
    <NavigationContainer
      ref={navigationRef}
      onStateChange={() => {
        const route = navigationRef.getCurrentRoute();
        setRouteName(route?.name ?? null);
      }}
    >
      <View style={styles.navRoot}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          cardStyle: { backgroundColor: colors.surface },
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
            <Stack.Screen name="EditProject" component={EditProjectScreen} options={{ presentation: 'card' }} />
            <Stack.Screen name="ProjectDetail" component={ProjectDetailScreen} options={{ presentation: 'card' }} />
            <Stack.Screen name="CreateSubproject" component={CreateSubprojectScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="SubprojectDetail" component={SubprojectDetailScreen} options={{ presentation: 'card' }} />
            <Stack.Screen name="Counter" component={CounterScreen} options={{ presentation: 'card' }} />
            <Stack.Screen name="SessionHistory" component={SessionHistoryScreen} options={{ presentation: 'card' }} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          </>
        )}
      </Stack.Navigator>
      {currentUser ? <ActiveSessionBar routeName={routeName} /> : null}
      </View>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <PaperProvider theme={paperTheme}>
    <LanguageProvider>
      <AuthProvider>
        <ProjectProvider>
          <AppNavigation />
        </ProjectProvider>
      </AuthProvider>
    </LanguageProvider>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  navRoot: { flex: 1 },
  sessionBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 10,
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  sessionBarAboveTabs: { bottom: 76 },
  sessionBarIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionBarText: { flex: 1 },
  sessionBarTitle: { color: colors.onPrimary, fontSize: 12, fontWeight: '700', letterSpacing: 0.3 },
  sessionBarName: { color: colors.onPrimary, fontSize: 15, fontWeight: '700', marginTop: 1 },
  sessionBarReturn: { color: colors.onPrimary, fontSize: 13, fontWeight: '700' },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: colors.textMuted,
  },
});