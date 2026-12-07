import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, TextInput, Alert, ActivityIndicator,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { colors, fontSize, radius, shadow, spacing } from '../theme/tokens';
import { Card, ScreenHeader } from '../components/DashboardUI';
import { useProjects } from '../contexts/ProjectContext';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageToggle from '../components/LanguageToggle';
import hookService from '../ble/SmartHookService';
import databaseService from '../services/database/DatabaseService';
import BatteryIndicator from '../components/BatteryIndicator';
import useStore from '../store/useStore';
import useEventStore, { sessionKey } from '../analytics/eventStore';

export default function CounterScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { updateProject, updateSubproject, loadProjects, getSubprojectById } = useProjects();
  const { t } = useLanguage();

  const {
    type,
    id,
    name,
    stitches: initStitches,
    rows: initRows,
    sessionId: routeSessionId,
    projectId: parentProjectId,
  } = route.params || {};

  const [parentId, setParentId] = useState(type === 'project' ? id : parentProjectId);
  useEffect(() => {
    if (type === 'project' || parentId != null || id === undefined) return;
    let cancelled = false;
    getSubprojectById(id).then((sub) => { if (!cancelled && sub?.project_id != null) setParentId(sub.project_id); });
    return () => { cancelled = true; };
  }, [type, id, parentId]);

  const [localRows, setLocalRows] = useState(initRows || 0);
  const [localStitches, setLocalStitches] = useState(initStitches || 0);
  const [isPaused, setIsPaused] = useState(false);
  const [isEditingRows, setIsEditingRows] = useState(false);
  const [isEditingStitches, setIsEditingStitches] = useState(false);
  const [tempRows, setTempRows] = useState((initRows || 0).toString());
  const [tempStitches, setTempStitches] = useState((initStitches || 0).toString());

  
  const [bleConnected, setBleConnected] = useState(false);
  const [bleConnecting, setBleConnecting] = useState(false);
  const [connectedId, setConnectedId] = useState(null);
  const [currentSessionId, setCurrentSessionId] = useState(routeSessionId ?? null);

  const eventTargetRef = useRef({});
  eventTargetRef.current = {
    projectId: type === 'project' ? id : parentId,
    subprojectId: type === 'project' ? undefined : id,
    sessionId: sessionKey(currentSessionId) || undefined,
  };
  const logStitch = (count, source = 'manual') => {
    const target = eventTargetRef.current;
    if (count && target.projectId != null) useEventStore.getState().recordStitch({ ...target, count, source });
  };
  const logRow = (count, source = 'manual') => {
    const target = eventTargetRef.current;
    if (count && target.projectId != null) useEventStore.getState().recordRow({ ...target, count, source });
  };
  const stitchesRef = useRef(initStitches || 0);
  const logStitchRef = useRef(logStitch);
  logStitchRef.current = logStitch;

  const leaveRef = useRef({
    sessionId: null,
    stitches: 0,
    rows: 0,
    bleConnected: false,
    connectedId: null,
  });
  const skipAutoEndOnLeaveRef = useRef(false);

  useEffect(() => {
    leaveRef.current = {
      sessionId: currentSessionId,
      stitches: localStitches,
      rows: localRows,
      bleConnected,
      connectedId,
    };
  }, [currentSessionId, localStitches, localRows, bleConnected, connectedId]);

  useEffect(() => {
    if (!currentSessionId) return;
    useStore.getState().setActiveSession({
      sessionId: currentSessionId,
      type,
      id,
      name,
      stitches: localStitches,
      rows: localRows,
      ...(type !== 'project' && parentId != null ? { projectId: parentId } : {}),
    });
  }, [currentSessionId, type, id, name, localStitches, localRows, parentId]);

  useEffect(() => { stitchesRef.current = localStitches; }, [localStitches]);

  useEffect(() => {
    return navigation.addListener('beforeRemove', () => {
      if (skipAutoEndOnLeaveRef.current) {
        skipAutoEndOnLeaveRef.current = false;
        return;
      }
      const { bleConnected: ble, connectedId: cid } = leaveRef.current;
      if (ble && cid) {
        hookService.disconnect(cid);
      }
    });
  }, [navigation]);

  React.useEffect(() => {

    hookService.setupListeners(
      (newCount) => {
        const delta = newCount - stitchesRef.current;
        stitchesRef.current = newCount;
        logStitchRef.current(delta, 'device');
        setLocalStitches(newCount);
        setTempStitches(newCount.toString());

        save({ stitches: newCount });
      },
      (level) => useStore.getState().setBatteryLevel(level),
      () => {
        useEventStore.getState().endSession(eventTargetRef.current.projectId);
        useStore.getState().setBatteryLevel(null);
        setBleConnected(false);
        setConnectedId(null);
        Alert.alert("Disconnected", "Lost connection to the Smart Hook.");
      },
    );

    return () => {
      hookService.removeSubscriptions();
      hookService.onDisconnect = null;
    };
  }, []);

  const handleBLEConnection = async () => {
    if (bleConnected) {
        console.log("trying to disconnect");

        await hookService.disconnect(connectedId);
        useEventStore.getState().endSession(eventTargetRef.current.projectId);
        useStore.getState().setBatteryLevel(null);
        setBleConnected(false);
        setConnectedId(null);
    } else {
        setBleConnecting(true);
        try {
            console.log("trying to connect");

            const id = await hookService.findAndConnect();
            if (!id) throw new Error("No device ID returned from findAndConnect");
            setConnectedId(id);
            console.log("connectedId set to", connectedId);

            await hookService.writeCountToDevice(id, localStitches);
            console.log("count synced to device");

            await hookService.startStreaming(id);
            console.log("notifications started");

            hookService.isPaused = isPaused;
            await hookService.sendPauseState();

            setBleConnected(true);
        } catch (error) {
            console.error("BLE connection error:", error);
            Alert.alert("Error", "Could not find or connect to the Smart Hook. Is it on?");
        } finally {
            setBleConnecting(false);
        }
    }
};

  const handleTogglePause = () => {
    const nextPauseState = !isPaused;
    setIsPaused(nextPauseState);
    
    if (nextPauseState) {
      hookService.pause();
    } else {
      hookService.unpause(connectedId); 
    }
  };

  const batteryLevel = useStore((state) => state.batteryLevel);

  const save = async (updates) => {
    try {
      if (type === 'project') await updateProject(id, updates);
      else await updateSubproject(id, updates);
    } catch (e) { console.error('CounterScreen save error:', e); }
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const handleAddRow = async () => {
    const next = localRows + 1;
    logRow(1);
    setLocalRows(next);
    setTempRows(next.toString());
    stitchesRef.current = 0;
    setLocalStitches(0);
    setTempStitches('0');
    hookService.stitch_count = 0;
    if (bleConnected && connectedId) {
      await hookService.writeCountToDevice(connectedId, 0);
    }
    await save({ rows: next, stitches: 0 });
  };
  const handleRemoveRow = async () => {
    if (localRows === 0) return;
    const next = localRows - 1;
    setLocalRows(next); setTempRows(next.toString()); logRow(-1);
    await save({ rows: next });
  };
  const handleSaveRows = async () => {
    const val = parseInt(tempRows) || 0;
    logRow(val - localRows, 'edit');
    setLocalRows(val); setIsEditingRows(false);
    await save({ rows: val });
  };

  const handleAddStitch = async () => {
    const next = localStitches + 1;
    stitchesRef.current = next;
    setLocalStitches(next); setTempStitches(next.toString()); logStitch(1);
    await save({ stitches: next });
    if (bleConnected && connectedId) {
      await hookService.writeCountToDevice(connectedId, next);
    }
  };
  const handleRemoveStitch = async () => {
    if (localStitches === 0) return;
    const next = localStitches - 1;
    stitchesRef.current = next;
    setLocalStitches(next); setTempStitches(next.toString()); logStitch(-1);
    await save({ stitches: next });
    if (bleConnected && connectedId) {
      await hookService.writeCountToDevice(connectedId, next);
    }
  };
  const handleSaveStitches = async () => {
    const val = parseInt(tempStitches) || 0;
    logStitch(val - localStitches, 'edit');
    stitchesRef.current = val;
    setLocalStitches(val); setIsEditingStitches(false);
    await save({ stitches: val });
    if (bleConnected && connectedId) {
      await hookService.writeCountToDevice(connectedId, val);
    }
  };

  const toggleBleConnected = () => {
    setBleConnected((prev) => {
      const next = !prev;
      if (!next) setIsPaused(false);
      return next;
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader
        title={name || 'Counter'}
        onBack={handleBack}
        right={<LanguageToggle style={styles.langToggle} />}
      />

      <View style={styles.body}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
        <Card style={styles.counterCard}>
          <Text style={styles.counterTitle}>{t('counter_row')}</Text>
          <View style={styles.counterRow}>
            <TouchableOpacity
              style={[styles.btn, styles.btnRed, localRows === 0 && styles.btnDisabled]}
              onPress={handleRemoveRow}
              disabled={localRows === 0}
            >
              <MaterialCommunityIcons name="minus-circle" size={32} color={localRows === 0 ? colors.textFaint : colors.onPrimary} />
              <Text style={[styles.btnText, localRows === 0 && styles.btnTextDisabled]}>{t('counter_remove')}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.countDisplay} onPress={() => setIsEditingRows(true)}>
              {isEditingRows ? (
                <View style={styles.editWrap}>
                  <TextInput style={styles.editInput} value={tempRows} onChangeText={setTempRows} keyboardType="numeric" autoFocus />
                  <View style={styles.editActions}>
                    <TouchableOpacity style={styles.confirmBtn} onPress={handleSaveRows}><Text style={styles.confirmText}>✓</Text></TouchableOpacity>
                    <TouchableOpacity style={styles.cancelBtn} onPress={() => setIsEditingRows(false)}><Text style={styles.confirmText}>✕</Text></TouchableOpacity>
                  </View>
                </View>
              ) : (
                <>
                  <Text style={styles.countNumber}>{localRows}</Text>
                  <Text style={styles.countLabel}>{t('counter_current_row')}</Text>
                  <Text style={styles.editHint}>{t('counter_tap_edit')}</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={[styles.btn, styles.btnGreen]} onPress={handleAddRow}>
              <MaterialCommunityIcons name="plus-circle" size={32} color={colors.onPrimary} />
              <Text style={styles.btnText}>{t('counter_add')}</Text>
            </TouchableOpacity>
          </View>
        </Card>

        <Card style={styles.counterCard}>
          <Text style={styles.counterTitle}>{t('counter_stitch')}</Text>
          <View style={styles.counterRow}>
            <TouchableOpacity
              style={[styles.btn, styles.btnRed, localStitches === 0 && styles.btnDisabled]}
              onPress={handleRemoveStitch}
              disabled={localStitches === 0}
            >
              <MaterialCommunityIcons name="minus-circle" size={32} color={localStitches === 0 ? colors.textFaint : colors.onPrimary} />
              <Text style={[styles.btnText, localStitches === 0 && styles.btnTextDisabled]}>{t('counter_remove')}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.countDisplay} onPress={() => setIsEditingStitches(true)}>
              {isEditingStitches ? (
                <View style={styles.editWrap}>
                  <TextInput style={styles.editInput} value={tempStitches} onChangeText={setTempStitches} keyboardType="numeric" autoFocus />
                  <View style={styles.editActions}>
                    <TouchableOpacity style={styles.confirmBtn} onPress={handleSaveStitches}><Text style={styles.confirmText}>✓</Text></TouchableOpacity>
                    <TouchableOpacity style={styles.cancelBtn} onPress={() => setIsEditingStitches(false)}><Text style={styles.confirmText}>✕</Text></TouchableOpacity>
                  </View>
                </View>
              ) : (
                <>
                  <Text style={styles.countNumber}>{localStitches}</Text>
                  <Text style={styles.countLabel}>{t('counter_current_stitch')}</Text>
                  <Text style={styles.editHint}>{t('counter_tap_edit')}</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={[styles.btn, styles.btnGreen]} onPress={handleAddStitch}>
              <MaterialCommunityIcons name="plus-circle" size={32} color={colors.onPrimary} />
              <Text style={styles.btnText}>{t('counter_add')}</Text>
            </TouchableOpacity>
          </View>
        </Card>
        </ScrollView>

        <View style={styles.sessionEndSection}>
          <TouchableOpacity
            style={[
              styles.sessionEndButton,
              !currentSessionId && styles.sessionEndButtonDisabled,
            ]}
            onPress={() => {
              if (!currentSessionId) return;
              Alert.alert(
                t('counter_end_session_confirm_title'),
                t('counter_end_session_confirm_msg'),
                [
                  { text: t('counter_reset_cancel'), style: 'cancel' },
                  {
                    text: t('counter_end_session'),
                    style: 'destructive',
                    onPress: async () => {
                      skipAutoEndOnLeaveRef.current = true;
                      try {
                        await databaseService.endSession(
                          currentSessionId,
                          localStitches,
                          localRows
                        );
                        setCurrentSessionId(null);
                        useStore.getState().clearActiveSession();
                        useEventStore.getState().endSession(eventTargetRef.current.projectId);
                        if (bleConnected && connectedId) {
                          await hookService.disconnect(connectedId);
                        }
                        await loadProjects();
                        navigation.goBack();
                      } catch (e) {
                        console.error('End session error:', e);
                        skipAutoEndOnLeaveRef.current = false;
                      }
                    },
                  },
                ]
              );
            }}
            activeOpacity={currentSessionId ? 0.88 : 1}
            disabled={!currentSessionId}
          >
            <MaterialCommunityIcons
              name="stop-circle-outline"
              size={22}
              color={currentSessionId ? colors.danger : colors.textFaint}
            />
            <Text
              style={[
                styles.sessionEndButtonText,
                !currentSessionId && styles.sessionEndButtonTextDisabled,
              ]}
            >
              {t('counter_end_session')}
            </Text>
          </TouchableOpacity>
        </View>

        {bleConnected ? (
          <View style={styles.pauseSection}>
            <Card>
              <TouchableOpacity
                style={[styles.pauseMainButton, isPaused ? styles.pauseMainButtonResume : styles.pauseMainButtonPause]}
                onPress={handleTogglePause}
                activeOpacity={0.88}
              >
                <MaterialCommunityIcons
                  name={isPaused ? 'play-circle' : 'pause-circle'}
                  size={26}
                  color={colors.onPrimary}
                />
                <Text style={styles.pauseMainButtonText}>
                  {isPaused ? t('counter_resume') : t('counter_pause')}
                </Text>
              </TouchableOpacity>
            </Card>
          </View>
        ) : null}

        <View style={styles.bleFooter}>
          <Card>
            <View style={styles.bleHeaderRow}>
              <MaterialCommunityIcons name="bluetooth" size={22} color={colors.primary} />
              <Text style={styles.bleTitle}>{t('counter_ble_title')}</Text>
            </View>
            <View style={styles.bleStatusRow}>
              <View
                style={[
                  styles.bleStatusDot,
                  bleConnecting && styles.bleDotConnecting,
                  !bleConnecting && bleConnected && styles.bleDotOn,
                  !bleConnecting && !bleConnected && styles.bleDotOff,
                ]}
              />
              <Text style={styles.bleStatusText}>
                {bleConnecting
                  ? t('counter_ble_status_connecting')
                  : bleConnected
                    ? t('counter_ble_status_on')
                    : t('counter_ble_status_off')}
              </Text>
            </View>
            {bleConnected ? (
              <View style={styles.batteryRow}>
                <BatteryIndicator
                  level={batteryLevel}
                  label={t('counter_battery')}
                  lowText={t('counter_battery_low')}
                />
              </View>
            ) : null}
            <TouchableOpacity
              style={[
                styles.bleButton,
                bleConnected && styles.bleButtonSecondary,
                bleConnecting && styles.bleButtonDisabled,
              ]}
              onPress={handleBLEConnection}
              activeOpacity={0.85}
              disabled={bleConnecting}
            >
              {bleConnected ? (
                <>
                  <MaterialCommunityIcons name="bluetooth-off" size={20} color={colors.textMuted} />
                  <Text style={styles.bleButtonTextSecondary}>{t('counter_ble_disconnect')}</Text>
                </>
              ) : bleConnecting ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <>
                  <MaterialCommunityIcons name="bluetooth-connect" size={20} color={colors.onPrimary} />
                  <Text style={styles.bleButtonText}>{t('counter_ble_connect')}</Text>
                </>
              )}
            </TouchableOpacity>
          </Card>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1 },
  scroll: { flex: 1 },
  langToggle: { flexShrink: 0, minWidth: 40, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl, flexGrow: 1 },
  sessionEndSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    alignItems: 'center',
  },
  sessionEndButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    width: '100%',
    maxWidth: 400,
    paddingVertical: 14,
    paddingHorizontal: spacing.xl,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.danger,
    ...shadow,
  },
  sessionEndButtonText: {
    fontSize: fontSize.bodyLg,
    fontWeight: '700',
    color: colors.danger,
  },
  sessionEndButtonDisabled: {
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
    opacity: 1,
  },
  sessionEndButtonTextDisabled: {
    color: colors.textFaint,
  },
  pauseSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  pauseMainButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: radius.md,
    paddingVertical: 15,
    paddingHorizontal: spacing.xl,
  },
  pauseMainButtonPause: { backgroundColor: colors.info },
  pauseMainButtonResume: { backgroundColor: colors.success },
  pauseMainButtonText: { color: colors.onPrimary, fontSize: 17, fontWeight: '700' },
  bleFooter: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  bleHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  bleTitle: { fontSize: fontSize.bodyLg, fontWeight: '700', color: colors.text, flex: 1 },
  bleStatusRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  bleStatusDot: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  bleDotOff: { backgroundColor: colors.textFaint },
  bleDotConnecting: { backgroundColor: colors.warning },
  bleDotOn: { backgroundColor: colors.success },
  bleStatusText: { fontSize: 15, fontWeight: '600', color: colors.text, flex: 1 },
  batteryRow: { marginBottom: 14 },
  bleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: radius.md,
  },
  bleButtonSecondary: {
    backgroundColor: colors.border,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  bleButtonDisabled: {
    opacity: 0.85,
  },
  bleButtonText: { color: colors.onPrimary, fontSize: fontSize.bodyLg, fontWeight: '700' },
  bleButtonTextSecondary: { color: colors.textMuted, fontSize: fontSize.bodyLg, fontWeight: '700' },
  counterCard: { padding: spacing.xl, marginBottom: spacing.lg },
  counterTitle: { fontSize: fontSize.bodyLg, fontWeight: '600', color: colors.text, marginBottom: spacing.lg, textAlign: 'center' },
  counterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  countDisplay: { alignItems: 'center', flex: 1 },
  countNumber: { fontSize: 52, fontWeight: 'bold', color: colors.primary },
  countLabel: { fontSize: 13, color: colors.textMuted, fontWeight: '600', marginTop: 2 },
  editHint: { fontSize: 10, color: colors.textFaint, fontStyle: 'italic', marginTop: spacing.xs },
  editWrap: { alignItems: 'center' },
  editInput: { fontSize: 40, fontWeight: 'bold', color: colors.primary, borderWidth: 2, borderColor: colors.primary, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: spacing.xs, textAlign: 'center', minWidth: 100, backgroundColor: colors.surface },
  editActions: { flexDirection: 'row', marginTop: spacing.sm, gap: 10 },
  confirmBtn: { backgroundColor: colors.success, width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  cancelBtn: { backgroundColor: colors.danger, width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  confirmText: { color: colors.onPrimary, fontSize: fontSize.bodyLg, fontWeight: 'bold' },
  btn: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, paddingVertical: spacing.md, paddingHorizontal: spacing.sm, width: '30%', minHeight: 90 },
  btnGreen: { backgroundColor: colors.success },
  btnRed: { backgroundColor: colors.danger },
  btnDisabled: { backgroundColor: colors.border },
  btnText: { color: colors.onPrimary, fontSize: 13, fontWeight: '600', marginTop: 6, textAlign: 'center' },
  btnTextDisabled: { color: colors.textFaint },
});
