import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView, Alert,
} from 'react-native';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { useRemoteRefresh, isFetchingFromCloud } from '../services/AutoBackup';
import { useProjects } from '../contexts/ProjectContext';
import PatternSection from '../components/PatternSection';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageToggle from '../components/LanguageToggle';
import { openCountingSession } from '../lib/openCountingSession';
import useStore from '../store/useStore';
import { Button, Card, LoadingState, ProgressBar, ScreenHeader } from '../components/DashboardUI';
import { colors, fontSize, spacing } from '../theme/tokens';

export default function SubprojectDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { t } = useLanguage();
  const activeSession = useStore((state) => state.activeSession);
  const { getSubprojectById, updateSubproject } = useProjects();

  const subprojectId = route.params?.subprojectId;

  const [subproject, setSubproject] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [patternRows, setPatternRows] = useState([]);

  const loadSubproject = async () => {
    setIsLoading(true);
    let waiting = false;
    try {
      if (!subprojectId) {
        Alert.alert('Error', 'Subproject ID missing');
        navigation.goBack();
        return;
      }
      const found = await getSubprojectById(subprojectId);
      if (found) {
        setSubproject(found);
        try { setPatternRows(JSON.parse(found.pattern_rows || '[]')); }
        catch { setPatternRows([]); }
      } else if (isFetchingFromCloud()) {
        waiting = true;
      } else {
        Alert.alert('Error', 'Subproject not found');
        navigation.goBack();
      }
    } catch (e) {
      Alert.alert('Error', 'Unable to load subproject');
    } finally {
      if (!waiting) setIsLoading(false);
    }
  };

  useEffect(() => { loadSubproject(); }, [subprojectId]);
  useFocusEffect(useCallback(() => { loadSubproject(); }, [subprojectId]));
  useRemoteRefresh(() => loadSubproject());

  const save = async (updates) => {
    if (!subproject) return;
    try {
      const result = await updateSubproject(subproject.id, updates);
      if (result?.success && result.subproject) setSubproject(result.subproject);
    } catch (e) {
      console.error('Update error:', e);
    }
  };

  const handleSavePatternRows = async (rows) => {
    setPatternRows(rows);
    await save({ patternRows: JSON.stringify(rows) });
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <LoadingState label="Loading..." />
      </SafeAreaView>
    );
  }

  if (!subproject) return null;

  const hasProgress = (subproject.stitches || 0) > 0 || (subproject.rows || 0) > 0;
  const targetStitches = subproject.target_stitches || 0;
  const progress = targetStitches > 0
    ? Math.min(100, Math.round(((subproject.stitches || 0) / targetStitches) * 100))
    : 0;

  return (
    <SafeAreaView style={styles.container}>

      <ScreenHeader title={subproject.name} right={<LanguageToggle />} />

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 110 }}>

        {!activeSession ? (
          <Button
            label="Start Session"
            icon="play-circle"
            style={styles.startSessionButton}
            onPress={async () => {
              const result = await openCountingSession(navigation, {
                type: 'subproject',
                id: subproject.id,
                projectId: subproject.project_id,
                name: subproject.name,
                stitches: subproject.stitches || 0,
                rows: subproject.rows || 0,
              });
              if (!result.success) {
                Alert.alert(t('error_title'), t('counter_start_session_error'));
              }
            }}
          />
        ) : null}

        {hasProgress && targetStitches > 0 && (
          <Card style={styles.progressCard}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressLabel}>Progress</Text>
              <Text style={styles.progressPercent}>{progress}%</Text>
            </View>
            <ProgressBar value={progress} height={8} />
            <Text style={styles.progressSub}>
              {subproject.stitches || 0} / {targetStitches} stitches
            </Text>
          </Card>
        )}

        <PatternSection
          patternRows={patternRows}
          onSaveRows={handleSavePatternRows}
        />

        {(hasProgress || subproject.description || subproject.notes) ? (
          <Card style={styles.card}>
            {hasProgress ? (
              <Text style={styles.cardTitle}>Progress</Text>
            ) : null}
            {subproject.description ? (
              <Text style={styles.cardDesc}>{subproject.description}</Text>
            ) : null}
            {hasProgress ? (
              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statNumber}>{subproject.stitches || 0}</Text>
                  <Text style={styles.statLabel}>Stitch</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statNumber}>{subproject.rows || 0}</Text>
                  <Text style={styles.statLabel}>Row</Text>
                </View>
              </View>
            ) : null}
            {subproject.notes ? (
              <View style={styles.notesSection}>
                <Text style={styles.notesLabel}>Notes</Text>
                <Text style={styles.notesText}>{subproject.notes}</Text>
              </View>
            ) : null}
          </Card>
        ) : null}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  startSessionButton: { marginBottom: spacing.xl },
  content: { flex: 1, padding: spacing.lg },
  progressCard: { marginBottom: spacing.lg },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  progressLabel: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  progressPercent: { fontSize: fontSize.body, fontWeight: 'bold', color: colors.primary },
  progressSub: { fontSize: fontSize.caption, color: colors.textFaint, marginTop: 6, textAlign: 'center' },
  card: { padding: spacing.xl, marginBottom: spacing.xl },
  cardTitle: { fontSize: 20, fontWeight: 'bold', color: colors.text, marginBottom: 6 },
  cardDesc: { fontSize: fontSize.body, color: colors.textMuted, marginBottom: spacing.lg },
  statsRow: {
    flexDirection: 'row', justifyContent: 'space-around',
    paddingTop: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border,
  },
  statBox: { alignItems: 'center' },
  statNumber: { fontSize: 26, fontWeight: 'bold', color: colors.primary },
  statLabel: { fontSize: 13, color: colors.textMuted, marginTop: spacing.xs },
  notesSection: { marginTop: spacing.lg, paddingTop: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border },
  notesLabel: { fontSize: 13, fontWeight: '600', color: colors.textMuted, marginBottom: 6 },
  notesText: { fontSize: fontSize.body, color: colors.text, lineHeight: 20 },
});
