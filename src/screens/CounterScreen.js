// src/screens/CounterScreen.js
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, Alert, TextInput,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useProjects } from '../contexts/ProjectContext';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageToggle from '../components/LanguageToggle';
import BleManager from 'react-native-ble-manager';
import SmartHookService from '../ble/SmartHookService';

const hookService = new SmartHookService();

export default function CounterScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { updateProject, updateSubproject, loadProjects } = useProjects();
  const { t } = useLanguage();

  const { type, id, name, stitches: initStitches, rows: initRows } = route.params || {};

  const [localRows, setLocalRows] = useState(initRows || 0);
  const [localStitches, setLocalStitches] = useState(initStitches || 0);
  const [isPaused, setIsPaused] = useState(false);
  const [isEditingRows, setIsEditingRows] = useState(false);
  const [isEditingStitches, setIsEditingStitches] = useState(false);
  const [tempRows, setTempRows] = useState((initRows || 0).toString());
  const [tempStitches, setTempStitches] = useState((initStitches || 0).toString());

  /** UI-only: replace with real BLE state when integrating the hook. */
  const [bleConnected, setBleConnected] = useState(false);
  const [connectedId, setConnectedId] = useState(null); //smart hook device id

  // Bluetooth useEffect
  React.useEffect(() => {
    // initialize bluetooth 
    BleManager.start({ showAlert: false });

    // setting up listeners -> when new count sent, update the screen
    hookService.setupListeners((newCount) => {
      setLocalStitches(newCount);
      setTempStitches(newCount.toString());
      
      // JELLY: idk if this will work, but you can replace this and save to database here
      save({ stitches: newCount });
    });

    return () => {
      // Clean up listener when user leaves the screen
      if (hookService.handlerUpdate) {
        hookService.handlerUpdate.remove();
      }
    };
  }, []);

  //TODO: call this handler in onPress for bluetooth button
  const handleBLEConnection = async () => {
    if (bleConnected) {
        // Handle disconnect
        await BleManager.disconnect(connectedId);
        setBleConnected(false);
        setConnectedId(null);
    } else {
        try {
            Alert.alert(t('counter_ble_title'), "Searching for hook...");
            
            // find and connect to hook
            const id = await hookService.findAndConnect();
            setConnectedId(id);
            
            // start notification
            await hookService.startStreaming(id);
            
            // sync hardware's internal stitch count to whatever is currently on the screen
            await hookService.writeCountToDevice(id, localStitches);
            
            setBleConnected(true);
        } catch (error) {
            console.error(error);
            Alert.alert("Error", "Could not find or connect to Smart_Hook. Is it on?");
        }
    }
};

  //TODO: call this handler in onPress for pause button
  const handleTogglePause = () => {
    const nextPauseState = !isPaused; // toggle pause
    setIsPaused(nextPauseState);
    
    if (nextPauseState) {
      hookService.pause();
    } else {
      hookService.unpause(connectedId); 
    }
  };
  const save = async (updates) => {
    try {
      if (type === 'project') await updateProject(id, updates);
      else await updateSubproject(id, updates);
    } catch (e) { console.error('CounterScreen save error:', e); }
  };

  const handleBack = async () => { await loadProjects(); navigation.goBack(); };

  const handleAddRow = async () => {
    if (isPaused) return;
    const next = localRows + 1;
    setLocalRows(next); setTempRows(next.toString());
    await save({ rows: next });
  };
  const handleRemoveRow = async () => {
    if (isPaused || localRows === 0) return;
    const next = localRows - 1;
    setLocalRows(next); setTempRows(next.toString());
    await save({ rows: next });
  };
  const handleSaveRows = async () => {
    const val = parseInt(tempRows) || 0;
    setLocalRows(val); setIsEditingRows(false);
    await save({ rows: val });
  };

  const handleAddStitch = async () => {
    if (isPaused) return;
    const next = localStitches + 1;
    setLocalStitches(next); setTempStitches(next.toString());
    await save({ stitches: next });
  };
  const handleRemoveStitch = async () => {
    if (isPaused || localStitches === 0) return;
    const next = localStitches - 1;
    setLocalStitches(next); setTempStitches(next.toString());
    await save({ stitches: next });
  };
  const handleSaveStitches = async () => {
    const val = parseInt(tempStitches) || 0;
    setLocalStitches(val); setIsEditingStitches(false);
    await save({ stitches: val });
  };

  const handleResetAll = () => {
    Alert.alert(t('counter_reset_title'), t('counter_reset_msg'), [
      { text: t('counter_reset_cancel'), style: 'cancel' },
      {
        text: t('counter_reset_confirm'), style: 'destructive',
        onPress: async () => {
          setLocalRows(0); setLocalStitches(0);
          setTempRows('0'); setTempStitches('0');
          setIsPaused(false);
          await save({ rows: 0, stitches: 0 });
        }
      }
    ]);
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
        {/* ROW COUNTER */}
        <View style={styles.counterCard}>
          <Text style={styles.counterTitle}>{t('counter_row')}</Text>
          <View style={styles.counterRow}>
            <TouchableOpacity
              style={[styles.btn, styles.btnRed, (localRows === 0 || isPaused) && styles.btnDisabled]}
              onPress={handleRemoveRow}
              disabled={localRows === 0 || isPaused}
            >
              <MaterialCommunityIcons name="minus-circle" size={32} color={(localRows === 0 || isPaused) ? '#aaa' : '#fff'} />
              <Text style={[styles.btnText, (localRows === 0 || isPaused) && styles.btnTextDisabled]}>{t('counter_remove')}</Text>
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
                  <Text style={[styles.countNumber, isPaused && styles.countPaused]}>{localRows}</Text>
                  <Text style={styles.countLabel}>{t('counter_rows')}</Text>
                  <Text style={styles.editHint}>{t('counter_tap_edit')}</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={[styles.btn, styles.btnGreen, isPaused && styles.btnDisabled]} onPress={handleAddRow} disabled={isPaused}>
              <MaterialCommunityIcons name="plus-circle" size={32} color={isPaused ? '#aaa' : '#fff'} />
              <Text style={[styles.btnText, isPaused && styles.btnTextDisabled]}>{t('counter_add')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* STITCH COUNTER */}
        <View style={styles.counterCard}>
          <Text style={styles.counterTitle}>{t('counter_stitch')}</Text>
          <View style={styles.counterRow}>
            <TouchableOpacity
              style={[styles.btn, styles.btnRed, (localStitches === 0 || isPaused) && styles.btnDisabled]}
              onPress={handleRemoveStitch}
              disabled={localStitches === 0 || isPaused}
            >
              <MaterialCommunityIcons name="minus-circle" size={32} color={(localStitches === 0 || isPaused) ? '#aaa' : '#fff'} />
              <Text style={[styles.btnText, (localStitches === 0 || isPaused) && styles.btnTextDisabled]}>{t('counter_remove')}</Text>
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
                  <Text style={[styles.countNumber, isPaused && styles.countPaused]}>{localStitches}</Text>
                  <Text style={styles.countLabel}>{t('counter_stitches')}</Text>
                  <Text style={styles.editHint}>{t('counter_tap_edit')}</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={[styles.btn, styles.btnGreen, isPaused && styles.btnDisabled]} onPress={handleAddStitch} disabled={isPaused}>
              <MaterialCommunityIcons name="plus-circle" size={32} color={isPaused ? '#aaa' : '#fff'} />
              <Text style={[styles.btnText, isPaused && styles.btnTextDisabled]}>{t('counter_add')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* PAUSE / RESET */}
        <View style={styles.bottomRow}>
          <TouchableOpacity style={[styles.btn, styles.btnBlue, isPaused && styles.btnResume]} onPress={() => setIsPaused(!isPaused)}>
            <MaterialCommunityIcons name={isPaused ? 'play-circle' : 'pause-circle'} size={32} color="#fff" />
            <Text style={styles.btnText}>{isPaused ? t('counter_resume') : t('counter_pause')}</Text>
          </TouchableOpacity>

          {isPaused && (
            <View style={styles.pausedBadge}>
              <Text style={styles.pausedText}>{t('counter_paused')}</Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.btn, styles.btnYellow, (localRows === 0 && localStitches === 0) && styles.btnDisabled]}
            onPress={handleResetAll}
            disabled={localRows === 0 && localStitches === 0}
          >
            <MaterialCommunityIcons name="delete-sweep" size={32} color={(localRows === 0 && localStitches === 0) ? '#aaa' : '#fff'} />
            <Text style={[styles.btnText, (localRows === 0 && localStitches === 0) && styles.btnTextDisabled]}>{t('counter_reset')}</Text>
          </TouchableOpacity>
        </View>
        </ScrollView>

        {/* Pinned to bottom of screen (outside scroll) */}
        <View style={styles.bleFooter}>
          <View style={styles.bleCard}>
            <View style={styles.bleHeaderRow}>
              <MaterialCommunityIcons name="bluetooth" size={22} color="#dc267f" />
              <Text style={styles.bleTitle}>{t('counter_ble_title')}</Text>
            </View>
            <View style={styles.bleStatusRow}>
              <View
                style={[styles.bleStatusDot, bleConnected ? styles.bleDotOn : styles.bleDotOff]}
              />
              <Text style={styles.bleStatusText}>
                {bleConnected ? t('counter_ble_status_on') : t('counter_ble_status_off')}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.bleButton, bleConnected && styles.bleButtonSecondary]}
              onPress={() => setBleConnected((c) => !c)}
              activeOpacity={0.85}
            >
              {bleConnected ? (
                <>
                  <MaterialCommunityIcons name="bluetooth-off" size={20} color="#555" />
                  <Text style={styles.bleButtonTextSecondary}>{t('counter_ble_disconnect')}</Text>
                </>
              ) : (
                <>
                  <MaterialCommunityIcons name="bluetooth-connect" size={20} color="#fff" />
                  <Text style={styles.bleButtonText}>{t('counter_ble_connect')}</Text>
                </>
              )}
            </TouchableOpacity>
            <Text style={styles.bleFootnote}>{t('counter_ble_placeholder')}</Text>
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
  langToggle: { width: 40, alignItems: 'flex-end' },
  content: { padding: 16, paddingBottom: 24, flexGrow: 1 },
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
  bleDotOn: { backgroundColor: '#27A37E' },
  bleStatusText: { fontSize: 15, fontWeight: '600', color: '#444', flex: 1 },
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
  bleButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  bleButtonTextSecondary: { color: '#555', fontSize: 16, fontWeight: '700' },
  bleFootnote: { marginTop: 12, fontSize: 12, color: '#999', lineHeight: 17, textAlign: 'center' },
  counterCard: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 16, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8 },
  counterTitle: { fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 16, textAlign: 'center' },
  counterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  countDisplay: { alignItems: 'center', flex: 1 },
  countNumber: { fontSize: 52, fontWeight: 'bold', color: '#dc267f' },
  countPaused: { color: '#ccc' },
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
  btnBlue: { backgroundColor: '#5DA9E9' },
  btnResume: { backgroundColor: '#27A37E' },
  btnYellow: { backgroundColor: '#FDCA40' },
  btnDisabled: { backgroundColor: '#e0e0e0' },
  btnText: { color: '#fff', fontSize: 13, fontWeight: '600', marginTop: 6, textAlign: 'center' },
  btnTextDisabled: { color: '#aaa' },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, gap: 12 },
  pausedBadge: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FF9800', borderRadius: 12, paddingVertical: 10 },
  pausedText: { color: '#fff', fontSize: 12, fontWeight: 'bold', letterSpacing: 1 },
});
