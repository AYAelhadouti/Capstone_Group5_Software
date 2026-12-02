import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export const colors = {
  primary: '#dc267f',
  primaryDark: '#b81d68',
  primarySoft: '#fdeaf3',
  primarySofter: '#fff5f9',
  bg: '#f6f4f7',
  surface: '#ffffff',
  surfaceAlt: '#faf8fb',
  border: '#ece8ee',
  borderStrong: '#ddd6e1',
  text: '#1f1b24',
  textMuted: '#6b6472',
  textFaint: '#9a93a1',
  success: '#27a37e',
  successSoft: '#e6f6f0',
  danger: '#e15554',
  dangerSoft: '#fdecec',
  warning: '#e8932a',
  warningSoft: '#fdf3e6',
  info: '#2f80ed',
  infoSoft: '#eaf2fd',
};

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function StatTile({ icon, value, label, tint = colors.primary, soft = colors.primarySoft }) {
  return (
    <View style={[styles.card, styles.stat]}>
      <View style={[styles.statIcon, { backgroundColor: soft }]}>
        <MaterialCommunityIcons name={icon} size={22} color={tint} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.statValue} numberOfLines={1}>{value}</Text>
        <Text style={styles.statLabel} numberOfLines={2}>{label}</Text>
      </View>
    </View>
  );
}

export function ProgressBar({ value = 0, color = colors.primary, height = 6 }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <View style={[styles.track, { height, borderRadius: height / 2 }]}>
      <View style={{ width: `${pct}%`, height, borderRadius: height / 2, backgroundColor: color }} />
    </View>
  );
}

export function SectionTitle({ title, right }) {
  return (
    <View style={styles.sectionTitleRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {right}
    </View>
  );
}

export function Button({ label, icon, onPress, variant = 'primary', disabled, style, small }) {
  const solid = variant === 'primary';
  const fg = solid ? '#fff' : colors.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        small && styles.btnSmall,
        solid ? styles.btnPrimary : styles.btnSecondary,
        pressed && { opacity: 0.85 },
        disabled && { opacity: 0.5 },
        style,
      ]}
    >
      {icon ? <MaterialCommunityIcons name={icon} size={small ? 16 : 18} color={fg} /> : null}
      <Text style={[styles.btnText, small && styles.btnTextSmall, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

const shadow = {
  shadowColor: '#1f1b24',
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.06,
  shadowRadius: 3,
  elevation: 1,
};

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, ...shadow },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  statIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontSize: 22, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  statLabel: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  track: { backgroundColor: colors.bg, overflow: 'hidden', width: '100%' },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 42, paddingHorizontal: 18, borderRadius: 12 },
  btnSmall: { height: 34, paddingHorizontal: 12, borderRadius: 10, gap: 6 },
  btnPrimary: { backgroundColor: colors.primary },
  btnSecondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
  btnText: { fontSize: 15, fontWeight: '700' },
  btnTextSmall: { fontSize: 13.5 },
});
