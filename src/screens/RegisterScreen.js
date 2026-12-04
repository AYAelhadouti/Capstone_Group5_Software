import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, SafeAreaView, StatusBar, Alert,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageToggle from '../components/LanguageToggle';
import { colors, fontSize, radius, spacing } from '../theme/tokens';

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const { t } = useLanguage();
  const [formData, setFormData] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({ email: '', password: '', confirmPassword: '', name: '' });
  const [isEmailValid, setIsEmailValid] = useState(false);
  const [touchedFields, setTouchedFields] = useState({ name: false, email: false, password: false, confirmPassword: false });

  const validateEmail = (email) => {
    if (!email.trim()) {
      setErrors(prev => ({ ...prev, email: t('register_error_email_required') }));
      setIsEmailValid(false); return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setErrors(prev => ({ ...prev, email: t('register_error_email_invalid') }));
      setIsEmailValid(false); return false;
    }
    setErrors(prev => ({ ...prev, email: '' }));
    setIsEmailValid(true); return true;
  };

  const validateField = (field, value) => {
    switch (field) {
      case 'name': return value.trim().length > 0;
      case 'password': return value.length >= 6;
      case 'confirmPassword': return value === formData.password && value.length > 0;
      default: return true;
    }
  };

  const handleRegister = async () => {
    setTouchedFields({ name: true, email: true, password: true, confirmPassword: true });
    setErrors({ email: '', password: '', confirmPassword: '', name: '' });
    const nameValid = validateField('name', formData.name);
    const emailValid = validateEmail(formData.email);
    const passwordValid = validateField('password', formData.password);
    const confirmPasswordValid = validateField('confirmPassword', formData.confirmPassword);
    if (!nameValid || !emailValid || !passwordValid || !confirmPasswordValid) {
      Alert.alert(t('register_error_title'), t('register_error_fields')); return;
    }
    setIsLoading(true);
    try {
      const result = await register(formData.email.toLowerCase(), formData.password, formData.name);
      if (result.success) {
        if (result.requiresVerification) {
          setTimeout(() => navigation.replace('OTPVerification', { email: formData.email.toLowerCase(), isSignUp: true }), 100);
        } else { navigation.replace('Login'); }
      } else {
        let errorMessage = result.message || t('register_error_fields');
        if (result.message?.includes('User already registered')) errorMessage = 'This email is already in use. Please sign in.';
        Alert.alert(t('register_error_title'), errorMessage);
        setIsLoading(false);
      }
    } catch (error) {
      Alert.alert(t('register_error_title'), 'An error occurred');
      setIsLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setTouchedFields(prev => ({ ...prev, [field]: true }));
    switch (field) {
      case 'email': validateEmail(value); break;
      case 'password':
        if (value.length > 0 && value.length < 6) setErrors(prev => ({ ...prev, password: t('register_error_password_short') }));
        else setErrors(prev => ({ ...prev, password: '' }));
        if (formData.confirmPassword) {
          if (value !== formData.confirmPassword) setErrors(prev => ({ ...prev, confirmPassword: t('register_error_password_match') }));
          else setErrors(prev => ({ ...prev, confirmPassword: '' }));
        }
        break;
      case 'confirmPassword':
        if (value && value !== formData.password) setErrors(prev => ({ ...prev, confirmPassword: t('register_error_password_match') }));
        else setErrors(prev => ({ ...prev, confirmPassword: '' }));
        break;
      case 'name':
        if (!value.trim()) setErrors(prev => ({ ...prev, name: t('register_error_name') }));
        else setErrors(prev => ({ ...prev, name: '' }));
        break;
    }
  };

  const handleBlur = (field) => {
    setTouchedFields(prev => ({ ...prev, [field]: true }));
    switch (field) {
      case 'name': if (!formData.name.trim()) setErrors(prev => ({ ...prev, name: t('register_error_name') })); break;
      case 'email':
        if (!formData.email.trim()) setErrors(prev => ({ ...prev, email: t('register_error_email_required') }));
        else validateEmail(formData.email);
        break;
      case 'password':
        if (formData.password && formData.password.length < 6) setErrors(prev => ({ ...prev, password: t('register_error_password_short') }));
        break;
    }
  };

  const isFormValid = () =>
    formData.name.trim() && isEmailValid && formData.password.length >= 6 && formData.confirmPassword === formData.password;

  const pwStrengthLabel = () => {
    if (formData.password.length < 6) return t('language') === 'fr' ? 'Faible' : 'Weak';
    if (formData.password.length < 10) return t('language') === 'fr' ? 'Moyen' : 'Medium';
    return t('language') === 'fr' ? 'Fort' : 'Strong';
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardView}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} disabled={isLoading}>
              <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={styles.title}>{t('register_title')}</Text>
            <LanguageToggle />
          </View>

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                {t('register_name_placeholder')} <Text style={styles.required}>*</Text>
              </Text>
              <View style={[styles.inputContainer, touchedFields.name && errors.name && styles.inputContainerError]}>
                <MaterialCommunityIcons name="account" size={20} color={colors.textFaint} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder={t('register_name_placeholder')}
                  value={formData.name}
                  onChangeText={(v) => handleInputChange('name', v)}
                  onBlur={() => handleBlur('name')}
                  editable={!isLoading}
                />
                {touchedFields.name && formData.name.trim() && !errors.name && (
                  <MaterialCommunityIcons name="check-circle" size={20} color={colors.success} style={styles.validationIcon} />
                )}
              </View>
              {touchedFields.name && errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email <Text style={styles.required}>*</Text></Text>
              <View style={[styles.inputContainer, touchedFields.email && errors.email && styles.inputContainerError, touchedFields.email && isEmailValid && styles.inputContainerSuccess]}>
                <MaterialCommunityIcons name="email" size={20} color={colors.textFaint} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder={t('register_email_placeholder')}
                  value={formData.email}
                  onChangeText={(v) => handleInputChange('email', v)}
                  onBlur={() => handleBlur('email')}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  editable={!isLoading}
                />
                {touchedFields.email && isEmailValid && <MaterialCommunityIcons name="check-circle" size={20} color={colors.success} style={styles.validationIcon} />}
                {touchedFields.email && errors.email && <MaterialCommunityIcons name="alert-circle" size={20} color={colors.danger} style={styles.validationIcon} />}
              </View>
              {touchedFields.email && errors.email
                ? <Text style={styles.errorText}>{errors.email}</Text>
                : touchedFields.email && isEmailValid
                  ? <Text style={styles.successText}>✓ Email valide</Text>
                  : <Text style={styles.hintText}>Exemple: nom@domaine.com</Text>}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                {t('register_password_placeholder')} <Text style={styles.required}>*</Text>
              </Text>
              <View style={[styles.inputContainer, touchedFields.password && errors.password && styles.inputContainerError]}>
                <MaterialCommunityIcons name="lock" size={20} color={colors.textFaint} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder={t('register_password_placeholder')}
                  value={formData.password}
                  onChangeText={(v) => handleInputChange('password', v)}
                  onBlur={() => handleBlur('password')}
                  secureTextEntry={!showPassword}
                  editable={!isLoading}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} disabled={isLoading}>
                  <MaterialCommunityIcons name={showPassword ? 'eye-off' : 'eye'} size={20} color={colors.textFaint} style={styles.validationIcon} />
                </TouchableOpacity>
              </View>
              {touchedFields.password && errors.password
                ? <Text style={styles.errorText}>{errors.password}</Text>
                : formData.password.length >= 6
                  ? <Text style={styles.successText}>✓ {t('register_error_password_short').replace('must be at least 6 characters', 'valid')}</Text>
                  : <Text style={styles.hintText}>{t('register_error_password_short')}</Text>}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                {t('register_confirm_placeholder')} <Text style={styles.required}>*</Text>
              </Text>
              <View style={[styles.inputContainer, touchedFields.confirmPassword && errors.confirmPassword && styles.inputContainerError]}>
                <MaterialCommunityIcons name="lock-check" size={20} color={colors.textFaint} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder={t('register_confirm_placeholder')}
                  value={formData.confirmPassword}
                  onChangeText={(v) => handleInputChange('confirmPassword', v)}
                  secureTextEntry={!showConfirmPassword}
                  editable={!isLoading}
                />
                <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} disabled={isLoading}>
                  <MaterialCommunityIcons name={showConfirmPassword ? 'eye-off' : 'eye'} size={20} color={colors.textFaint} style={styles.validationIcon} />
                </TouchableOpacity>
              </View>
              {touchedFields.confirmPassword && errors.confirmPassword
                ? <Text style={styles.errorText}>{errors.confirmPassword}</Text>
                : formData.confirmPassword && formData.password === formData.confirmPassword
                  ? <Text style={styles.successText}>✓ {t('register_error_password_match').replace('do not match', 'match')}</Text>
                  : null}
            </View>

            {formData.password.length > 0 && (
              <View style={styles.passwordStrength}>
                <View style={[styles.strengthBar, {
                  backgroundColor: formData.password.length < 6 ? colors.danger : formData.password.length < 10 ? colors.warning : colors.success,
                  width: formData.password.length < 6 ? '33%' : formData.password.length < 10 ? '66%' : '100%'
                }]} />
                <Text style={styles.strengthText}>{pwStrengthLabel()}</Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.registerButton, (!isFormValid() || isLoading) && styles.registerButtonDisabled]}
              onPress={handleRegister}
              disabled={!isFormValid() || isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color={colors.onPrimary} />
              ) : (
                <>
                  <MaterialCommunityIcons name="account-plus" size={20} color={colors.onPrimary} />
                  <Text style={styles.registerButtonText}>{t('register_btn')}</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.loginLink} onPress={() => navigation.navigate('Login')} disabled={isLoading}>
              <Text style={styles.loginLinkText}>
                {t('register_have_account')} <Text style={styles.loginLinkBold}>{t('register_sign_in')}</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  keyboardView: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: spacing.xl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  backButton: { padding: spacing.sm },
  title: { fontSize: fontSize.title, fontWeight: '600', color: colors.text },
  form: { padding: spacing.xl },
  inputGroup: { marginBottom: spacing.xl },
  label: { fontSize: fontSize.body, fontWeight: '600', color: colors.text, marginBottom: spacing.sm, marginLeft: spacing.xs },
  required: { color: colors.danger },
  inputContainer: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.surfaceAlt, paddingHorizontal: spacing.md },
  inputContainerError: { borderColor: colors.danger, borderWidth: 1, backgroundColor: colors.dangerSoft },
  inputContainerSuccess: { borderColor: colors.success, backgroundColor: colors.successSoft },
  inputIcon: { marginRight: spacing.sm },
  input: { flex: 1, paddingVertical: 14, fontSize: 15, color: colors.text },
  validationIcon: { marginLeft: spacing.sm },
  errorText: { color: colors.danger, fontSize: 13, marginTop: 6, marginLeft: spacing.xs },
  successText: { color: colors.success, fontSize: 13, marginTop: 6, marginLeft: spacing.xs, fontWeight: '500' },
  hintText: { color: colors.textFaint, fontSize: fontSize.caption, marginTop: 6, marginLeft: spacing.xs, fontStyle: 'italic' },
  passwordStrength: { marginTop: spacing.sm, marginBottom: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  strengthBar: { height: 4, borderRadius: 2, flex: 1 },
  strengthText: { fontSize: fontSize.caption, color: colors.textMuted, width: 50 },
  registerButton: { backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.lg, borderRadius: radius.md, marginTop: spacing.xxl, marginBottom: spacing.lg, gap: spacing.sm, shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
  registerButtonDisabled: { shadowOpacity: 0.1, elevation: 2 },
  registerButtonText: { color: colors.onPrimary, fontSize: fontSize.bodyLg, fontWeight: '600' },
  loginLink: { alignItems: 'center', padding: spacing.md },
  loginLinkText: { fontSize: 15, color: colors.textMuted },
  loginLinkBold: { color: colors.primary, fontWeight: '600' },
});
