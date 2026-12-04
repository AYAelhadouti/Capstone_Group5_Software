import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import useEventStore from '../analytics/eventStore';
import { useRemoteRefresh } from '../services/AutoBackup';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageToggle from '../components/LanguageToggle';
import databaseService from '../services/database/DatabaseService';
import { formatDateTimeEastern, parseSqliteUtcDate } from '../lib/easternTime';
import { Card, ScreenHeader, LoadingState, EmptyState } from '../components/DashboardUI';
import { colors, spacing, radius, fontSize } from '../theme/tokens';

function parseSqliteDate(value) {
  return parseSqliteUtcDate(value);
}

function formatDuration(start, end, t) {
  const s = parseSqliteDate(start);
  if (!s) return '—';
  const e = end ? parseSqliteDate(end) : new Date();
  if (!e) return '—';
  const ms = e.getTime() - s.getTime();
  if (ms < 0) return '—';
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return t('session_duration_under_min');
  if (mins < 60) return t('session_duration_minutes').replace('{n}', String(mins));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (m === 0) return t('session_duration_hours').replace('{n}', String(h));
  return t('session_duration_hours_mins').replace('{h}', String(h)).replace('{m}', String(m));
}

export default function SessionHistoryScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { t, language } = useLanguage();
  const projectId = route.params?.projectId;
  const projectName = route.params?.projectName || '';

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (projectId == null) {
      setSessions([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const rows = await databaseService.getProjectSessions(projectId, 100);
      setSessions(rows || []);
    } catch (e) {
      console.error('SessionHistory load:', e);
      setSessions([]);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );
  useRemoteRefresh(() => load());

  const onDelete = (row) => {
    Alert.alert(t('session_delete_title'), t('session_delete_msg'), [
      { text: t('counter_reset_cancel'), style: 'cancel' },
      {
        text: t('session_delete'),
        style: 'destructive',
        onPress: async () => {
          try {
            await databaseService.deleteSession(row.id);
            useEventStore.getState().forgetSession(row.id);
            await load();
          } catch (e) {
            console.error('SessionHistory delete:', e);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader
        title={t('session_history_title')}
        onBack={() => navigation.goBack()}
        right={<LanguageToggle style={styles.langToggle} />}
      />

      {projectName ? (
        <Text style={styles.projectSubtitle} numberOfLines={2}>
          {projectName}
        </Text>
      ) : null}

      {loading ? (
        <LoadingState />
      ) : sessions.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon="history"
            title={t('session_empty_title')}
            text={t('session_empty_hint')}
          />
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {sessions.map((row) => {
            const isPart = Number(row.is_subproject) === 1 && row.subproject_name;
            const title = isPart ? row.subproject_name : row.project_name || '—';
            const subtitle = isPart ? row.project_name : null;
            const active = !row.end_time;

            return (
              <Card key={row.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.cardTitleBlock}>
                    <Text style={styles.cardTitle}>{title}</Text>
                    {subtitle ? (
                      <Text style={styles.cardSubtitle}>{subtitle}</Text>
                    ) : null}
                    {active ? (
                      <View style={styles.badge}>
                        <Text style={styles.badgeText}>{t('session_in_progress')}</Text>
                      </View>
                    ) : null}
                  </View>
                  <TouchableOpacity
                    onPress={() => onDelete(row)}
                    style={styles.deleteBtn}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  >
                    <MaterialCommunityIcons name="trash-can-outline" size={22} color={colors.danger} />
                  </TouchableOpacity>
                </View>

                <View style={styles.metaRow}>
                  <MaterialCommunityIcons name="clock-outline" size={18} color={colors.textMuted} />
                  <Text style={styles.metaText}>
                    {formatDuration(row.start_time, row.end_time, t)}
                    {' · '}
                    {formatDateTimeEastern(row.start_time, language)}
                    {row.end_time ? ` → ${formatDateTimeEastern(row.end_time, language)}` : ''}
                  </Text>
                </View>

                <View style={styles.statsRow}>
                  <View style={styles.statChip}>
                    <Text style={styles.statChipLabel}>{t('session_stitches_label')}</Text>
                    <Text style={styles.statChipValue}>{row.total_stitches ?? 0}</Text>
                  </View>
                  <View style={styles.statChip}>
                    <Text style={styles.statChipLabel}>{t('session_rows_label')}</Text>
                    <Text style={styles.statChipValue}>{row.total_rows ?? 0}</Text>
                  </View>
                </View>
              </Card>
            );
          })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  langToggle: { flexShrink: 0, minWidth: 40, alignItems: 'center', justifyContent: 'center' },
  projectSubtitle: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
    fontSize: 15,
    color: colors.textMuted,
    fontWeight: '600',
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  scroll: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: 32 },
  card: { marginBottom: 14 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  cardTitleBlock: { flex: 1, paddingRight: spacing.sm },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  cardSubtitle: { fontSize: fontSize.body, color: colors.textFaint, marginTop: 2 },
  badge: {
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
    backgroundColor: colors.infoSoft,
    paddingHorizontal: 10,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
  badgeText: { fontSize: fontSize.caption, fontWeight: '700', color: colors.info },
  deleteBtn: { padding: spacing.xs },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  metaText: { flex: 1, fontSize: fontSize.body, color: colors.textMuted },
  statsRow: { flexDirection: 'row', gap: 10 },
  statChip: {
    flex: 1,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
  },
  statChipLabel: { fontSize: fontSize.caption, color: colors.textFaint, fontWeight: '600', marginBottom: spacing.xs },
  statChipValue: { fontSize: 20, fontWeight: '800', color: colors.primary },
});
