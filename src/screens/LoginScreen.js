import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, SafeAreaView, StatusBar,
  Alert, ScrollView, ActivityIndicator, Image,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageToggle from '../components/LanguageToggle';
import { colors, fontSize, radius, spacing } from '../theme/tokens';
import Mainlogo from '../../assets/Mainlogo.png';

export default function LoginScreen({ navigation }) {
  const { login, needsVerification, pendingEmail, resendVerificationEmail } = useAuth();
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (pendingEmail) setEmail(pendingEmail);
  }, [pendingEmail]);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert(t('login_error_title'), t('login_error_fields'));
      return;
    }
    if (!email.includes('@') || !email.includes('.')) {
      Alert.alert(t('login_error_title'), t('login_error_email'));
      return;
    }
    setIsLoading(true);
    try {
      const result = await login(email, password);
      if (result.success) {
        Alert.alert('✓', t('login_success'));
      } else if (result.requiresVerification) {
        Alert.alert(
          t('login_unverified_title'),
          t('login_unverified_msg'),
          [
            { text: t('login_resend'), onPress: () => handleResendVerification(result.email || email) },
            { text: t('login_verify_now'), onPress: () => navigation.navigate('EmailVerification', { email: result.email || email }) },
            { text: t('login_ok'), style: 'cancel' },
          ]
        );
      } else {
        Alert.alert(t('login_error_title'), result.message || t('login_error_occurred'));
      }
    } catch (error) {
      Alert.alert(t('login_error_title'), t('login_error_occurred'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerification = async (emailToResend) => {
    if (!emailToResend) { Alert.alert(t('login_error_title'), 'Email not specified'); return; }
    setResending(true);
    try {
      const result = await resendVerificationEmail(emailToResend);
      if (result.success) {
        Alert.alert(t('login_resend_title'), t('login_resend_msg'), [
          { text: t('login_ok'), onPress: () => navigation.navigate('EmailVerification', { email: emailToResend }) }
        ]);
      } else {
        Alert.alert(t('login_error_title'), result.message || t('login_resend_error'));
      }
    } catch {
      Alert.alert(t('login_error_title'), t('login_resend_error'));
    } finally {
      setResending(false);
    }
  };

  const handleForgotPassword = () => {
    Alert.prompt(
      t('login_forgot_title'),
      t('login_forgot_msg'),
      [
        { text: t('login_forgot_cancel'), style: 'cancel' },
        {
          text: t('login_forgot_send'),
          onPress: async (e) => {
            if (!e || !e.includes('@')) { Alert.alert(t('login_error_title'), t('login_forgot_invalid')); return; }
            Alert.alert(t('login_forgot_info'), t('login_forgot_coming'));
          }
        }
      ],
      'plain-text',
      email
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardView}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.langRow}>
            <LanguageToggle />
          </View>

          <View style={styles.header}>
            <Image source={Mainlogo} style={styles.logoImage} resizeMode="contain" />
            <Text style={styles.title}>{t('login_title')}</Text>
            <Text style={styles.subtitle}>{t('login_subtitle')}</Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.formTitle}>{t('login_form_title')}</Text>

            <View style={styles.inputContainer}>
              <MaterialCommunityIcons name="email" size={24} color={colors.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder={t('login_email_placeholder')}
                placeholderTextColor={colors.textFaint}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isLoading}
              />
            </View>

            <View style={styles.inputContainer}>
              <MaterialCommunityIcons name="lock" size={24} color={colors.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder={t('login_password_placeholder')}
                placeholderTextColor={colors.textFaint}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                editable={!isLoading}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.passwordToggle} disabled={isLoading}>
                <MaterialCommunityIcons name={showPassword ? 'eye-off' : 'eye'} size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.forgotPassword} onPress={handleForgotPassword} disabled={isLoading}>
              <Text style={styles.forgotPasswordText}>{t('login_forgot_password')}</Text>
            </TouchableOpacity>

            {needsVerification && pendingEmail && (
              <View style={styles.verificationBanner}>
                <MaterialCommunityIcons name="email-alert" size={20} color={colors.primary} />
                <Text style={styles.verificationText}>
                  {t('login_verification_banner')}
                  <Text style={styles.resendLink} onPress={() => handleResendVerification(pendingEmail)}>
                    {t('login_resend_link')}
                  </Text>
                </Text>
              </View>
            )}

            <TouchableOpacity style={[styles.loginButton, isLoading && styles.loginButtonDisabled]} onPress={handleLogin} disabled={isLoading}>
              {isLoading ? (
                <ActivityIndicator color={colors.onPrimary} />
              ) : (
                <>
                  <MaterialCommunityIcons name="login" size={20} color={colors.onPrimary} />
                  <Text style={styles.loginButtonText}>{t('login_sign_in_btn')}</Text>
                </>
              )}
            </TouchableOpacity>

            <View style={styles.separator}>
              <View style={styles.separatorLine} />
              <Text style={styles.separatorText}>{t('login_or')}</Text>
              <View style={styles.separatorLine} />
            </View>

            <TouchableOpacity style={styles.registerButton} onPress={() => navigation.navigate('Register')} disabled={isLoading}>
              <MaterialCommunityIcons name="account-plus" size={20} color={colors.primary} />
              <Text style={styles.registerButtonText}>{t('login_create_account')}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {resending && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>{t('login_loading_email')}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  keyboardView: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: spacing.xxl, paddingVertical: 40, justifyContent: 'center' },
  langRow: { alignItems: 'flex-end', marginBottom: spacing.sm },
  header: { alignItems: 'center', marginBottom: 50 },
  logoImage: { width: 120, height: 120 },
  title: { fontSize: 36, fontWeight: 'bold', color: colors.text, marginTop: spacing.xl },
  subtitle: { fontSize: fontSize.bodyLg, color: colors.textMuted, marginTop: spacing.sm, textAlign: 'center' },
  form: { backgroundColor: colors.surface, borderRadius: 20, padding: spacing.xxl, shadowColor: colors.text, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 3 },
  formTitle: { fontSize: 24, fontWeight: 'bold', color: colors.text, marginBottom: spacing.xxl, textAlign: 'center' },
  inputContainer: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.md, marginBottom: spacing.lg, backgroundColor: colors.surfaceAlt },
  inputIcon: { marginLeft: spacing.lg, marginRight: spacing.md },
  input: { flex: 1, height: 56, fontSize: fontSize.bodyLg, color: colors.text, paddingRight: spacing.lg },
  passwordToggle: { padding: spacing.lg },
  forgotPassword: { alignSelf: 'flex-end', marginBottom: spacing.xxl },
  forgotPasswordText: { color: colors.primary, fontSize: fontSize.body, fontWeight: '500' },
  verificationBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.warningSoft, padding: spacing.md, borderRadius: radius.sm, marginBottom: spacing.lg, gap: spacing.sm },
  verificationText: { flex: 1, fontSize: fontSize.body, color: colors.warning },
  resendLink: { color: colors.primary, fontWeight: 'bold', textDecorationLine: 'underline' },
  loginButton: { backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 56, borderRadius: radius.md, marginBottom: spacing.lg, gap: spacing.md },
  loginButtonDisabled: { backgroundColor: colors.primaryLight },
  loginButtonText: { color: colors.onPrimary, fontSize: fontSize.title, fontWeight: 'bold' },
  separator: { flexDirection: 'row', alignItems: 'center', marginVertical: spacing.xxl },
  separatorLine: { flex: 1, height: 1, backgroundColor: colors.border },
  separatorText: { marginHorizontal: spacing.lg, color: colors.textFaint, fontSize: fontSize.body },
  registerButton: { borderWidth: 2, borderColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 56, borderRadius: radius.md, marginBottom: spacing.lg, gap: spacing.md },
  registerButtonText: { color: colors.primary, fontSize: fontSize.title, fontWeight: 'bold' },
  loadingOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.9)', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
  loadingText: { marginTop: spacing.md, fontSize: fontSize.bodyLg, color: colors.primary, fontWeight: '500' },
});
