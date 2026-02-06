// src/screens/RegisterScreen.js - VERSION FINALE
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // États pour la validation
  const [errors, setErrors] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    name: ''
  });
  const [isEmailValid, setIsEmailValid] = useState(false);

  // Fonction de validation Gmail
  const validateGmail = (email) => {
    // 1. Vérifier si le champ est vide
    if (!email.trim()) {
      setErrors(prev => ({ ...prev, email: 'Email is required' }));
      setIsEmailValid(false);
      return false;
    }
    
    // 2. Vérifier le format basique
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setErrors(prev => ({ ...prev, email: 'Invalid email format' }));
      setIsEmailValid(false);
      return false;
    }
    
    // 3. Convertir en minuscules
    const lowerEmail = email.toLowerCase();
    
    // 4. Vérifier que c'est un Gmail
    if (!lowerEmail.endsWith('@gmail.com')) {
      setErrors(prev => ({ 
        ...prev, 
        email: 'Only Gmail addresses are accepted (ex: yourname@gmail.com)' 
      }));
      setIsEmailValid(false);
      return false;
    }
    
    // 5. Extraire le nom d'utilisateur
    const username = lowerEmail.split('@')[0];
    
    // 6. Vérifier la longueur (Gmail: 6-30 caractères)
    if (username.length < 6) {
      setErrors(prev => ({ 
        ...prev, 
        email: 'Gmail username must be at least 6 characters long' 
      }));
      setIsEmailValid(false);
      return false;
    }
    
    if (username.length > 30) {
      setErrors(prev => ({ 
        ...prev, 
        email: 'Gmail username cannot exceed 30 characters' 
      }));
      setIsEmailValid(false);
      return false;
    }
    
    // 7. Vérifier les caractères autorisés
    const usernameRegex = /^[a-z0-9][a-z0-9.]*[a-z0-9]$/;
    if (!usernameRegex.test(username)) {
      setErrors(prev => ({ 
        ...prev, 
        email: 'Allowed characters: letters (a-z), numbers (0-9), dots (.)' 
      }));
      setIsEmailValid(false);
      return false;
    }
    
    // 8. Vérifier les points consécutifs
    if (username.includes('..')) {
      setErrors(prev => ({ 
        ...prev, 
        email: 'Dots cannot be consecutive' 
      }));
      setIsEmailValid(false);
      return false;
    }
    
    // 9. Si tout est bon
    setErrors(prev => ({ ...prev, email: '' }));
    setIsEmailValid(true);
    return true;
  };

  const handleRegister = async () => {
    // Réinitialiser les erreurs
    setErrors({
      email: '',
      password: '',
      confirmPassword: '',
      name: ''
    });
    
    // Valider tous les champs
    const nameValid = formData.name.trim().length > 0;
    const emailValid = validateGmail(formData.email);
    const passwordValid = formData.password.length >= 6;
    const confirmPasswordValid = formData.password === formData.confirmPassword && formData.confirmPassword.length > 0;
    
    // Mettre à jour les messages d'erreur
    if (!nameValid) {
      setErrors(prev => ({ ...prev, name: 'Name is required' }));
    }
    
    if (!passwordValid) {
      setErrors(prev => ({ 
        ...prev, 
        password: formData.password.length === 0 ? 'Password is required' : 'Minimum 6 characters' 
      }));
    }
    
    if (!confirmPasswordValid) {
      setErrors(prev => ({ 
        ...prev, 
        confirmPassword: formData.confirmPassword.length === 0 
          ? 'Please confirm your password'
          : 'Passwords do not match' 
      }));
    }
    
    // Si validation échoue
    if (!nameValid || !emailValid || !passwordValid || !confirmPasswordValid) {
      Alert.alert('Error', 'Please correct the errors in the form');
      return;
    }
    
    setIsLoading(true);
    
    try {
      const result = await register(
        formData.email.toLowerCase(),  // Convertir en minuscules
        formData.password,  
        formData.name       
      );
      
      if (result.success) {
        Alert.alert(
          'Success', 
          'Account created successfully! You can now sign in.',
          [
            { 
              text: 'OK', 
              onPress: () => navigation.navigate('Login')
            }
          ]
        );
      } else {
        Alert.alert('Error', result.message || 'Error during registration');
      }
    } catch (error) {
      Alert.alert('Error', 'An error occurred during registration');
      console.error('Erreur inscription:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Validation en temps réel
    if (field === 'email') {
      validateGmail(value);
    }
    
    // Validation simple des autres champs
    if (field === 'password') {
      if (value.length > 0 && value.length < 6) {
        setErrors(prev => ({ ...prev, password: 'Minimum 6 characters' }));
      } else if (value.length >= 6) {
        setErrors(prev => ({ ...prev, password: '' }));
      }
      
      // Vérifier la correspondance avec la confirmation
      if (formData.confirmPassword && value !== formData.confirmPassword) {
        setErrors(prev => ({ ...prev, confirmPassword: 'Passwords do not match' }));
      } else if (formData.confirmPassword && value === formData.confirmPassword) {
        setErrors(prev => ({ ...prev, confirmPassword: '' }));
      }
    }
    
    if (field === 'confirmPassword') {
      if (value && value !== formData.password) {
        setErrors(prev => ({ ...prev, confirmPassword: 'Passwords do not match' }));
      } else if (value && value === formData.password) {
        setErrors(prev => ({ ...prev, confirmPassword: '' }));
      }
    }
    
    if (field === 'name') {
      if (!value.trim()) {
        setErrors(prev => ({ ...prev, name: 'Le nom est requis' }));
      } else {
        setErrors(prev => ({ ...prev, name: '' }));
      }
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              disabled={isLoading}
            >
              <MaterialCommunityIcons name="arrow-left" size={24} color="#333" />
            </TouchableOpacity>
            <Text style={styles.title}>Create an account</Text>
            <View style={styles.headerSpacer} />
          </View>

          {/* Formulaire */}
          <View style={styles.form}>
            {/* Nom */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Full name *</Text>
              <TextInput
                style={[styles.input, errors.name && styles.inputError]}
                placeholder="Your name"
                value={formData.name}
                onChangeText={(value) => handleInputChange('name', value)}
                editable={!isLoading}
              />
              {errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}
            </View>

            {/* Email */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email *</Text>
              <View style={[styles.emailContainer, errors.email && styles.inputError]}>
                <TextInput
                  style={styles.emailInput}
                  placeholder="yourname@gmail.com"
                  value={formData.email}
                  onChangeText={(value) => handleInputChange('email', value)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  editable={!isLoading}
                />
                {isEmailValid && !errors.email ? (
                  <MaterialCommunityIcons 
                    name="check-circle" 
                    size={24} 
                    color="#4CAF50" 
                    style={styles.validationIcon}
                  />
                ) : errors.email ? (
                  <MaterialCommunityIcons 
                    name="alert-circle" 
                    size={24} 
                    color="#FF6B6B" 
                    style={styles.validationIcon}
                  />
                ) : null}
              </View>
              {errors.email ? (
                <Text style={styles.errorText}>{errors.email}</Text>
              ) : isEmailValid ? (
                <Text style={styles.successText}>✓ Valid Gmail address</Text>
              ) : (
                <Text style={styles.hintText}>
                  Use a valid Gmail address (ex: yourname@gmail.com)
                </Text>
              )}
            </View>

            {/* Mot de passe */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password *</Text>
              <View style={[styles.passwordContainer, errors.password && styles.inputError]}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Minimum 6 characters"
                  value={formData.password}
                  onChangeText={(value) => handleInputChange('password', value)}
                  secureTextEntry={!showPassword}
                  editable={!isLoading}
                />
                <TouchableOpacity 
                  style={styles.passwordToggle}
                  onPress={() => setShowPassword(!showPassword)}
                  disabled={isLoading}
                >
                  <MaterialCommunityIcons 
                    name={showPassword ? "eye-off" : "eye"} 
                    size={24} 
                    color="#666" 
                  />
                </TouchableOpacity>
              </View>
              {errors.password ? (
                <Text style={styles.errorText}>{errors.password}</Text>
              ) : formData.password.length >= 6 ? (
                <Text style={styles.successText}>✓ Valid password</Text>
              ) : (
                <Text style={styles.hintText}>Minimum 6 caractères</Text>
              )}
            </View>

            {/* Confirmer mot de passe */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Confirm password *</Text>
              <View style={[styles.passwordContainer, errors.confirmPassword && styles.inputError]}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Repeat your password"
                  value={formData.confirmPassword}
                  onChangeText={(value) => handleInputChange('confirmPassword', value)}
                  secureTextEntry={!showConfirmPassword}
                  editable={!isLoading}
                />
                <TouchableOpacity 
                  style={styles.passwordToggle}
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  disabled={isLoading}
                >
                  <MaterialCommunityIcons 
                    name={showConfirmPassword ? "eye-off" : "eye"} 
                    size={24} 
                    color="#666" 
                  />
                </TouchableOpacity>
              </View>
              {errors.confirmPassword ? (
                <Text style={styles.errorText}>{errors.confirmPassword}</Text>
              ) : formData.confirmPassword && formData.password === formData.confirmPassword ? (
                <Text style={styles.successText}>✓ Passwords match</Text>
              ) : null}
            </View>

            {/* Bouton d'inscription */}
            <TouchableOpacity 
              style={[
                styles.registerButton, 
                (isLoading || !isEmailValid) && styles.registerButtonDisabled
              ]}
              onPress={handleRegister}
              disabled={isLoading || !isEmailValid}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <MaterialCommunityIcons name="account-plus" size={20} color="#fff" />
                  <Text style={styles.registerButtonText}>Sign up</Text>
                </>
              )}
            </TouchableOpacity>

            {/* Lien vers connexion */}
            <TouchableOpacity 
              style={styles.loginLink}
              onPress={() => navigation.navigate('Login')}
              disabled={isLoading}
            >
              <Text style={styles.loginLinkText}>
                Already have an account? <Text style={styles.loginLinkBold}>Sign in</Text>
              </Text>
            </TouchableOpacity>
          </View>

          {/* Informations */}
          <View style={styles.infoBox}>
            <MaterialCommunityIcons name="information" size={20} color="#f59cd4" />
            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>Informations importantes:</Text>
              <Text style={styles.infoText}>
                • Seules les adresses Gmail sont acceptées{'\n'}
                • Le nom d'utilisateur Gmail doit contenir 6 à 30 caractères{'\n'}
                • Votre mot de passe est stocké de manière sécurisée
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  headerSpacer: {
    width: 40,
  },
  form: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
  },
  inputError: {
    borderColor: '#FF6B6B',
    borderWidth: 2,
  },
  emailContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    backgroundColor: '#f9f9f9',
  },
  emailInput: {
    flex: 1,
    padding: 16,
    fontSize: 16,
  },
  validationIcon: {
    paddingRight: 16,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    backgroundColor: '#f9f9f9',
  },
  passwordInput: {
    flex: 1,
    padding: 16,
    fontSize: 16,
  },
  passwordToggle: {
    padding: 16,
  },
  errorText: {
    color: '#FF6B6B',
    fontSize: 14,
    marginTop: 6,
    marginLeft: 4,
  },
  successText: {
    color: '#4CAF50',
    fontSize: 14,
    marginTop: 6,
    marginLeft: 4,
  },
  hintText: {
    color: '#666',
    fontSize: 13,
    marginTop: 6,
    marginLeft: 4,
    fontStyle: 'italic',
  },
  registerButton: {
    backgroundColor: '#f59cd4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    borderRadius: 12,
    marginTop: 10,
    marginBottom: 20,
    gap: 12,
  },
  registerButtonDisabled: {
    backgroundColor: '#b39ddb',
    opacity: 0.7,
  },
  registerButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  loginLink: {
    alignItems: 'center',
    padding: 12,
  },
  loginLinkText: {
    fontSize: 16,
    color: '#666',
  },
  loginLinkBold: {
    color: '#f59cd4',
    fontWeight: 'bold',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F3E5F5',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 20,
    marginTop: 10,
    gap: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#5D4037',
    marginBottom: 4,
  },
  infoText: {
    fontSize: 13,
    color: '#5D4037',
    lineHeight: 18,
  },
});