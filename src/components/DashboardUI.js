import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors, fontSize, radius, shadow, spacing } from '../theme/tokens';

export { colors };

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function ScreenHeader({ title, onBack, right }) {
  const navigation = useNavigation();
  const handleBack = onBack ?? (() => navigation.goBack());
  return (
    <View style={styles.header}>
      <TouchableOpacity style={styles.headerBack} onPress={handleBack} hitSlop={8}>
        <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
      </TouchableOpacity>
      <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
      <View style={styles.headerRight}>{right}</View>
    </View>
  );
}

export function LoadingState({ label }) {
  return (
    <View style={styles.centered}>
      <ActivityIndicator size="large" color={colors.primary} />
      {label ? <Text style={styles.mutedText}>{label}</Text> : null}
    </View>
  );
}

export function EmptyState({ icon, title, text, action }) {
  return (
    <View style={styles.empty}>
      {icon ? <MaterialCommunityIcons name={icon} size={64} color={colors.borderStrong} /> : null}
      {title ? <Text style={styles.emptyTitle}>{title}</Text> : null}
      {text ? <Text style={styles.emptyText}>{text}</Text> : null}
      {action}
    </View>
  );
}

export function StatTile({ icon, value, label, tint = colors.primary, soft = colors.primarySoft }) {
  return (
    <View style={[styles.card, styles.stat]}>
      <View style={[styles.statIcon, { backgroundColor: soft }]}>
        <MaterialCommunityIcons name={icon} size={22} color={tint} />
      </View>
      <View style={styles.flexShrink}>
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
  const fg = solid ? colors.onPrimary : colors.text;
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

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    ...shadow,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerBack: { padding: spacing.sm },
  headerTitle: { flex: 1, fontSize: fontSize.title, fontWeight: '700', color: colors.text, marginHorizontal: spacing.sm },
  headerRight: { minWidth: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xxl, gap: spacing.md },
  mutedText: { fontSize: fontSize.bodyLg, color: colors.textMuted },
  empty: {
    alignItems: 'center',
    padding: spacing.xxl,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  emptyTitle: { fontSize: fontSize.title, fontWeight: '700', color: colors.text, marginTop: spacing.sm, textAlign: 'center' },
  emptyText: { fontSize: fontSize.body, color: colors.textMuted, textAlign: 'center', lineHeight: 20, marginBottom: spacing.sm },
  flexShrink: { flex: 1, minWidth: 0 },

  stat: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  statIcon: { width: 42, height: 42, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontSize: 22, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  statLabel: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: 1 },

  track: { backgroundColor: colors.bg, overflow: 'hidden', width: '100%' },

  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.text },

  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 42,
    paddingHorizontal: 18,
    borderRadius: radius.md,
  },
  btnSmall: { height: 34, paddingHorizontal: spacing.md, borderRadius: 10, gap: 6 },
  btnPrimary: { backgroundColor: colors.primary },
  btnSecondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
  btnText: { fontSize: 15, fontWeight: '700' },
  btnTextSmall: { fontSize: 13.5 },
});
