import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Card, Button, List, ActivityIndicator } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import bleService from '../ble/SmartHookService';
import useStore from '../store/useStore';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageToggle from '../components/LanguageToggle';
import { colors, spacing, fontSize } from '../theme/tokens';

export default function ConnectScreen() {
  const [isScanning, setIsScanning] = useState(false);
  const [devices, setDevices] = useState([]);
  const isConnected = useStore(state => state.isConnected);
  const deviceName = useStore(state => state.deviceName);
  const setConnected = useStore(state => state.setConnected);
  const { t } = useLanguage();

  const startScan = async () => {
    setIsScanning(true);
    setDevices([]);
    try {
      if (typeof bleService.findAndConnect === 'function') {
        const peripheralId = await bleService.findAndConnect();
        const fallbackDevice = { id: peripheralId, name: 'Smart_Hook', rssi: '--' };
        setDevices([fallbackDevice]);
        setConnected(true, fallbackDevice.name);
      }
    } catch (error) {
      console.error('BLE scan/connect failed:', error);
    } finally {
      setIsScanning(false);
    }
  };
  const stopScan = () => {
    if (typeof bleService.stopScan === 'function') bleService.stopScan();
    setIsScanning(false);
  };
  const connectToDevice = async (device) => {
    try {
      if (typeof bleService.connectToDevice === 'function') {
        await bleService.connectToDevice(device);
      }
      setConnected(true, device?.name || 'Smart_Hook');
      setIsScanning(false);
    } catch (error) {
      console.error('BLE connect failed:', error);
    }
  };
  const disconnect = async () => {
    try {
      if (typeof bleService.disconnect === 'function') {
        await bleService.disconnect();
      }
      setConnected(false, null);
    } catch (error) {
      console.error('BLE disconnect failed:', error);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.langRow}><LanguageToggle /></View>

      <Card style={styles.statusCard}>
        <Card.Content>
          <View style={styles.statusHeader}>
            <MaterialCommunityIcons name={isConnected ? 'bluetooth-connected' : 'bluetooth-off'} size={32} color={isConnected ? colors.success : colors.textMuted} />
            <View style={styles.statusText}>
              <Text style={styles.statusTitle}>{isConnected ? 'Connected' : 'Disconnected'}</Text>
              <Text style={styles.statusSubtitle}>{isConnected ? deviceName : 'No hook connected'}</Text>
            </View>
          </View>
          {isConnected ? (
            <Button mode="outlined" onPress={disconnect} style={styles.actionButton} icon="bluetooth-off">Disconnect</Button>
          ) : (
            <Button mode="contained" onPress={isScanning ? stopScan : startScan} style={styles.actionButton} icon={isScanning ? 'stop' : 'bluetooth'} loading={isScanning}>
              {isScanning ? 'Scanning...' : 'Scan for Hook'}
            </Button>
          )}
        </Card.Content>
      </Card>

      {isScanning && (
        <Card style={styles.scanningCard}>
          <Card.Content style={styles.scanningContent}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.scanningText}>Looking for crochet hook...</Text>
            <Text style={styles.scanningHint}>Make sure your hook is powered on and in pairing mode</Text>
          </Card.Content>
        </Card>
      )}

      {devices.length > 0 && (
        <Card style={styles.devicesCard}>
          <Card.Title title="Available Devices" />
          <Card.Content>
            <List.Section>
              {devices.map((device) => (
                <List.Item
                  key={device.id}
                  title={device.name || 'Unknown Device'}
                  description={`RSSI: ${device.rssi} dBm`}
                  left={props => <List.Icon {...props} icon="hook" />}
                  right={props => <Button mode="contained" compact onPress={() => connectToDevice(device)}>Connect</Button>}
                />
              ))}
            </List.Section>
          </Card.Content>
        </Card>
      )}

      <Card style={styles.infoCard}>
        <Card.Title title="Connection Guide" left={(props) => <MaterialCommunityIcons {...props} name="help-circle" />} />
        <Card.Content>
          <List.Item title="1. Power on your smart hook" description="Make sure batteries are charged" left={props => <List.Icon {...props} icon="power" />} />
          <List.Item title="2. Enable pairing mode" description="Press and hold the pairing button" left={props => <List.Icon {...props} icon="bluetooth" />} />
          <List.Item title="3. Scan for devices" description="Tap 'Scan for Hook' above" left={props => <List.Icon {...props} icon="magnify" />} />
          <List.Item title="4. Connect and start crocheting!" description="Stitches will auto-count" left={props => <List.Icon {...props} icon="check-circle" />} />
        </Card.Content>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  langRow: { flexDirection: 'row', justifyContent: 'flex-end', padding: spacing.md, paddingBottom: 0 },
  statusCard: { margin: spacing.xl, elevation: 4 },
  statusHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.xl },
  statusText: { marginLeft: 15 },
  statusTitle: { fontSize: 20, fontWeight: 'bold', color: colors.text },
  statusSubtitle: { fontSize: fontSize.body, color: colors.textMuted },
  actionButton: { marginTop: 10 },
  scanningCard: { marginHorizontal: spacing.xl, marginBottom: spacing.xl },
  scanningContent: { alignItems: 'center', paddingVertical: 30 },
  scanningText: { marginTop: 15, fontSize: fontSize.bodyLg, color: colors.text },
  scanningHint: { marginTop: spacing.sm, fontSize: fontSize.caption, color: colors.textMuted, textAlign: 'center' },
  devicesCard: { marginHorizontal: spacing.xl, marginBottom: spacing.xl },
  infoCard: { margin: spacing.xl, marginBottom: 40 },
});
