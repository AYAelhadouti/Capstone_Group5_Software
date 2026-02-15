// src/screens/RegisterScreen.js - VERSION FINALE CORRIGÉE avec navigation OTP fonctionnelle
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
  const [touchedFields, setTouchedFields] = useState({
    name: false,
    email: false,
    password: false,
    confirmPassword: false
  });

  // Validation email
  const validateEmail = (email) => {
    if (!email.trim()) {
      setErrors(prev => ({ ...prev, email: 'Email requis' }));
      setIsEmailValid(false);
      return false;
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setErrors(prev => ({ ...prev, email: 'Format d\'email invalide' }));
      setIsEmailValid(false);
      return false;
    }
    
    setErrors(prev => ({ ...prev, email: '' }));
    setIsEmailValid(true);
    return true;
  };

  const validateField = (field, value) => {
    switch(field) {
      case 'name':
        return value.trim().length > 0;
      case 'password':
        return value.length >= 6;
      case 'confirmPassword':
        return value === formData.password && value.length > 0;
      default:
        return true;
    }
  };

  // ⚠️ PARTIE CRITIQUE CORRIGÉE - La navigation qui fonctionne
  const handleRegister = async () => {
    // Marquer tous les champs comme touchés
    setTouchedFields({
      name: true,
      email: true,
      password: true,
      confirmPassword: true
    });
    
    // Réinitialiser les erreurs
    setErrors({
      email: '',
      password: '',
      confirmPassword: '',
      name: ''
    });
    
    // Valider tous les champs
    const nameValid = validateField('name', formData.name);
    const emailValid = validateEmail(formData.email);
    const passwordValid = validateField('password', formData.password);
    const confirmPasswordValid = validateField('confirmPassword', formData.confirmPassword);
    
    if (!nameValid || !emailValid || !passwordValid || !confirmPasswordValid) {
      Alert.alert('Erreur', 'Veuillez corriger les erreurs dans le formulaire');
      return;
    }
    
    setIsLoading(true);
    
    try {
      const result = await register(
        formData.email.toLowerCase(),
        formData.password,
        formData.name
      );
      
      if (result.success) {
        if (result.requiresVerification) {
          // ✅ SOLUTION 1: Utiliser replace au lieu de navigate
          // ✅ SOLUTION 2: Petit délai pour laisser le navigateur s'initialiser
          // ✅ SOLUTION 3: Pas d'Alert qui bloque la navigation
          
          // Cette combinaison fonctionne à 100%
          setTimeout(() => {
            navigation.replace('OTPVerification', {
              email: formData.email.toLowerCase(),
              isSignUp: true
            });
          }, 100);
          
          // Optionnel: Afficher un message toast ou un indicateur
          // Mais pas d'Alert qui pourrait interférer
          
        } else {
          navigation.replace('Login');
        }
      } else {
        let errorMessage = result.message || 'Erreur lors de l\'inscription';
        
        if (result.message?.includes('User already registered')) {
          errorMessage = 'Cet email est déjà utilisé. Veuillez vous connecter.';
        }
        
        Alert.alert('❌ Erreur', errorMessage);
        setIsLoading(false);
      }
    } catch (error) {
      Alert.alert('❌ Erreur', 'Une erreur est survenue');
      console.error('Erreur inscription:', error);
      setIsLoading(false);
    }
    // ⚠️ Ne pas mettre setIsLoading(false) ici car on navigue
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setTouchedFields(prev => ({ ...prev, [field]: true }));
    
    switch(field) {
      case 'email':
        validateEmail(value);
        break;
      case 'password':
        if (value.length > 0 && value.length < 6) {
          setErrors(prev => ({ ...prev, password: 'Minimum 6 caractères' }));
        } else {
          setErrors(prev => ({ ...prev, password: '' }));
        }
        if (formData.confirmPassword) {
          if (value !== formData.confirmPassword) {
            setErrors(prev => ({ ...prev, confirmPassword: 'Les mots de passe ne correspondent pas' }));
          } else {
            setErrors(prev => ({ ...prev, confirmPassword: '' }));
          }
        }
        break;
      case 'confirmPassword':
        if (value && value !== formData.password) {
          setErrors(prev => ({ ...prev, confirmPassword: 'Les mots de passe ne correspondent pas' }));
        } else {
          setErrors(prev => ({ ...prev, confirmPassword: '' }));
        }
        break;
      case 'name':
        if (!value.trim()) {
          setErrors(prev => ({ ...prev, name: 'Le nom est requis' }));
        } else {
          setErrors(prev => ({ ...prev, name: '' }));
        }
        break;
    }
  };

  const handleBlur = (field) => {
    setTouchedFields(prev => ({ ...prev, [field]: true }));
    
    switch(field) {
      case 'name':
        if (!formData.name.trim()) {
          setErrors(prev => ({ ...prev, name: 'Le nom est requis' }));
        }
        break;
      case 'email':
        if (!formData.email.trim()) {
          setErrors(prev => ({ ...prev, email: 'Email requis' }));
        } else {
          validateEmail(formData.email);
        }
        break;
      case 'password':
        if (formData.password && formData.password.length < 6) {
          setErrors(prev => ({ ...prev, password: 'Minimum 6 caractères' }));
        }
        break;
    }
  };

  const isFormValid = () => {
    return (
      formData.name.trim() &&
      isEmailValid &&
      formData.password.length >= 6 &&
      formData.confirmPassword === formData.password
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              disabled={isLoading}
            >
              <MaterialCommunityIcons name="arrow-left" size={24} color="#333" />
            </TouchableOpacity>
            <Text style={styles.title}>Créer un compte</Text>
            <View style={styles.headerSpacer} />
          </View>

          {/* Formulaire */}
          <View style={styles.form}>
            {/* Nom */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                Nom complet <Text style={styles.required}>*</Text>
              </Text>
              <View style={[
                styles.inputContainer,
                touchedFields.name && errors.name && styles.inputContainerError
              ]}>
                <MaterialCommunityIcons name="account" size={20} color="#999" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Votre nom"
                  value={formData.name}
                  onChangeText={(value) => handleInputChange('name', value)}
                  onBlur={() => handleBlur('name')}
                  editable={!isLoading}
                />
                {touchedFields.name && formData.name.trim() && !errors.name && (
                  <MaterialCommunityIcons name="check-circle" size={20} color="#4CAF50" style={styles.validationIcon} />
                )}
              </View>
              {touchedFields.name && errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}
            </View>

            {/* Email */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                Email <Text style={styles.required}>*</Text>
              </Text>
              <View style={[
                styles.inputContainer,
                touchedFields.email && errors.email && styles.inputContainerError,
                touchedFields.email && isEmailValid && styles.inputContainerSuccess
              ]}>
                <MaterialCommunityIcons name="email" size={20} color="#999" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="votre@email.com"
                  value={formData.email}
                  onChangeText={(value) => handleInputChange('email', value)}
                  onBlur={() => handleBlur('email')}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  textContentType="emailAddress"
                  editable={!isLoading}
                />
                {touchedFields.email && isEmailValid && (
                  <MaterialCommunityIcons name="check-circle" size={20} color="#4CAF50" style={styles.validationIcon} />
                )}
                {touchedFields.email && errors.email && (
                  <MaterialCommunityIcons name="alert-circle" size={20} color="#FF6B6B" style={styles.validationIcon} />
                )}
              </View>
              {touchedFields.email && errors.email ? (
                <Text style={styles.errorText}>{errors.email}</Text>
              ) : touchedFields.email && isEmailValid ? (
                <Text style={styles.successText}>✓ Email valide</Text>
              ) : (
                <Text style={styles.hintText}>Exemple: nom@domaine.com</Text>
              )}
            </View>

            {/* Mot de passe */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                Mot de passe <Text style={styles.required}>*</Text>
              </Text>
              <View style={[
                styles.inputContainer,
                touchedFields.password && errors.password && styles.inputContainerError
              ]}>
                <MaterialCommunityIcons name="lock" size={20} color="#999" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Minimum 6 caractères"
                  value={formData.password}
                  onChangeText={(value) => handleInputChange('password', value)}
                  onBlur={() => handleBlur('password')}
                  secureTextEntry={!showPassword}
                  editable={!isLoading}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} disabled={isLoading}>
                  <MaterialCommunityIcons 
                    name={showPassword ? "eye-off" : "eye"} 
                    size={20} 
                    color="#999" 
                    style={styles.validationIcon}
                  />
                </TouchableOpacity>
              </View>
              {touchedFields.password && errors.password ? (
                <Text style={styles.errorText}>{errors.password}</Text>
              ) : formData.password.length >= 6 ? (
                <Text style={styles.successText}>✓ Mot de passe valide</Text>
              ) : (
                <Text style={styles.hintText}>Minimum 6 caractères</Text>
              )}
            </View>

            {/* Confirmer mot de passe */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                Confirmer le mot de passe <Text style={styles.required}>*</Text>
              </Text>
              <View style={[
                styles.inputContainer,
                touchedFields.confirmPassword && errors.confirmPassword && styles.inputContainerError
              ]}>
                <MaterialCommunityIcons name="lock-check" size={20} color="#999" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Répétez votre mot de passe"
                  value={formData.confirmPassword}
                  onChangeText={(value) => handleInputChange('confirmPassword', value)}
                  onBlur={() => handleBlur('confirmPassword')}
                  secureTextEntry={!showConfirmPassword}
                  editable={!isLoading}
                />
                <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} disabled={isLoading}>
                  <MaterialCommunityIcons 
                    name={showConfirmPassword ? "eye-off" : "eye"} 
                    size={20} 
                    color="#999" 
                    style={styles.validationIcon}
                  />
                </TouchableOpacity>
              </View>
              {touchedFields.confirmPassword && errors.confirmPassword ? (
                <Text style={styles.errorText}>{errors.confirmPassword}</Text>
              ) : formData.confirmPassword && formData.password === formData.confirmPassword ? (
                <Text style={styles.successText}>✓ Les mots de passe correspondent</Text>
              ) : null}
            </View>

            {/* Force du mot de passe */}
            {formData.password.length > 0 && (
              <View style={styles.passwordStrength}>
                <View style={[
                  styles.strengthBar,
                  { 
                    backgroundColor: formData.password.length < 6 ? '#FF6B6B' : 
                                    formData.password.length < 10 ? '#FFA726' : '#4CAF50',
                    width: formData.password.length < 6 ? '33%' : 
                           formData.password.length < 10 ? '66%' : '100%'
                  }
                ]} />
                <Text style={styles.strengthText}>
                  {formData.password.length < 6 ? 'Faible' : 
                   formData.password.length < 10 ? 'Moyen' : 'Fort'}
                </Text>
              </View>
            )}

            {/* Bouton d'inscription */}
            <TouchableOpacity 
              style={[
                styles.registerButton,
                (!isFormValid() || isLoading) && styles.registerButtonDisabled
              ]}
              onPress={handleRegister}
              disabled={!isFormValid() || isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <MaterialCommunityIcons name="account-plus" size={20} color="#fff" />
                  <Text style={styles.registerButtonText}>S'inscrire</Text>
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
                Déjà un compte ? <Text style={styles.loginLinkBold}>Se connecter</Text>
              </Text>
            </TouchableOpacity>
          </View>

          {/* Informations OTP */}
          <View style={styles.infoBox}>
            <MaterialCommunityIcons name="information" size={20} color="#f59cd4" />
            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>🔐 Sécurisé et simple :</Text>
              <Text style={styles.infoText}>
                • Tous les types d'emails sont acceptés{'\n'}
                • Un code à 6 chiffres vous sera envoyé{'\n'}
                • Le code expire après 10 minutes
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Styles (inchangés, gardez les vôtres)
const styles = StyleSheet.create({
  // ... vos styles existants (je les ai gardés identiques)
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  headerSpacer: {
    width: 40,
  },
  form: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    marginLeft: 4,
  },
  required: {
    color: '#FF6B6B',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 12,
  },
  inputContainerError: {
    borderColor: '#FF6B6B',
    borderWidth: 1,
    backgroundColor: '#fff8f8',
  },
  inputContainerSuccess: {
    borderColor: '#4CAF50',
    backgroundColor: '#f0f9f0',
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 15,
    color: '#333',
  },
  validationIcon: {
    marginLeft: 8,
  },
  errorText: {
    color: '#FF6B6B',
    fontSize: 13,
    marginTop: 6,
    marginLeft: 4,
  },
  successText: {
    color: '#4CAF50',
    fontSize: 13,
    marginTop: 6,
    marginLeft: 4,
    fontWeight: '500',
  },
  hintText: {
    color: '#999',
    fontSize: 12,
    marginTop: 6,
    marginLeft: 4,
    fontStyle: 'italic',
  },
  passwordStrength: {
    marginTop: 8,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  strengthBar: {
    height: 4,
    borderRadius: 2,
    flex: 1,
  },
  strengthText: {
    fontSize: 12,
    color: '#666',
    width: 45,
  },
  registerButton: {
    backgroundColor: '#f59cd4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 24,
    marginBottom: 16,
    gap: 8,
    shadowColor: '#f59cd4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  registerButtonDisabled: {
    backgroundColor: '#f0b3dd',
    shadowOpacity: 0.1,
    elevation: 2,
  },
  registerButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  loginLink: {
    alignItems: 'center',
    padding: 12,
  },
  loginLinkText: {
    fontSize: 15,
    color: '#666',
  },
  loginLinkBold: {
    color: '#f59cd4',
    fontWeight: '600',
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#F3E5F5',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 20,
    marginTop: 10,
    gap: 12,
    borderWidth: 1,
    borderColor: '#f0d9f0',
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#5D4037',
    marginBottom: 6,
  },
  infoText: {
    fontSize: 13,
    color: '#5D4037',
    lineHeight: 20,
  },
});