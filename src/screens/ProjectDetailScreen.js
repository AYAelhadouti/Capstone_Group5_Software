import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, ActivityIndicator, Alert,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { useRemoteRefresh, isFetchingFromCloud } from '../services/AutoBackup';
import { useProjects } from '../contexts/ProjectContext';
import PatternSection from '../components/PatternSection';
import { useLanguage } from '../contexts/LanguageContext';
import { formatDateEastern } from '../lib/easternTime';
import { openCountingSession } from '../lib/openCountingSession';
import useStore from '../store/useStore';
import { Button, Card, EmptyState, LoadingState, ProgressBar, ScreenHeader, SectionTitle } from '../components/DashboardUI';
import { colors, fontSize, spacing } from '../theme/tokens';

export default function ProjectDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { t, language } = useLanguage();
  const activeSession = useStore((state) => state.activeSession);
  const { getProjectById, updateProject, getSubprojects, deleteSubproject } = useProjects();

  const [project, setProject] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const [subprojects, setSubprojects] = useState([]);
  const [subprojectsLoading, setSubprojectsLoading] = useState(false);

  const [patternRows, setPatternRows] = useState([]);

  const projectId = route.params?.project?.id || route.params?.projectId;

  const loadProject = async () => {
    setIsLoading(true);
    let waiting = false;
    try {
      if (!projectId) { Alert.alert('Error', 'Project ID missing'); navigation.goBack(); return; }
      const found = await getProjectById(projectId);
      if (found) {
        setProject(found);
        try { setPatternRows(JSON.parse(found.pattern_rows || '[]')); }
        catch { setPatternRows([]); }
      } else if (isFetchingFromCloud()) {
        waiting = true;
      } else {
        Alert.alert('Error', 'Project not found'); navigation.goBack();
      }
    } catch (e) {
      Alert.alert('Error', 'Unable to load project');
    } finally {
      if (!waiting) setIsLoading(false);
    }
  };

  const loadSubprojects = async () => {
    if (!projectId) return;
    setSubprojectsLoading(true);
    try {
      const result = await getSubprojects(projectId);
      if (result.success) setSubprojects(result.subprojects || []);
    } catch (e) { console.error(e); }
    finally { setSubprojectsLoading(false); }
  };

  useEffect(() => { loadProject(); }, [projectId]);
  useFocusEffect(useCallback(() => { loadProject(); loadSubprojects(); }, [projectId]));
  useRemoteRefresh(() => { loadProject(); loadSubprojects(); });

  const handleSavePatternRows = async (rows) => {
    setPatternRows(rows);
    if (project) {
      await updateProject(project.id, { patternRows: JSON.stringify(rows) });
    }
  };

  const handleSavePatternUrl = async (url) => {
    if (!project) return;
    await updateProject(project.id, { patternUrl: url });
    setProject((prev) => (prev ? { ...prev, pattern_url: url } : prev));
  };

  const handleDeleteSubproject = (sub) => {
    Alert.alert('Delete Part', `Delete "${sub.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          const result = await deleteSubproject(sub.id);
          if (result.success) setSubprojects(prev => prev.filter(s => s.id !== sub.id));
          else Alert.alert('Error', result.message || 'Could not delete.');
        }
      }
    ]);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <LoadingState label="Loading project..." />
      </SafeAreaView>
    );
  }

  if (!project) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <MaterialCommunityIcons name="alert-circle" size={60} color={colors.warning} />
          <Text style={styles.errorText}>Project not found</Text>
          <Button label="Back" onPress={() => navigation.goBack()} />
        </View>
      </SafeAreaView>
    );
  }

  const parentHasProgress = (project.stitches || 0) > 0 || (project.rows || 0) > 0;
  const createdLabel = project.created_at
    ? formatDateEastern(project.created_at, language) || 'N/A'
    : 'N/A';

  return (
    <SafeAreaView style={styles.container}>

      <ScreenHeader
        title={project.name || 'Project name'}
        right={
          <TouchableOpacity style={styles.iconButton}
            onPress={() => navigation.navigate('EditProject', { projectId: project.id, projectData: project })}>
            <MaterialCommunityIcons name="pencil" size={22} color={colors.primary} />
          </TouchableOpacity>
        }
      />

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 110 }}>

        {!activeSession ? (
          <Button
            label="Start Session"
            icon="play-circle"
            style={styles.actionButton}
            onPress={async () => {
              const result = await openCountingSession(navigation, {
                type: 'project',
                id: project.id,
                name: project.name,
                stitches: project.stitches || 0,
                rows: project.rows || 0,
              });
              if (!result.success) {
                Alert.alert(t('error_title'), t('counter_start_session_error'));
              }
            }}
          />
        ) : null}

        <Button
          variant="secondary"
          label={t('session_history_button')}
          icon="history"
          style={styles.actionButton}
          onPress={() =>
            navigation.navigate('SessionHistory', {
              projectId: project.id,
              projectName: project.name,
            })
          }
        />

        <PatternSection
          patternRows={patternRows}
          onSaveRows={handleSavePatternRows}
          patternUrl={project.pattern_url || ''}
          onSavePatternUrl={handleSavePatternUrl}
        />

        <View style={styles.section}>
          <SectionTitle
            title={`Parts${subprojects.length > 0 ? ` (${subprojects.length})` : ''}`}
            right={
              <TouchableOpacity
                style={styles.addPartButton}
                onPress={() => navigation.navigate('CreateSubproject', { projectId: project.id, projectName: project.name })}>
                <MaterialCommunityIcons name="plus" size={16} color={colors.onPrimary} />
                <Text style={styles.addPartButtonText}>Add Part</Text>
              </TouchableOpacity>
            }
          />

          {subprojectsLoading ? (
            <ActivityIndicator color={colors.primary} style={{ marginVertical: spacing.lg }} />
          ) : subprojects.length === 0 ? (
            <EmptyState
              icon="puzzle-outline"
              title="No parts yet"
              text="Break your project into parts, e.g. Arms, Head, Body..."
            />
          ) : (
            subprojects.map(sub => {
              const subHasProgress = (sub.stitches || 0) > 0 || (sub.rows || 0) > 0;
              const subProgress = sub.target_stitches > 0
                ? Math.min(100, Math.round(((sub.stitches || 0) / sub.target_stitches) * 100)) : null;
              return (
                <TouchableOpacity
                  key={sub.id}
                  onPress={() => navigation.navigate('SubprojectDetail', { subprojectId: sub.id })}>
                  <Card style={styles.subprojectCard}>
                  <View style={styles.subprojectCardLeft}>
                    <MaterialCommunityIcons name="puzzle" size={22} color={colors.primary} />
                    <View style={styles.subprojectInfo}>
                      <Text style={styles.subprojectName}>{sub.name}</Text>
                      {subHasProgress ? (
                        <Text style={styles.subprojectStats}>
                          stitch {sub.stitches || 0}, row {sub.rows || 0}{subProgress !== null ? ` · ${subProgress}%` : ''}
                        </Text>
                      ) : null}
                      {subHasProgress && subProgress !== null && (
                        <View style={styles.miniProgress}>
                          <ProgressBar value={subProgress} height={4} />
                        </View>
                      )}
                    </View>
                  </View>
                  <View style={styles.subprojectCardRight}>
                    <TouchableOpacity
                      style={styles.deleteSubBtn}
                      onPress={() => handleDeleteSubproject(sub)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                      <MaterialCommunityIcons name="trash-can-outline" size={18} color={colors.danger} />
                    </TouchableOpacity>
                    <MaterialCommunityIcons name="chevron-right" size={22} color={colors.borderStrong} />
                  </View>
                  </Card>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        <Card style={styles.descriptionCard}>
          {project.description ? (
            <View style={styles.descriptionSection}>
              <Text style={styles.cardSectionTitle}>Description</Text>
              <Text style={styles.description}>{project.description}</Text>
            </View>
          ) : null}
          <Text style={styles.createdNote}>Created {createdLabel}</Text>
          {parentHasProgress ? (
            <View style={styles.projectStatsSection}>
              <Text style={styles.cardSectionTitle}>Progress</Text>
              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statNumber}>{project.stitches || 0}</Text>
                  <Text style={styles.statLabel}>Stitch</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statNumber}>{project.rows || 0}</Text>
                  <Text style={styles.statLabel}>Row</Text>
                </View>
              </View>
            </View>
          ) : null}
        </Card>

        {project.notes?.trim() ? (
          <View style={styles.section}>
            <SectionTitle title="Notes" />
            <Card>
              <Text style={styles.notesText}>{project.notes}</Text>
            </Card>
          </View>
        ) : null}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  actionButton: { marginBottom: spacing.xl },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  errorText: { fontSize: 20, color: colors.warning, marginTop: spacing.lg, marginBottom: spacing.xxl },
  iconButton: { padding: spacing.sm },
  content: { flex: 1, padding: spacing.lg },
  section: { marginBottom: spacing.xl },
  addPartButton: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    backgroundColor: colors.primary, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: 20,
  },
  addPartButtonText: { color: colors.onPrimary, fontSize: 13, fontWeight: '600' },
  subprojectCard: {
    padding: 14, marginBottom: spacing.md,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  subprojectCardLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  subprojectInfo: { marginLeft: spacing.md, flex: 1 },
  subprojectName: { fontSize: 15, fontWeight: '600', color: colors.text },
  subprojectStats: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },
  miniProgress: { marginTop: 6 },
  subprojectCardRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  deleteSubBtn: { padding: spacing.xs },
  descriptionCard: { padding: spacing.xl, marginBottom: spacing.xl },
  descriptionSection: { marginBottom: spacing.lg },
  cardSectionTitle: { fontSize: fontSize.bodyLg, fontWeight: '600', color: colors.text, marginBottom: spacing.md },
  description: { fontSize: fontSize.body, color: colors.textMuted, lineHeight: 20 },
  createdNote: { fontSize: fontSize.body, color: colors.textMuted },
  projectStatsSection: { marginTop: spacing.xl, paddingTop: spacing.xl, borderTopWidth: 1, borderTopColor: colors.border },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  statBox: { alignItems: 'center' },
  statNumber: { fontSize: 28, fontWeight: 'bold', color: colors.primary },
  statLabel: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs },
  notesText: { fontSize: fontSize.body, color: colors.text, lineHeight: 20 },
});
