import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fontSize, spacing } from '../theme/tokens';

const LOW_BATTERY = 20;

function getIcon(level) {
  if (level == null) return 'battery-unknown';
  if (level <= 5) return 'battery-alert';
  if (level >= 95) return 'battery';
  return `battery-${Math.max(10, Math.round(level / 10) * 10)}`;
}

function getColor(level) {
  if (level == null) return colors.textFaint;
  if (level <= LOW_BATTERY) return colors.danger;
  if (level <= 50) return colors.warning;
  return colors.success;
}

export default function BatteryIndicator({ level, label = 'Battery', lowText = 'Low battery - please charge the hook' }) {
  const color = getColor(level);

  return (
    <View>
      <View style={styles.row}>
        <MaterialCommunityIcons name={getIcon(level)} size={22} color={color} />
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.value, { color }]}>{level == null ? '--' : `${level}%`}</Text>
      </View>
      {level != null && level <= LOW_BATTERY ? (
        <Text style={styles.warning}>{lowText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: { fontSize: 15, fontWeight: '600', color: colors.text, flex: 1 },
  value: { fontSize: 15, fontWeight: '700' },
  warning: { marginTop: 6, fontSize: fontSize.caption, color: colors.danger },
});