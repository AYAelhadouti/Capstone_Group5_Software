import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, Alert, Animated } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import { useProjects } from '../contexts/ProjectContext';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageToggle from '../components/LanguageToggle';
import { Button, Card, EmptyState, LoadingState, ScreenHeader, SectionTitle } from '../components/DashboardUI';
import { formatDateEastern } from '../lib/easternTime';
import { colors, fontSize, radius, spacing } from '../theme/tokens';

const ProjectItem = ({ item, onPress, onDelete, t, language }) => {
  const navigation = useNavigation();
  const swipeableRef = useRef(null);

  const confirmDelete = () =>
    Alert.alert(t('projects_delete_title'), `${t('projects_delete_msg')} "${item.name}" ?`, [
      { text: t('projects_delete_cancel'), style: 'cancel' },
      { text: t('projects_delete_confirm'), style: 'destructive', onPress: () => onDelete(item.id) },
    ]);

  const openOptions = () =>
    Alert.alert(t('projects_options'), `${t('projects_options_msg')} "${item.name}" ?`, [
      { text: t('projects_delete_cancel'), style: 'cancel' },
      { text: t('projects_delete_confirm'), style: 'destructive', onPress: () => onDelete(item.id) },
      { text: t('projects_edit'), onPress: () => navigation.navigate('EditProject', { projectId: item.id }) },
    ]);

  const renderRightActions = (progress, dragX) => {
    const scale = dragX.interpolate({ inputRange: [-100, 0], outputRange: [1, 0], extrapolate: 'clamp' });
    return (
      <TouchableOpacity
        style={styles.deleteAction}
        onPress={() => {
          swipeableRef.current?.close();
          confirmDelete();
        }}
      >
        <Animated.View style={{ transform: [{ scale }] }}>
          <MaterialCommunityIcons name="trash-can" size={24} color={colors.onPrimary} />
        </Animated.View>
      </TouchableOpacity>
    );
  };

  const isActive = item.status === 'active';
  const createdAt = item.created_at || item.createdAt;

  return (
    <Swipeable ref={swipeableRef} renderRightActions={renderRightActions} rightThreshold={40}>
      <Card style={styles.projectCard}>
        <TouchableOpacity onPress={onPress} onLongPress={openOptions}>
          <View style={styles.projectHeader}>
            <MaterialCommunityIcons name="folder" size={24} color={colors.primary} />
            <Text style={styles.projectName} numberOfLines={1}>{item.name}</Text>
            <View style={[styles.statusBadge, { backgroundColor: isActive ? colors.success : colors.warning }]}>
              <Text style={styles.statusText}>{isActive ? t('projects_status_active') : t('projects_status_done')}</Text>
            </View>
          </View>
          {item.description ? <Text style={styles.projectDescription} numberOfLines={2}>{item.description}</Text> : null}
          <View style={styles.projectStats}>
            <View style={styles.statItem}>
              <MaterialCommunityIcons name="calendar" size={16} color={colors.textMuted} />
              <Text style={styles.statText}>
                {createdAt ? formatDateEastern(createdAt, language) || 'N/A' : 'N/A'}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
      </Card>
    </Swipeable>
  );
};

export default function ProjectsScreen() {
  const navigation = useNavigation();
  const { projects, isLoading, deleteProject } = useProjects();
  const { t, language } = useLanguage();
  const [statusFilter, setStatusFilter] = useState('all');

  const filteredProjects = projects.filter((project) => {
    if (statusFilter === 'active') return project.status === 'active';
    if (statusFilter === 'completed') return project.status !== 'active';
    return true;
  });

  const openFilter = () => {
    Alert.alert(t('projects_filter_title'), null, [
      { text: t('projects_filter_all'), onPress: () => setStatusFilter('all') },
      { text: t('projects_status_active'), onPress: () => setStatusFilter('active') },
      { text: t('projects_status_done'), onPress: () => setStatusFilter('completed') },
      { text: t('projects_delete_cancel'), style: 'cancel' },
    ]);
  };

  const handleDeleteProject = async (projectId) => {
    try {
      const result = await deleteProject(projectId);
      if (result.success) Alert.alert('✓', 'Project deleted successfully!');
      else Alert.alert('Error', result.message || 'Unable to delete the project');
    } catch {
      Alert.alert('Error', 'An error occurred during deletion');
    }
  };

  const openProject = (item) =>
    navigation.navigate('ProjectDetail', {
      projectId: item.id,
      projectName: item.name,
      description: item.description,
      status: item.status,
    });

  const goToCreate = () => navigation.navigate('CreateProject');

  const renderEmpty = () => {
    const noProjectsAtAll = projects.length === 0;
    return (
      <EmptyState
        icon="folder-open"
        title={noProjectsAtAll ? t('projects_no_projects') : t('projects_filter_empty')}
        text={noProjectsAtAll ? t('projects_create_first') : t('projects_filter_empty_hint')}
        action={noProjectsAtAll ? <Button label={t('projects_new')} icon="plus" onPress={goToCreate} /> : null}
      />
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader
        title={t('projects_title')}
        right={
          <>
            <LanguageToggle style={{ marginRight: spacing.sm }} />
            <TouchableOpacity style={styles.addButton} onPress={goToCreate}>
              <MaterialCommunityIcons name="plus" size={24} color={colors.onPrimary} />
            </TouchableOpacity>
          </>
        }
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.section}>
          <SectionTitle
            title={`${t('projects_title')} (${filteredProjects.length})`}
            right={
              <TouchableOpacity style={styles.filterButton} onPress={openFilter}>
                <MaterialCommunityIcons
                  name={statusFilter === 'all' ? 'filter-outline' : 'filter'}
                  size={20}
                  color={colors.primary}
                />
              </TouchableOpacity>
            }
          />

          {isLoading ? (
            <LoadingState label={t('projects_loading')} />
          ) : filteredProjects.length === 0 ? (
            renderEmpty()
          ) : (
            <View style={styles.listContainer}>
              {filteredProjects.map((item) => (
                <ProjectItem
                  key={String(item.id)}
                  item={item}
                  t={t}
                  language={language}
                  onPress={() => openProject(item)}
                  onDelete={handleDeleteProject}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing.xxl },
  addButton: {
    backgroundColor: colors.primary,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  section: { marginBottom: spacing.xxl },
  filterButton: { padding: spacing.sm },
  listContainer: { paddingBottom: spacing.sm },
  projectCard: { marginBottom: spacing.md },
  projectHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  projectName: { flex: 1, fontSize: fontSize.title, fontWeight: '700', color: colors.text, marginLeft: spacing.md },
  statusBadge: { paddingHorizontal: 10, paddingVertical: spacing.xs, borderRadius: radius.md },
  statusText: { color: colors.onPrimary, fontSize: fontSize.caption, fontWeight: '600' },
  projectDescription: { fontSize: fontSize.body, color: colors.textMuted, lineHeight: 20, marginBottom: spacing.md },
  projectStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  statItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statText: { fontSize: fontSize.caption, color: colors.textMuted },
  deleteAction: {
    backgroundColor: colors.danger,
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    borderRadius: radius.md,
    marginLeft: spacing.sm,
  },
});
