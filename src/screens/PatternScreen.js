import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, SafeAreaView,
  StatusBar, TouchableOpacity, Alert,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageToggle from '../components/LanguageToggle';
import { Card } from '../components/DashboardUI';
import { colors, fontSize, radius, spacing } from '../theme/tokens';

export default function PatternScreen() {
  const { t } = useLanguage();

  const shareDb = async () => {
    try {
      const dbPath = FileSystem.documentDirectory + 'SQLite/SmartCrochetDB';
      const copyPath = FileSystem.cacheDirectory + 'SmartCrochetDB.db';
      await FileSystem.copyAsync({ from: dbPath, to: copyPath });
      await Sharing.shareAsync(copyPath, { mimeType: 'application/octet-stream', dialogTitle: 'Save SmartCrochetDB.db', UTI: 'public.database' });
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />

      <View style={styles.topBar}>
        <Text style={styles.topBarTitle}>{t('pattern_title')}</Text>
        <LanguageToggle />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <TouchableOpacity style={styles.debugButton} onPress={shareDb}>
          <MaterialCommunityIcons name="database-export" size={18} color={colors.onPrimary} />
          <Text style={styles.debugButtonText}>Export SQLite Database</Text>
        </TouchableOpacity>

        <Card style={styles.card}>
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={styles.statNumber}>4</Text>
              <Text style={styles.statLabel}>{t('counter_rows')}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statNumber}>87</Text>
              <Text style={styles.statLabel}>{t('counter_stitches')}</Text>
            </View>
          </View>
        </Card>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Pattern Chart</Text>
          <View style={styles.chartContainer}>
            <View style={styles.chartRow}>
              {[1,2,3,4,5,6].map(i => <View key={i} style={styles.chartItem}><Text style={styles.chartText}>SC</Text></View>)}
            </View>
            <View style={styles.chartRow}>
              {[1,2,3,4,5,6].map(i => <View key={i} style={styles.chartItem}><Text style={styles.chartText}>DC</Text></View>)}
            </View>
          </View>
          <Text style={styles.chartNote}>SC = Single Crochet, DC = Double Crochet</Text>
        </Card>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Notes</Text>
          <View style={styles.notesContainer}><MaterialCommunityIcons name="note-text" size={24} color={colors.primary} /><Text style={styles.notesText}>Using chunky yarn with 6mm hook</Text></View>
          <View style={styles.notesContainer}><MaterialCommunityIcons name="palette" size={24} color={colors.primary} /><Text style={styles.notesText}>Color: Sky Blue</Text></View>
          <View style={styles.notesContainer}><MaterialCommunityIcons name="ruler" size={24} color={colors.primary} /><Text style={styles.notesText}>Target size: 40x60 inches</Text></View>
        </Card>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Instructions</Text>
          {['Chain 100 stitches','Single crochet in each chain','Repeat for 12 rows','Fasten off and weave ends'].map((step, i) => (
            <View key={i} style={styles.instructionStep}>
              <Text style={styles.stepNumber}>{i+1}</Text>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surfaceAlt },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.xl, paddingVertical: spacing.md, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  topBarTitle: { fontSize: 20, fontWeight: 'bold', color: colors.text },
  scrollContent: { padding: spacing.xl, paddingBottom: 40 },
  debugButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.textMuted, borderRadius: 10, paddingVertical: 10, paddingHorizontal: spacing.lg, marginBottom: spacing.xl },
  debugButtonText: { color: colors.onPrimary, fontSize: fontSize.body, fontWeight: '600' },
  statRow: { flexDirection: 'row', justifyContent: 'space-around' },
  stat: { alignItems: 'center' },
  statNumber: { fontSize: 36, fontWeight: 'bold', color: colors.primary },
  statLabel: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs },
  card: { padding: spacing.xl, marginBottom: spacing.xl },
  cardTitle: { fontSize: fontSize.title, fontWeight: '600', color: colors.text, marginBottom: 15 },
  chartContainer: { alignItems: 'center', marginBottom: 10 },
  chartRow: { flexDirection: 'row', marginBottom: spacing.sm },
  chartItem: { width: 40, height: 40, backgroundColor: colors.primary, borderRadius: 6, alignItems: 'center', justifyContent: 'center', marginHorizontal: spacing.xs },
  chartText: { fontSize: fontSize.caption, fontWeight: 'bold', color: colors.onPrimary },
  chartNote: { fontSize: fontSize.caption, color: colors.textFaint, textAlign: 'center', marginTop: 10 },
  notesContainer: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  notesText: { marginLeft: spacing.md, fontSize: fontSize.bodyLg, color: colors.text },
  instructionStep: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  stepNumber: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.primary, color: colors.onPrimary, textAlign: 'center', lineHeight: 30, fontWeight: 'bold', marginRight: spacing.md },
  stepText: { fontSize: fontSize.bodyLg, color: colors.text, flex: 1 },
});
