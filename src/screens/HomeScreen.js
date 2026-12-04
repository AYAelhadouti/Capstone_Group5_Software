import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, StatusBar,
  TouchableOpacity, ScrollView,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { useProjects } from '../contexts/ProjectContext';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageToggle from '../components/LanguageToggle';
import { colors, fontSize, radius, spacing } from '../theme/tokens';

export default function HomeScreen({ navigation }) {
  const { currentUser } = useAuth();
  const { projects, loadProjects } = useProjects();
  const { t } = useLanguage();
  const [recentProjects, setRecentProjects] = useState([]);

  useEffect(() => {
    if (currentUser) loadProjects();
  }, [currentUser]);

  useEffect(() => {
    const sorted = [...projects].sort((a, b) => {
      const dateA = new Date(a.updated_at || a.created_at || 0);
      const dateB = new Date(b.updated_at || b.created_at || 0);
      return dateB - dateA;
    });
    setRecentProjects(sorted.slice(0, 3));
  }, [projects]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return colors.success;
      case 'in_progress': return colors.info;
      case 'paused': return colors.warning;
      default: return colors.textFaint;
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'completed': return t('home_status_completed');
      case 'in_progress': return t('home_status_in_progress');
      case 'paused': return t('home_status_paused');
      default: return t('home_status_in_progress');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.primary} />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t('home_title')}</Text>
          <View style={styles.headerRight}>
            <LanguageToggle dark style={styles.langToggle} />
            {currentUser && (
              <TouchableOpacity style={styles.profileButton} onPress={() => navigation.navigate('Profile')}>
                <MaterialCommunityIcons name="account" size={24} color={colors.onPrimary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={styles.content}>
          {currentUser ? (
            <>
              <Text style={styles.welcome}>{t('home_hello')}, {currentUser.name}!</Text>

              {recentProjects.length > 0 ? (
                <View style={styles.recentSection}>
                  <TouchableOpacity style={styles.recentHeader} onPress={() => navigation.navigate('Projects')} activeOpacity={0.8}>
                    <View style={styles.recentTitleRow}>
                      <MaterialCommunityIcons name="history" size={22} color={colors.primary} />
                      <Text style={styles.recentTitle}>{t('home_recent_projects')}</Text>
                    </View>
                    <View style={styles.goToButton}>
                      <Text style={styles.goToButtonText}>{t('home_view_all')}</Text>
                      <MaterialCommunityIcons name="chevron-right" size={18} color={colors.onPrimary} />
                    </View>
                  </TouchableOpacity>

                  <View style={styles.projectList}>
                    {recentProjects.map((project) => (
                      <TouchableOpacity
                        key={project.id}
                        style={styles.projectCard}
                        onPress={() => navigation.navigate('ProjectDetail', { projectId: project.id })}
                        activeOpacity={0.7}
                      >
                        <View style={styles.projectCardLeft}>
                          <View style={styles.projectIconBg}>
                            <MaterialCommunityIcons name="folder" size={20} color={colors.primary} />
                          </View>
                          <View style={styles.projectInfo}>
                            <Text style={styles.projectName} numberOfLines={1}>
                              {project.name || 'Unnamed Project'}
                            </Text>
                            <View style={styles.projectMeta}>
                              <View style={[styles.statusDot, { backgroundColor: getStatusColor(project.status) }]} />
                              <Text style={styles.projectStatus}>{getStatusLabel(project.status)}</Text>
                            </View>
                          </View>
                        </View>
                        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.borderStrong} />
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ) : null}

              <View style={styles.quickActions}>
                <TouchableOpacity style={styles.actionButton} onPress={() => navigation.navigate('CreateProject')}>
                  <MaterialCommunityIcons name="folder-plus" size={32} color={colors.primary} />
                  <Text style={styles.actionText}>{t('home_new_project')}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionButton} onPress={() => navigation.navigate('Profile')}>
                  <MaterialCommunityIcons name="account" size={32} color={colors.primary} />
                  <Text style={styles.actionText}>{t('home_my_profile')}</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <View style={styles.notLoggedIn}>
              <Text style={styles.notLoggedInTitle}>{t('home_not_logged_title')}</Text>
              <Text style={styles.notLoggedInText}>{t('home_not_logged_text')}</Text>
              <TouchableOpacity style={styles.loginButton} onPress={() => navigation.navigate('Login')}>
                <Text style={styles.loginButtonText}>{t('home_sign_in')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.registerButton} onPress={() => navigation.navigate('Register')}>
                <Text style={styles.registerButtonText}>{t('home_create_account')}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surfaceAlt },
  scrollContent: { flexGrow: 1 },
  header: {
    backgroundColor: colors.primary, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.xl, paddingVertical: spacing.lg,
  },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: colors.onPrimary },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  langToggle: { marginRight: spacing.xs },
  profileButton: { padding: spacing.sm },
  content: { flex: 1, padding: spacing.xl },
  welcome: { fontSize: 24, fontWeight: 'bold', color: colors.text, marginBottom: spacing.xl },
  quickActions: { flexDirection: 'row', justifyContent: 'space-around', flexWrap: 'wrap', marginBottom: 25, gap: spacing.lg },
  actionButton: {
    alignItems: 'center', backgroundColor: colors.surface, padding: spacing.xl, borderRadius: radius.md, minWidth: 100,
    shadowColor: colors.text, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2,
    flex: 1, marginHorizontal: spacing.xs,
  },
  actionText: { marginTop: spacing.sm, fontSize: fontSize.body, color: colors.text, fontWeight: '500' },
  recentSection: { marginBottom: 30 },
  recentHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  recentTitleRow: { flexDirection: 'row', alignItems: 'center' },
  recentTitle: { fontSize: fontSize.title, fontWeight: '600', color: colors.text, marginLeft: 6 },
  goToButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: 20 },
  goToButtonText: { color: colors.onPrimary, fontSize: 13, fontWeight: '600' },
  projectList: { gap: 10 },
  projectCard: {
    backgroundColor: colors.surface, borderRadius: radius.md, padding: 14, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between',
    shadowColor: colors.text, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 4, elevation: 2, marginBottom: spacing.sm,
  },
  projectCardLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  projectIconBg: { width: 40, height: 40, borderRadius: 10, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  projectInfo: { flex: 1 },
  projectName: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: spacing.xs },
  projectMeta: { flexDirection: 'row', alignItems: 'center' },
  statusDot: { width: 7, height: 7, borderRadius: 4, marginRight: 5 },
  projectStatus: { fontSize: fontSize.caption, color: colors.textFaint },
  notLoggedIn: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 60 },
  notLoggedInTitle: { fontSize: 32, fontWeight: 'bold', color: colors.text, marginTop: spacing.xl, marginBottom: spacing.lg },
  notLoggedInText: { fontSize: fontSize.bodyLg, color: colors.textMuted, textAlign: 'center', marginBottom: 30, paddingHorizontal: spacing.xl, lineHeight: 24 },
  loginButton: { backgroundColor: colors.primary, paddingHorizontal: 32, paddingVertical: spacing.lg, borderRadius: radius.md, marginBottom: spacing.lg, width: '80%', alignItems: 'center' },
  loginButtonText: { color: colors.onPrimary, fontSize: fontSize.title, fontWeight: 'bold' },
  registerButton: { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.primary, paddingHorizontal: 32, paddingVertical: spacing.lg, borderRadius: radius.md, width: '80%', alignItems: 'center' },
  registerButtonText: { color: colors.primary, fontSize: fontSize.title, fontWeight: 'bold' },
});
