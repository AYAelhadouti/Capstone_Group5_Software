import { MD3LightTheme } from 'react-native-paper';
import { colors } from './tokens';

const paperTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: colors.primary,
    onPrimary: colors.onPrimary,
    primaryContainer: colors.primarySoft,
    onPrimaryContainer: colors.primaryDark,
    secondary: colors.primary,
    onSecondary: colors.onPrimary,
    secondaryContainer: colors.primarySoft,
    onSecondaryContainer: colors.primaryDark,
    tertiary: colors.primary,
    onTertiary: colors.onPrimary,
    tertiaryContainer: colors.primarySoft,
    onTertiaryContainer: colors.primaryDark,
    surfaceVariant: colors.primarySofter,
    onSurfaceVariant: colors.textMuted,
    outline: colors.borderStrong,
    outlineVariant: colors.border,
    inversePrimary: colors.primaryLight,
    elevation: {
      ...MD3LightTheme.colors.elevation,
      level1: colors.primarySofter,
      level2: colors.primarySofter,
      level3: colors.primarySoft,
    },
  },
};

export const PINK_RIPPLE = 'rgba(220, 38, 127, 0.12)';
export default paperTheme;
