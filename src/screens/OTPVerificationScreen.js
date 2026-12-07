import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageToggle from '../components/LanguageToggle';
import { colors, fontSize, radius, spacing } from '../theme/tokens';

export default function OTPVerificationScreen({ navigation, route }) {
  const { user, signInWithOTP } = useAuth();
  const { t, language } = useLanguage();
  const [otp, setOtp] = useState(['', '', '', '', '', '', '', '']);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [verified, setVerified] = useState(false);
  const inputRefs = useRef([]);

  const email = route.params?.email;
  const isSignUp = route.params?.isSignUp || false;

  useEffect(() => {
    if (!email) {
      Alert.alert('Error', 'Email missing. Going back to registration.', [{ text: 'OK', onPress: () => navigation.replace('Register') }]);
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) { clearInterval(interval); setCanResend(true); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (verified) {
      const t2 = setTimeout(() => {
        navigation.replace(isSignUp ? 'Onboarding' : 'Main');
      }, 2000);
      return () => clearTimeout(t2);
    }
  }, [verified, isSignUp]);

  const handleOtpChange = (text, index) => {
    const sanitized = text.replace(/[^0-9]/g, '');
    const newOtp = [...otp];
    newOtp[index] = sanitized;
    setOtp(newOtp);
    if (sanitized && index < 7) inputRefs.current[index + 1].focus();
  };

  const handleKeyPress = (e, index) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) inputRefs.current[index - 1].focus();
  };

  const verifyOTP = async () => {
    const otpCode = otp.join('');
    if (otpCode.length !== 8) { Alert.alert('Error', language === 'fr' ? 'Veuillez entrer le code à 8 chiffres' : 'Please enter the 8-digit code'); return; }
    setVerifying(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({ email, token: otpCode, type: isSignUp ? 'signup' : 'email' });
      if (error) throw error;
      if (data) { setVerified(true); Alert.alert('✓', language === 'fr' ? 'Email vérifié avec succès!' : 'Email verified successfully!'); }
    } catch (error) {
      Alert.alert('Error', error.message === 'Token has expired or is invalid'
        ? (language === 'fr' ? 'Le code a expiré.' : 'Code expired. Request a new one.')
        : (language === 'fr' ? 'Code invalide.' : 'Invalid code. Please try again.'));
      setOtp(['', '', '', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally { setVerifying(false); }
  };

  const resendOTP = async () => {
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({ type: isSignUp ? 'signup' : 'email_change', email });
      if (error) throw error;
      setTimer(60); setCanResend(false);
      Alert.alert('📧', language === 'fr' ? 'Un nouveau code vous a été envoyé.' : 'A new code has been sent to your email.');
    } catch (error) { Alert.alert('Error', error.message); }
    finally { setResending(false); }
  };

  const formatTime = (s) => `${Math.floor(s / 60)}:${(s % 60 < 10 ? '0' : '')}${s % 60}`;

  if (verified) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={styles.successTitle}>{language === 'fr' ? 'Email vérifié!' : 'Email Verified!'}</Text>
        <Text style={styles.successText}>{language === 'fr' ? 'Votre email a été vérifié avec succès.' : 'Your email has been verified successfully.'}</Text>
        <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: spacing.xl }} />
        <Text style={styles.redirectText}>{language === 'fr' ? 'Redirection...' : 'Redirecting...'}</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.langRow}><LanguageToggle /></View>

        <View style={styles.content}>
          <MaterialCommunityIcons name="email-lock" size={80} color={colors.primary} />
          <Text style={styles.title}>{language === 'fr' ? 'Vérification par code' : 'Code Verification'}</Text>
          <Text style={styles.message}>
            {language === 'fr' ? 'Nous avons envoyé un code à 8 chiffres à' : 'We sent an 8-digit code to'}{'\n'}
            <Text style={styles.emailText}>{email}</Text>
          </Text>

          <View style={styles.otpContainer}>
            {otp.map((digit, index) => (
              <TextInput
                key={index}
                ref={(ref) => (inputRefs.current[index] = ref)}
                style={[styles.otpInput, digit ? styles.otpInputFilled : null]}
                value={digit}
                onChangeText={(text) => handleOtpChange(text, index)}
                onKeyPress={(e) => handleKeyPress(e, index)}
                keyboardType="numeric"
                maxLength={1}
                selectTextOnFocus
                editable={!verifying}
              />
            ))}
          </View>

          <TouchableOpacity style={[styles.verifyButton, verifying && styles.buttonDisabled]} onPress={verifyOTP} disabled={verifying}>
            {verifying ? <ActivityIndicator size="small" color={colors.onPrimary} /> : (
              <Text style={styles.verifyButtonText}>{language === 'fr' ? 'Vérifier le code' : 'Verify Code'}</Text>
            )}
          </TouchableOpacity>

          <View style={styles.resendContainer}>
            {!canResend ? (
              <Text style={styles.timerText}>
                {language === 'fr' ? `Renvoyer dans ${formatTime(timer)}` : `Resend in ${formatTime(timer)}`}
              </Text>
            ) : (
              <TouchableOpacity onPress={resendOTP} disabled={resending}>
                {resending ? <ActivityIndicator size="small" color={colors.primary} /> : (
                  <Text style={styles.resendText}>{language === 'fr' ? 'Renvoyer le code' : 'Resend Code'}</Text>
                )}
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Text style={styles.backButtonText}>{language === 'fr' ? '← Retour' : '← Back'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  scrollContent: { flexGrow: 1, justifyContent: 'center' },
  langRow: { flexDirection: 'row', justifyContent: 'flex-end', padding: spacing.md },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  title: { fontSize: 24, fontWeight: 'bold', color: colors.text, marginTop: spacing.xl, marginBottom: 10 },
  message: { fontSize: fontSize.bodyLg, color: colors.textMuted, textAlign: 'center', lineHeight: 24, marginBottom: 30 },
  emailText: { fontWeight: 'bold', color: colors.primary, fontSize: fontSize.bodyLg },
  otpContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginVertical: 20, gap: 8, flexWrap: 'wrap', paddingHorizontal: 10 },
  otpInput: { width: 45, height: 55, borderWidth: 2, borderColor: colors.border, borderRadius: radius.md, textAlign: 'center', fontSize: 22, fontWeight: 'bold', color: colors.text, backgroundColor: colors.surfaceAlt },
  otpInputFilled: { borderColor: colors.primary, backgroundColor: colors.surface },
  verifyButton: { backgroundColor: colors.primary, paddingHorizontal: 40, paddingVertical: 15, borderRadius: radius.md, width: '100%', marginTop: 20, marginBottom: 15 },
  buttonDisabled: { opacity: 0.6 },
  verifyButtonText: { color: colors.onPrimary, fontSize: fontSize.title, fontWeight: 'bold', textAlign: 'center' },
  resendContainer: { marginVertical: 15, minHeight: 40, justifyContent: 'center' },
  timerText: { color: colors.textFaint, fontSize: fontSize.body },
  resendText: { color: colors.primary, fontSize: fontSize.bodyLg, fontWeight: '500', textDecorationLine: 'underline' },
  successTitle: { fontSize: 28, fontWeight: 'bold', color: colors.success, marginBottom: 10 },
  successText: { fontSize: fontSize.title, color: colors.textMuted, textAlign: 'center', lineHeight: 24 },
  redirectText: { fontSize: fontSize.body, color: colors.primary, marginTop: 10, fontStyle: 'italic' },
  backButton: { marginTop: spacing.xl, padding: 10 },
  backButtonText: { color: colors.textFaint, fontSize: fontSize.body },
});
