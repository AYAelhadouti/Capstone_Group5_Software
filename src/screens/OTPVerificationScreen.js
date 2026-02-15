// OTPVerificationScreen.js - Version corrigée pour 8 chiffres
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

export default function OTPVerificationScreen({ navigation, route }) {
  const { user, signInWithOTP } = useAuth();
  // ✅ CHANGÉ DE 6 À 8 CHIFFRES
  const [otp, setOtp] = useState(['', '', '', '', '', '', '', '']); // 8 chiffres
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [verified, setVerified] = useState(false);
  const inputRefs = useRef([]);
  
  const email = route.params?.email;
  const isSignUp = route.params?.isSignUp || false;

  useEffect(() => {
    // Vérifier que l'email est présent
    if (!email) {
      Alert.alert(
        'Erreur',
        'Email manquant. Retour à l\'inscription.',
        [{ text: 'OK', onPress: () => navigation.replace('Register') }]
      );
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer((prevTimer) => {
        if (prevTimer <= 1) {
          clearInterval(interval);
          setCanResend(true);
          return 0;
        }
        return prevTimer - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (verified) {
      const redirectTimer = setTimeout(() => {
        if (isSignUp) {
          navigation.replace('Onboarding'); // ou 'Main' selon votre flux
        } else {
          navigation.replace('Main');
        }
      }, 2000);

      return () => clearTimeout(redirectTimer);
    }
  }, [verified, isSignUp]);

  const handleOtpChange = (text, index) => {
    const sanitizedText = text.replace(/[^0-9]/g, '');
    
    const newOtp = [...otp];
    newOtp[index] = sanitizedText;
    setOtp(newOtp);

    // ✅ CHANGÉ DE 5 À 7 POUR 8 CHIFFRES
    if (sanitizedText && index < 7) {
      inputRefs.current[index + 1].focus();
    }
  };

  const handleKeyPress = (e, index) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1].focus();
    }
  };

  const handlePaste = (text) => {
    const digits = text.replace(/[^0-9]/g, '').split('');
    // ✅ CHANGÉ DE 6 À 8
    if (digits.length === 8) {
      const newOtp = [...otp];
      digits.forEach((digit, index) => {
        if (index < 8) newOtp[index] = digit;
      });
      setOtp(newOtp);
      inputRefs.current[7].focus(); // ✅ DERNIER INDEX = 7
    }
  };

  const verifyOTP = async () => {
    const otpCode = otp.join('');
    
    // ✅ CHANGÉ DE 6 À 8
    if (otpCode.length !== 8) {
      Alert.alert('Erreur', 'Veuillez entrer le code à 8 chiffres');
      return;
    }

    setVerifying(true);

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: email,
        token: otpCode,
        type: isSignUp ? 'signup' : 'email',
      });

      if (error) throw error;

      if (data) {
        setVerified(true);
        Alert.alert(
          '✅ Succès',
          'Votre email a été vérifié avec succès !'
        );
      }
    } catch (error) {
      console.error('❌ Erreur de vérification:', error);
      Alert.alert(
        'Erreur',
        error.message === 'Token has expired or is invalid'
          ? 'Le code a expiré. Demandez un nouveau code.'
          : 'Code invalide. Veuillez réessayer.'
      );
      
      setOtp(['', '', '', '', '', '', '', '']); // ✅ 8 CHAMPS VIDES
      inputRefs.current[0]?.focus();
    } finally {
      setVerifying(false);
    }
  };

  const resendOTP = async () => {
    setResending(true);
    
    try {
      const { error } = await supabase.auth.resend({
        type: isSignUp ? 'signup' : 'email_change',
        email: email,
      });

      if (error) throw error;

      setTimer(60);
      setCanResend(false);
      
      Alert.alert(
        '📧 Code renvoyé',
        'Un nouveau code vous a été envoyé par email.'
      );
    } catch (error) {
      Alert.alert('Erreur', error.message);
    } finally {
      setResending(false);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  if (verified) {
    return (
      <View style={styles.container}>
        <MaterialCommunityIcons name="check-circle" size={80} color="#4CAF50" />
        <Text style={styles.successTitle}>Email vérifié !</Text>
        <Text style={styles.successText}>
          Votre email a été vérifié avec succès.
        </Text>
        <ActivityIndicator size="small" color="#f59cd4" style={styles.redirectSpinner} />
        <Text style={styles.redirectText}>Redirection en cours...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.content}>
          <MaterialCommunityIcons name="email-lock" size={80} color="#f59cd4" />
          
          <Text style={styles.title}>Vérification par code</Text>
          
          <Text style={styles.message}>
            Nous avons envoyé un code de confirmation à 8 chiffres{'\n'}
            <Text style={styles.email}>{email}</Text>
          </Text>

          {/* ✅ 8 INPUTS AU LIEU DE 6 */}
          <View style={styles.otpContainer}>
            {otp.map((digit, index) => (
              <TextInput
                key={index}
                ref={(ref) => (inputRefs.current[index] = ref)}
                style={[
                  styles.otpInput,
                  digit ? styles.otpInputFilled : null,
                ]}
                value={digit}
                onChangeText={(text) => handleOtpChange(text, index)}
                onKeyPress={(e) => handleKeyPress(e, index)}
                onPaste={(e) => handlePaste(e.nativeEvent.text)}
                keyboardType="numeric"
                maxLength={1}
                selectTextOnFocus
                editable={!verifying}
              />
            ))}
          </View>

          <TouchableOpacity
            style={[styles.verifyButton, verifying && styles.buttonDisabled]}
            onPress={verifyOTP}
            disabled={verifying}
          >
            {verifying ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.verifyButtonText}>Vérifier le code</Text>
            )}
          </TouchableOpacity>

          <View style={styles.resendContainer}>
            {!canResend ? (
              <Text style={styles.timerText}>
                Renvoyer le code dans {formatTime(timer)}
              </Text>
            ) : (
              <TouchableOpacity onPress={resendOTP} disabled={resending}>
                {resending ? (
                  <ActivityIndicator size="small" color="#f59cd4" />
                ) : (
                  <Text style={styles.resendText}>Renvoyer le code</Text>
                )}
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.infoBox}>
            <MaterialCommunityIcons name="information" size={20} color="#f59cd4" />
            <Text style={styles.infoText}>
              • Vérifiez vos spams si nécessaire{'\n'}
              • Le code expire dans 10 minutes{'\n'}
              • Un nouveau code peut être demandé après 60 secondes
            </Text>
          </View>

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backButtonText}>← Retour</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// 🎨 Styles - MIS À JOUR POUR 8 CHIFFRES
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 10,
  },
  message: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 30,
  },
  email: {
    fontWeight: 'bold',
    color: '#f59cd4',
    fontSize: 16,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 20,
    gap: 8,
    flexWrap: 'wrap', // ✅ POUR ÉVITER LE DÉBORDEMENT SUR PETITS ÉCRANS
    paddingHorizontal: 10,
  },
  otpInput: {
    width: 45, // ✅ LÉGÈREMENT PLUS PETIT POUR 8 CHIFFRES
    height: 55,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    backgroundColor: '#f9f9f9',
  },
  otpInputFilled: {
    borderColor: '#f59cd4',
    backgroundColor: '#fff',
  },
  verifyButton: {
    backgroundColor: '#f59cd4',
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 12,
    width: '100%',
    marginTop: 20,
    marginBottom: 15,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  verifyButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  resendContainer: {
    marginVertical: 15,
    minHeight: 40,
    justifyContent: 'center',
  },
  timerText: {
    color: '#999',
    fontSize: 14,
  },
  resendText: {
    color: '#f59cd4',
    fontSize: 16,
    fontWeight: '500',
    textDecorationLine: 'underline',
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#F3E5F5',
    borderRadius: 12,
    padding: 16,
    marginVertical: 20,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#5D4037',
    lineHeight: 20,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginTop: 20,
    marginBottom: 10,
    textAlign: 'center',
  },
  successText: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  redirectSpinner: {
    marginTop: 20,
  },
  redirectText: {
    fontSize: 14,
    color: '#f59cd4',
    marginTop: 10,
    fontStyle: 'italic',
  },
  backButton: {
    marginTop: 20,
    padding: 10,
  },
  backButtonText: {
    color: '#999',
    fontSize: 14,
  },
});