import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useLanguage } from '../contexts/LanguageContext';
import { colors } from '../theme/tokens';

export default function LanguageToggle({ style, dark = false }) {
  const { toggleLanguage, t } = useLanguage();

  return (
    <TouchableOpacity
      onPress={toggleLanguage}
      style={[styles.btn, dark ? styles.btnDark : styles.btnLight, style]}
      activeOpacity={0.75}
    >
      <Text style={[styles.label, dark ? styles.labelDark : styles.labelLight]}>
        {t('langButton')}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnLight: {
    borderColor: colors.primary,
    backgroundColor: 'transparent',
  },
  btnDark: {
    borderColor: colors.onPrimary,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  labelLight: {
    color: colors.primary,
  },
  labelDark: {
    color: colors.onPrimary,
  },
});
