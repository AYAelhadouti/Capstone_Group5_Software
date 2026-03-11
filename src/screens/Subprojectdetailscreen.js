// src/screens/SubprojectDetailScreen.js
import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, ActivityIndicator, Alert, TextInput,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useProjects } from '../contexts/ProjectContext';
import PatternSection from '../components/PatternSection';

export default function SubprojectDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { getSubprojectById, updateSubproject } = useProjects();

  const subprojectId = route.params?.subprojectId;

  const [subproject, setSubproject] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPaused, setIsPaused] = useState(false);

  const [localRowCount, setLocalRowCount] = useState(0);
  const [isEditingRows, setIsEditingRows] = useState(false);
  const [tempRowValue, setTempRowValue] = useState('0');

  const [localStitchCount, setLocalStitchCount] = useState(0);
  const [isEditingStitches, setIsEditingStitches] = useState(false);
  const [tempStitchValue, setTempStitchValue] = useState('0');

  const [patternRows, setPatternRows] = useState([]);

  // ─── Load from DB ──────────────────────────────────────────────────────────

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        if (!subprojectId) {
          Alert.alert('Error', 'Subproject ID missing');
          navigation.goBack();
          return;
        }
        const found = await getSubprojectById(subprojectId);
        if (found) {
          setSubproject(found);
          setLocalRowCount(found.rows || 0);
          setLocalStitchCount(found.stitches || 0);
          setTempRowValue((found.rows || 0).toString());
          setTempStitchValue((found.stitches || 0).toString());
          try { setPatternRows(JSON.parse(found.pattern_rows || '[]')); }
          catch { setPatternRows([]); }
        } else {
          Alert.alert('Error', 'Subproject not found');
          navigation.goBack();
        }
      } catch (e) {
        Alert.alert('Error', 'Unable to load subproject');
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [subprojectId]);

  // ─── Save helper ───────────────────────────────────────────────────────────

  const save = async (updates) => {
    if (!subproject) return;
    try {
      const fresh = await updateSubproject(subproject.id, updates);
      if (fresh) setSubproject(fresh);
    } catch (e) {
      console.error('Update error:', e);
    }
  };

  // ─── Row handlers ──────────────────────────────────────────────────────────

  const handleAddRow = async () => {
    if (isPaused) return;
    const next = localRowCount + 1;
    setLocalRowCount(next); setTempRowValue(next.toString());
    await save({ rows: next });
  };

  const handleRemoveRow = async () => {
    if (isPaused || localRowCount === 0) return;
    const next = localRowCount - 1;
    setLocalRowCount(next); setTempRowValue(next.toString());
    await save({ rows: next });
  };

  const handleSaveRows = async () => {
    const val = parseInt(tempRowValue) || 0;
    setLocalRowCount(val); setIsEditingRows(false);
    await save({ rows: val });
  };

  // ─── Stitch handlers ───────────────────────────────────────────────────────

  const handleAddStitch = async () => {
    if (isPaused) return;
    const next = localStitchCount + 1;
    setLocalStitchCount(next); setTempStitchValue(next.toString());
    await save({ stitches: next });
  };

  const handleRemoveStitch = async () => {
    if (isPaused || localStitchCount === 0) return;
    const next = localStitchCount - 1;
    setLocalStitchCount(next); setTempStitchValue(next.toString());
    await save({ stitches: next });
  };

  const handleSaveStitches = async () => {
    const val = parseInt(tempStitchValue) || 0;
    setLocalStitchCount(val); setIsEditingStitches(false);
    await save({ stitches: val });
  };

  // ─── Reset ─────────────────────────────────────────────────────────────────

  const handleResetAll = () => {
    Alert.alert('Reset All Counters', 'Reset both counters to zero?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset All', style: 'destructive',
        onPress: async () => {
          setLocalRowCount(0); setLocalStitchCount(0);
          setTempRowValue('0'); setTempStitchValue('0'); setIsPaused(false);
          await save({ rows: 0, stitches: 0 });
        }
      }
    ]);
  };

  // ─── Pattern rows ──────────────────────────────────────────────────────────

  const handleSavePatternRows = async (rows) => {
    setPatternRows(rows);
    await save({ patternRows: JSON.stringify(rows) });
  };

  // ─── Loading / error states ────────────────────────────────────────────────

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#dc267f" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!subproject) return null;

  const targetStitches = subproject.target_stitches || 0;
  const progress = targetStitches > 0
    ? Math.min(100, Math.round((localStitchCount / targetStitches) * 100))
    : 0;

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.container}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{subproject.name}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 40 }}>

        {/* ── PROGRESS BAR ── */}
        {targetStitches > 0 && (
          <View style={styles.progressCard}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressLabel}>Progress</Text>
              <Text style={styles.progressPercent}>{progress}%</Text>
            </View>
            <View style={styles.progressBarBg}>
              <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
            </View>
            <Text style={styles.progressSub}>
              {localStitchCount} / {targetStitches} stitches
            </Text>
          </View>
        )}

        {/* ── ROW COUNTER ── */}
        <View style={styles.counterSection}>
          <Text style={styles.counterTitle}>Row Counter</Text>
          <View style={styles.topRow}>
            <TouchableOpacity
              style={[styles.controlButton, styles.addButton, isPaused && styles.pausedButton]}
              onPress={handleAddRow} disabled={isPaused}>
              <MaterialCommunityIcons name="plus-circle" size={32} color={isPaused ? '#ccc' : '#fff'} />
              <Text style={[styles.btnText, isPaused && styles.pausedBtnText]}>Add</Text>
              <Text style={[styles.btnText, isPaused && styles.pausedBtnText]}>Row</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.totalContainer}
              onPress={() => { if (!isPaused) { setTempRowValue(localRowCount.toString()); setIsEditingRows(true); } }}
              disabled={isPaused}>
              <Text style={styles.totalLabel}>TOTAL</Text>
              {isEditingRows ? (
                <View style={styles.editContainer}>
                  <TextInput
                    style={styles.editInput} value={tempRowValue}
                    onChangeText={setTempRowValue} keyboardType="numeric" autoFocus maxLength={6} />
                  <View style={styles.editButtons}>
                    <TouchableOpacity style={styles.confirmBtn} onPress={handleSaveRows}>
                      <Text style={styles.confirmBtnText}>✓</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.cancelBtn}
                      onPress={() => { setIsEditingRows(false); setTempRowValue(localRowCount.toString()); }}>
                      <Text style={styles.cancelBtnText}>✗</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <Text style={[styles.totalNumber, isPaused && styles.pausedNumber]}>{localRowCount}</Text>
              )}
              <Text style={styles.totalLabel}>ROWS</Text>
              {!isEditingRows && <Text style={styles.editHint}>Tap to edit</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.controlButton, styles.removeButton, (localRowCount === 0 || isPaused) && styles.disabledButton]}
              onPress={handleRemoveRow} disabled={localRowCount === 0 || isPaused}>
              <MaterialCommunityIcons name="minus-circle" size={32} color={(localRowCount === 0 || isPaused) ? '#aaa' : '#fff'} />
              <Text style={[styles.btnText, (localRowCount === 0 || isPaused) && styles.disabledText]}>Remove</Text>
              <Text style={[styles.btnText, (localRowCount === 0 || isPaused) && styles.disabledText]}>Row</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── STITCH COUNTER ── */}
        <View style={[styles.counterSection, { marginTop: 0 }]}>
          <Text style={styles.counterTitle}>Stitch Counter</Text>
          <View style={styles.topRow}>
            <TouchableOpacity
              style={[styles.controlButton, styles.addButton, isPaused && styles.pausedButton]}
              onPress={handleAddStitch} disabled={isPaused}>
              <MaterialCommunityIcons name="plus-circle" size={32} color={isPaused ? '#ccc' : '#fff'} />
              <Text style={[styles.btnText, isPaused && styles.pausedBtnText]}>Add</Text>
              <Text style={[styles.btnText, isPaused && styles.pausedBtnText]}>Stitch</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.totalContainer}
              onPress={() => { if (!isPaused) { setTempStitchValue(localStitchCount.toString()); setIsEditingStitches(true); } }}
              disabled={isPaused}>
              <Text style={styles.totalLabel}>TOTAL</Text>
              {isEditingStitches ? (
                <View style={styles.editContainer}>
                  <TextInput
                    style={styles.editInput} value={tempStitchValue}
                    onChangeText={setTempStitchValue} keyboardType="numeric" autoFocus maxLength={6} />
                  <View style={styles.editButtons}>
                    <TouchableOpacity style={styles.confirmBtn} onPress={handleSaveStitches}>
                      <Text style={styles.confirmBtnText}>✓</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.cancelBtn}
                      onPress={() => { setIsEditingStitches(false); setTempStitchValue(localStitchCount.toString()); }}>
                      <Text style={styles.cancelBtnText}>✗</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <Text style={[styles.totalNumber, isPaused && styles.pausedNumber]}>{localStitchCount}</Text>
              )}
              <Text style={styles.totalLabel}>STITCHES</Text>
              {!isEditingStitches && <Text style={styles.editHint}>Tap to edit</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.controlButton, styles.removeButton, (localStitchCount === 0 || isPaused) && styles.disabledButton]}
              onPress={handleRemoveStitch} disabled={localStitchCount === 0 || isPaused}>
              <MaterialCommunityIcons name="minus-circle" size={32} color={(localStitchCount === 0 || isPaused) ? '#aaa' : '#fff'} />
              <Text style={[styles.btnText, (localStitchCount === 0 || isPaused) && styles.disabledText]}>Remove</Text>
              <Text style={[styles.btnText, (localStitchCount === 0 || isPaused) && styles.disabledText]}>Stitch</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── PAUSE / RESET ── */}
        <View style={styles.bottomRow}>
          <TouchableOpacity
            style={[styles.controlButton, styles.pauseButton, isPaused && styles.pauseButtonActive]}
            onPress={() => setIsPaused(!isPaused)}>
            <MaterialCommunityIcons name={isPaused ? 'play-circle' : 'pause-circle'} size={32} color="#fff" />
            <Text style={styles.btnText}>{isPaused ? 'Continue' : 'Pause'}</Text>
          </TouchableOpacity>

          <View style={styles.pauseIndicatorContainer}>
            {isPaused && (
              <View style={styles.pausedIndicator}>
                <Text style={styles.pausedText}>PAUSED</Text>
              </View>
            )}
          </View>

          <TouchableOpacity
            style={[styles.controlButton, styles.resetButton, (localRowCount === 0 && localStitchCount === 0) && styles.disabledButton]}
            onPress={handleResetAll} disabled={localRowCount === 0 && localStitchCount === 0}>
            <MaterialCommunityIcons name="delete-sweep" size={32}
              color={(localRowCount === 0 && localStitchCount === 0) ? '#aaa' : '#fff'} />
            <Text style={[styles.btnText, (localRowCount === 0 && localStitchCount === 0) && styles.disabledText]}>Reset</Text>
            <Text style={[styles.btnText, (localRowCount === 0 && localStitchCount === 0) && styles.disabledText]}>All</Text>
          </TouchableOpacity>
        </View>

        {/* ── PATTERN SECTION ── */}
        <PatternSection
          patternRows={patternRows}
          onSaveRows={handleSavePatternRows}
        />

        {/* ── INFO CARD ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{subproject.name}</Text>
          {subproject.description ? (
            <Text style={styles.cardDesc}>{subproject.description}</Text>
          ) : null}
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{localStitchCount}</Text>
              <Text style={styles.statLabel}>Stitches</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{localRowCount}</Text>
              <Text style={styles.statLabel}>Rows</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{subproject.target_stitches || '∞'}</Text>
              <Text style={styles.statLabel}>Target</Text>
            </View>
          </View>
          {subproject.notes ? (
            <View style={styles.notesSection}>
              <Text style={styles.notesLabel}>Notes</Text>
              <Text style={styles.notesText}>{subproject.notes}</Text>
            </View>
          ) : null}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, fontSize: 15, color: '#666' },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#EEE', elevation: 2,
  },
  backButton: { padding: 8 },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: 'bold', color: '#333', textAlign: 'center', marginHorizontal: 8 },
  content: { flex: 1, padding: 16 },
  progressCard: {
    backgroundColor: '#FFF', borderRadius: 12, padding: 16, marginBottom: 16, elevation: 2,
  },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progressLabel: { fontSize: 14, fontWeight: '600', color: '#333' },
  progressPercent: { fontSize: 14, fontWeight: 'bold', color: '#dc267f' },
  progressBarBg: { height: 8, backgroundColor: '#F0F0F0', borderRadius: 4, overflow: 'hidden' },
  progressBarFill: { height: 8, backgroundColor: '#dc267f', borderRadius: 4 },
  progressSub: { fontSize: 12, color: '#999', marginTop: 6, textAlign: 'center' },
  counterSection: {
    backgroundColor: '#FFF', borderRadius: 16, padding: 20, marginBottom: 16, elevation: 2,
  },
  counterTitle: { fontSize: 18, fontWeight: '600', color: '#333', marginBottom: 20, textAlign: 'center' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bottomRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 20, paddingHorizontal: 4,
  },
  controlButton: {
    alignItems: 'center', justifyContent: 'center', borderRadius: 12,
    paddingVertical: 12, paddingHorizontal: 8, width: '30%', minHeight: 100,
  },
  addButton: { backgroundColor: '#27A37E' },
  removeButton: { backgroundColor: '#e15554' },
  pauseButton: { backgroundColor: '#5DA9E9' },
  pauseButtonActive: { backgroundColor: '#27A37E' },
  resetButton: { backgroundColor: '#FDCA40' },
  disabledButton: { backgroundColor: '#e0e0e0' },
  pausedButton: { backgroundColor: '#e0e0e0' },
  totalContainer: { alignItems: 'center', justifyContent: 'center', width: '35%', paddingVertical: 10 },
  totalLabel: { fontSize: 12, color: '#666', fontWeight: '600', textTransform: 'uppercase' },
  totalNumber: { fontSize: 48, fontWeight: 'bold', color: '#dc267f', marginVertical: 5 },
  pausedNumber: { color: '#ccc' },
  editHint: { fontSize: 10, color: '#999', fontStyle: 'italic', marginTop: 4 },
  editContainer: { alignItems: 'center', marginVertical: 4 },
  editInput: {
    fontSize: 38, fontWeight: 'bold', color: '#dc267f',
    borderWidth: 2, borderColor: '#dc267f', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 4, textAlign: 'center', minWidth: 100,
  },
  editButtons: { flexDirection: 'row', marginTop: 8, gap: 10 },
  confirmBtn: {
    backgroundColor: '#27A37E', width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center',
  },
  confirmBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  cancelBtn: {
    backgroundColor: '#F44336', width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center',
  },
  cancelBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  btnText: { color: '#fff', fontSize: 14, fontWeight: '600', textAlign: 'center', marginTop: 6 },
  pausedBtnText: { color: '#aaa' },
  disabledText: { color: '#aaa' },
  pauseIndicatorContainer: { width: '35%', alignItems: 'center', justifyContent: 'center' },
  pausedIndicator: { paddingHorizontal: 15, paddingVertical: 6, backgroundColor: '#FF9800', borderRadius: 15 },
  pausedText: { color: '#fff', fontSize: 11, fontWeight: 'bold', textTransform: 'uppercase' },
  card: {
    backgroundColor: '#FFF', borderRadius: 12, padding: 20, marginBottom: 20, elevation: 2,
  },
  cardTitle: { fontSize: 20, fontWeight: 'bold', color: '#333', marginBottom: 6 },
  cardDesc: { fontSize: 14, color: '#666', marginBottom: 16 },
  statsRow: {
    flexDirection: 'row', justifyContent: 'space-around',
    paddingTop: 16, borderTopWidth: 1, borderTopColor: '#F0F0F0',
  },
  statBox: { alignItems: 'center' },
  statNumber: { fontSize: 26, fontWeight: 'bold', color: '#dc267f' },
  statLabel: { fontSize: 13, color: '#666', marginTop: 4 },
  notesSection: { marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#F0F0F0' },
  notesLabel: { fontSize: 13, fontWeight: '600', color: '#555', marginBottom: 6 },
  notesText: { fontSize: 14, color: '#333', lineHeight: 20 },
});