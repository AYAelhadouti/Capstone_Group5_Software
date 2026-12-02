import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, TextInput, Alert, ActivityIndicator,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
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

    hookService.setupListeners((newCount) => {
      const delta = newCount - stitchesRef.current;
      stitchesRef.current = newCount;
      logStitchRef.current(delta, 'device');
      setLocalStitches(newCount);
      setTempStitches(newCount.toString());
      
      save({ stitches: newCount });
    });

    return () => {
      if (hookService.handlerUpdate) {
        hookService.handlerUpdate.remove();
      }
    };
  }, []);

  const handleBLEConnection = async () => {
    if (bleConnected) {
        console.log("trying to disconnect");

        await hookService.disconnect(connectedId);
        useEventStore.getState().endSession(eventTargetRef.current.projectId);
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

            await hookService.startStreaming(id);
            console.log("notifications started");

            await hookService.writeCountToDevice(id, localStitches);
            console.log("count synced to device");

            setBleConnected(true);
        } catch (error) {
            console.error("BLE connection error:", error);
            Alert.alert("Error", "Could not find or connect to Smart_Hook. Is it on?");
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
  };  const batteryLevel = useStore((state) => state.batteryLevel);

  useEffect(() => {
    useStore.getState().setBatteryLevel(15);
  }, []);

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
  };
  const handleRemoveStitch = async () => {
    if (localStitches === 0) return;
    const next = localStitches - 1;
    stitchesRef.current = next;
    setLocalStitches(next); setTempStitches(next.toString()); logStitch(-1);
    await save({ stitches: next });
  };
  const handleSaveStitches = async () => {
    const val = parseInt(tempStitches) || 0;
    logStitch(val - localStitches, 'edit');
    stitchesRef.current = val;
    setLocalStitches(val); setIsEditingStitches(false);
    await save({ stitches: val });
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
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{name || 'Counter'}</Text>
        <LanguageToggle style={styles.langToggle} />
      </View>

      <View style={styles.body}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
        <View style={styles.counterCard}>
          <Text style={styles.counterTitle}>{t('counter_row')}</Text>
          <View style={styles.counterRow}>
            <TouchableOpacity
              style={[styles.btn, styles.btnRed, localRows === 0 && styles.btnDisabled]}
              onPress={handleRemoveRow}
              disabled={localRows === 0}
            >
              <MaterialCommunityIcons name="minus-circle" size={32} color={localRows === 0 ? '#aaa' : '#fff'} />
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
              <MaterialCommunityIcons name="plus-circle" size={32} color="#fff" />
              <Text style={styles.btnText}>{t('counter_add')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.counterCard}>
          <Text style={styles.counterTitle}>{t('counter_stitch')}</Text>
          <View style={styles.counterRow}>
            <TouchableOpacity
              style={[styles.btn, styles.btnRed, localStitches === 0 && styles.btnDisabled]}
              onPress={handleRemoveStitch}
              disabled={localStitches === 0}
            >
              <MaterialCommunityIcons name="minus-circle" size={32} color={localStitches === 0 ? '#aaa' : '#fff'} />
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
              <MaterialCommunityIcons name="plus-circle" size={32} color="#fff" />
              <Text style={styles.btnText}>{t('counter_add')}</Text>
            </TouchableOpacity>
          </View>
        </View>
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
              color={currentSessionId ? '#c45c5c' : '#bbb'}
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
            <View style={styles.pauseCard}>
              <TouchableOpacity
                style={[styles.pauseMainButton, isPaused ? styles.pauseMainButtonResume : styles.pauseMainButtonPause]}
                onPress={handleTogglePause}
                activeOpacity={0.88}
              >
                <MaterialCommunityIcons
                  name={isPaused ? 'play-circle' : 'pause-circle'}
                  size={26}
                  color="#fff"
                />
                <Text style={styles.pauseMainButtonText}>
                  {isPaused ? t('counter_resume') : t('counter_pause')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        <View style={styles.bleFooter}>
          <View style={styles.bleCard}>
            <View style={styles.bleHeaderRow}>
              <MaterialCommunityIcons name="bluetooth" size={22} color="#dc267f" />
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
                  <MaterialCommunityIcons name="bluetooth-off" size={20} color="#555" />
                  <Text style={styles.bleButtonTextSecondary}>{t('counter_ble_disconnect')}</Text>
                </>
              ) : bleConnecting ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <MaterialCommunityIcons name="bluetooth-connect" size={20} color="#fff" />
                  <Text style={styles.bleButtonText}>{t('counter_ble_connect')}</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  body: { flex: 1 },
  scroll: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#EEE', elevation: 2 },
  backButton: { padding: 8, width: 40 },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: 'bold', color: '#333', textAlign: 'center' },
  langToggle: { flexShrink: 0, minWidth: 40, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16, paddingBottom: 24, flexGrow: 1 },
  sessionEndSection: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 8,
    backgroundColor: '#F5F5F5',
    borderTopWidth: 1,
    borderTopColor: '#e8e8e8',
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
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#e8b4b4',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  sessionEndButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#c45c5c',
  },
  sessionEndButtonDisabled: {
    borderColor: '#e8e8e8',
    backgroundColor: '#fafafa',
    opacity: 1,
  },
  sessionEndButtonTextDisabled: {
    color: '#bbb',
  },
  pauseSection: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 8,
    backgroundColor: '#F5F5F5',
    borderTopWidth: 1,
    borderTopColor: '#e8e8e8',
  },
  pauseCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#f0e6ec',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  pauseMainButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 20,
  },
  pauseMainButtonPause: { backgroundColor: '#5DA9E9' },
  pauseMainButtonResume: { backgroundColor: '#27A37E' },
  pauseMainButtonText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  bleFooter: {
    borderTopWidth: 1,
    borderTopColor: '#e8e8e8',
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
  },
  bleCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    marginBottom: 0,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: '#f0e6ec',
  },
  bleHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  bleTitle: { fontSize: 16, fontWeight: '700', color: '#333', flex: 1 },
  bleStatusRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  bleStatusDot: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  bleDotOff: { backgroundColor: '#bbb' },
  bleDotConnecting: { backgroundColor: '#e6a336' },
  bleDotOn: { backgroundColor: '#27A37E' },
  bleStatusText: { fontSize: 15, fontWeight: '600', color: '#444', flex: 1 },
  batteryRow: { marginBottom: 14 },
  bleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#dc267f',
    paddingVertical: 14,
    borderRadius: 12,
  },
  bleButtonSecondary: {
    backgroundColor: '#f0f0f0',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  bleButtonDisabled: {
    opacity: 0.85,
  },
  bleButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  bleButtonTextSecondary: { color: '#555', fontSize: 16, fontWeight: '700' },
  bleFootnote: { marginTop: 12, fontSize: 12, color: '#999', lineHeight: 17, textAlign: 'center' },
  counterCard: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 16, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8 },
  counterTitle: { fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 16, textAlign: 'center' },
  counterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  countDisplay: { alignItems: 'center', flex: 1 },
  countNumber: { fontSize: 52, fontWeight: 'bold', color: '#dc267f' },
  countLabel: { fontSize: 13, color: '#666', fontWeight: '600', marginTop: 2 },
  editHint: { fontSize: 10, color: '#bbb', fontStyle: 'italic', marginTop: 4 },
  editWrap: { alignItems: 'center' },
  editInput: { fontSize: 40, fontWeight: 'bold', color: '#dc267f', borderWidth: 2, borderColor: '#dc267f', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, textAlign: 'center', minWidth: 100, backgroundColor: '#fff' },
  editActions: { flexDirection: 'row', marginTop: 8, gap: 10 },
  confirmBtn: { backgroundColor: '#27A37E', width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  cancelBtn: { backgroundColor: '#F44336', width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  confirmText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  btn: { alignItems: 'center', justifyContent: 'center', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 8, width: '30%', minHeight: 90 },
  btnGreen: { backgroundColor: '#27A37E' },
  btnRed: { backgroundColor: '#e15554' },
  btnDisabled: { backgroundColor: '#e0e0e0' },
  btnText: { color: '#fff', fontSize: 13, fontWeight: '600', marginTop: 6, textAlign: 'center' },
  btnTextDisabled: { color: '#aaa' },
});