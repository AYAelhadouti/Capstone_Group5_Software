import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  SafeAreaView, Alert, ActivityIndicator, KeyboardAvoidingView,
  Platform, ScrollView,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import { colors, fontSize, radius, spacing } from '../theme/tokens';

export default function ForgotPasswordScreen({ navigation }) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSave = async () => {
    if (!password || !confirmPassword) {
      Alert.alert('Error', 'Please fill in both fields.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match.');
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      Alert.alert(
        '✓ Password Updated',
        'Your password has been changed successfully.',
        [{ text: 'OK', onPress: () => navigation.navigate('Main') }]
      );
    } catch (error) {
      Alert.alert('Error', error.message || 'Could not update password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} disabled={isLoading}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
          </TouchableOpacity>

          <MaterialCommunityIcons name="lock-reset" size={64} color={colors.primary} style={styles.icon} />
          <Text style={styles.title}>Change Password</Text>
          <Text style={styles.subtitle}>Enter and confirm your new password.</Text>

          <View style={styles.inputRow}>
            <MaterialCommunityIcons name="lock" size={20} color={colors.textFaint} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="New password"
              placeholderTextColor={colors.textFaint}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              editable={!isLoading}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              <MaterialCommunityIcons name={showPassword ? 'eye-off' : 'eye'} size={20} color={colors.textFaint} />
            </TouchableOpacity>
          </View>

          <View style={styles.inputRow}>
            <MaterialCommunityIcons name="lock-check" size={20} color={colors.textFaint} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Confirm new password"
              placeholderTextColor={colors.textFaint}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!showConfirm}
              editable={!isLoading}
            />
            <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)}>
              <MaterialCommunityIcons name={showConfirm ? 'eye-off' : 'eye'} size={20} color={colors.textFaint} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.primaryBtn, isLoading && styles.btnDisabled]}
            onPress={handleSave}
            disabled={isLoading}
          >
            {isLoading ? <ActivityIndicator color={colors.onPrimary} /> : (
              <>
                <MaterialCommunityIcons name="content-save" size={18} color={colors.onPrimary} />
                <Text style={styles.primaryBtnText}>Save New Password</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.cancelBtn} onPress={() => navigation.goBack()} disabled={isLoading}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  content: { flexGrow: 1, padding: spacing.xxl, paddingTop: spacing.lg },
  backBtn: { padding: spacing.sm, alignSelf: 'flex-start', marginBottom: spacing.sm },
  icon: { alignSelf: 'center', marginBottom: 20, marginTop: 16 },
  title: { fontSize: 26, fontWeight: 'bold', color: colors.text, textAlign: 'center', marginBottom: 10 },
  subtitle: { fontSize: 15, color: colors.textMuted, textAlign: 'center', marginBottom: 32, lineHeight: 22 },
  inputRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: colors.borderStrong, borderRadius: radius.md, paddingHorizontal: 14, marginBottom: spacing.lg, backgroundColor: colors.surfaceAlt },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, height: 52, fontSize: fontSize.bodyLg, color: colors.text },
  primaryBtn: { backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.lg, borderRadius: radius.md, marginTop: spacing.sm, gap: 10 },
  btnDisabled: { opacity: 0.6 },
  primaryBtnText: { color: colors.onPrimary, fontSize: 17, fontWeight: 'bold' },
  cancelBtn: { alignItems: 'center', marginTop: spacing.lg },
  cancelText: { color: colors.textFaint, fontSize: 15 },
});