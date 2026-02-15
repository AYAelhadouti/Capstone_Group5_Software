// src/screens/LoginScreen.js
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StatusBar,
  Alert,
  ScrollView,
  ActivityIndicator,
  Image,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';

import Mainlogo from '../../assets/Mainlogo.png';

export default function LoginScreen({ navigation }) {
  const { login, needsVerification, pendingEmail, resendVerificationEmail } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [resending, setResending] = useState(false);

  // Pre-fill email if coming from verification screen
  useEffect(() => {
    if (pendingEmail) {
      setEmail(pendingEmail);
    }
  }, [pendingEmail]);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs');
      return;
    }

    if (!email.includes('@') || !email.includes('.')) {
      Alert.alert('Erreur', 'Veuillez entrer un email valide');
      return;
    }

    setIsLoading(true);

    try {
      const result = await login(email, password);
      
      if (result.success) {
        // Success - user is logged in and verified
        Alert.alert('Succès', 'Connexion réussie!');
        // Navigation will be handled by your app's main navigator
        // based on the currentUser state in AuthContext
      } else if (result.requiresVerification) {
        // Email not verified - show specific message and offer options
        Alert.alert(
          'Email non vérifié',
          'Veuillez vérifier votre email avant de vous connecter. Un lien de vérification a été envoyé à votre adresse.',
          [
            {
              text: 'Renvoyer l\'email',
              onPress: () => handleResendVerification(result.email || email),
            },
            {
              text: 'Vérifier maintenant',
              onPress: () => navigation.navigate('EmailVerification', { 
                email: result.email || email 
              }),
            },
            { text: 'OK', style: 'cancel' },
          ]
        );
      } else {
        // Other error (wrong password, etc.)
        Alert.alert('Erreur', result.message || 'Erreur de connexion');
      }
    } catch (error) {
      Alert.alert('Erreur', 'Une erreur est survenue');
      console.error('Login error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerification = async (emailToResend) => {
    if (!emailToResend) {
      Alert.alert('Erreur', 'Email non spécifié');
      return;
    }

    setResending(true);
    try {
      const result = await resendVerificationEmail(emailToResend);
      if (result.success) {
        Alert.alert(
          'Email envoyé',
          'Un nouvel email de vérification a été envoyé. Vérifiez votre boîte de réception.',
          [
            {
              text: 'OK',
              onPress: () => navigation.navigate('EmailVerification', { 
                email: emailToResend 
              }),
            }
          ]
        );
      } else {
        Alert.alert('Erreur', result.message || 'Erreur lors de l\'envoi');
      }
    } catch (error) {
      Alert.alert('Erreur', 'Impossible d\'envoyer l\'email');
    } finally {
      setResending(false);
    }
  };

  const handleForgotPassword = () => {
    Alert.prompt(
      'Mot de passe oublié',
      'Entrez votre email pour réinitialiser votre mot de passe',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Envoyer',
          onPress: async (email) => {
            if (!email || !email.includes('@')) {
              Alert.alert('Erreur', 'Email invalide');
              return;
            }
            
            // TODO: Implement password reset with Supabase
            // This will be added in a separate update
            Alert.alert('Info', 'Fonctionnalité à venir');
          }
        }
      ],
      'plain-text',
      email
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Logo/Header */}
          <View style={styles.header}>
            <Image 
              source={Mainlogo} 
              style={styles.logoImage}
              resizeMode="contain"
            />
            <Text style={styles.title}>SmartCrochet</Text>
            <Text style={styles.subtitle}>Automated Stitch Counting</Text>
          </View>

          {/* Login form */}
          <View style={styles.form}>
            <Text style={styles.formTitle}>Connexion</Text>
            
            {/* Email field */}
            <View style={styles.inputContainer}>
              <MaterialCommunityIcons name="email" size={24} color="#666" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="#999"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isLoading}
              />
            </View>

            {/* Password field */}
            <View style={styles.inputContainer}>
              <MaterialCommunityIcons name="lock" size={24} color="#666" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Mot de passe"
                placeholderTextColor="#999"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                editable={!isLoading}
              />
              <TouchableOpacity 
                onPress={() => setShowPassword(!showPassword)}
                style={styles.passwordToggle}
                disabled={isLoading}
              >
                <MaterialCommunityIcons 
                  name={showPassword ? "eye-off" : "eye"} 
                  size={24} 
                  color="#666" 
                />
              </TouchableOpacity>
            </View>

            {/* Forgot password */}
            <TouchableOpacity 
              style={styles.forgotPassword} 
              onPress={handleForgotPassword}
              disabled={isLoading}
            >
              <Text style={styles.forgotPasswordText}>Mot de passe oublié?</Text>
            </TouchableOpacity>

            {/* Resend verification link - only shown if needsVerification */}
            {needsVerification && pendingEmail && (
              <View style={styles.verificationBanner}>
                <MaterialCommunityIcons name="email-alert" size={20} color="#f59cd4" />
                <Text style={styles.verificationText}>
                  Email non vérifié. 
                  <Text 
                    style={styles.resendLink}
                    onPress={() => handleResendVerification(pendingEmail)}
                  >
                    {' '}Renvoyer la vérification
                  </Text>
                </Text>
              </View>
            )}

            {/* Login button */}
            <TouchableOpacity 
              style={[styles.loginButton, isLoading && styles.loginButtonDisabled]}
              onPress={handleLogin}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <MaterialCommunityIcons name="login" size={20} color="#fff" />
                  <Text style={styles.loginButtonText}>Se connecter</Text>
                </>
              )}
            </TouchableOpacity>

            {/* Separator */}
            <View style={styles.separator}>
              <View style={styles.separatorLine} />
              <Text style={styles.separatorText}>OU</Text>
              <View style={styles.separatorLine} />
            </View>

            {/* Register button */}
            <TouchableOpacity 
              style={styles.registerButton}
              onPress={() => navigation.navigate('Register')}
              disabled={isLoading}
            >
              <MaterialCommunityIcons name="account-plus" size={20} color="#f59cd4" />
              <Text style={styles.registerButtonText}>Créer un compte</Text>
            </TouchableOpacity>

            {/* Verification info for new users */}
            <View style={styles.infoBox}>
              <MaterialCommunityIcons name="information" size={20} color="#f59cd4" />
              <Text style={styles.infoText}>
                Nouveau? Après votre inscription, vérifiez votre email pour activer votre compte.
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Loading overlay for resend */}
      {resending && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#f59cd4" />
          <Text style={styles.loadingText}>Envoi de l'email...</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 40,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 50,
  },
  logoImage: {
    width: 120,
    height: 120,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  form: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 24,
    textAlign: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    marginBottom: 16,
    backgroundColor: '#f9f9f9',
  },
  inputIcon: {
    marginLeft: 16,
    marginRight: 12,
  },
  input: {
    flex: 1,
    height: 56,
    fontSize: 16,
    color: '#333',
    paddingRight: 16,
  },
  passwordToggle: {
    padding: 16,
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: 24,
  },
  forgotPasswordText: {
    color: '#f59cd4',
    fontSize: 14,
    fontWeight: '500',
  },
  verificationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    gap: 8,
  },
  verificationText: {
    flex: 1,
    fontSize: 14,
    color: '#E65100',
  },
  resendLink: {
    color: '#f59cd4',
    fontWeight: 'bold',
    textDecorationLine: 'underline',
  },
  loginButton: {
    backgroundColor: '#f59cd4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
    borderRadius: 12,
    marginBottom: 16,
    gap: 12,
  },
  loginButtonDisabled: {
    backgroundColor: '#b39ddb',
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  separator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  separatorLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#eee',
  },
  separatorText: {
    marginHorizontal: 16,
    color: '#999',
    fontSize: 14,
  },
  registerButton: {
    borderWidth: 2,
    borderColor: '#f59cd4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
    borderRadius: 12,
    marginBottom: 16,
    gap: 12,
  },
  registerButtonText: {
    color: '#f59cd4',
    fontSize: 18,
    fontWeight: 'bold',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3E5F5',
    borderRadius: 12,
    padding: 12,
    marginTop: 16,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#5D4037',
    lineHeight: 18,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#f59cd4',
    fontWeight: '500',
  },
});