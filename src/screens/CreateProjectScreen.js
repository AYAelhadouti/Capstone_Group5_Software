import React, { useState, useRef } from 'react';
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
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useProjects } from '../contexts/ProjectContext';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageToggle from '../components/LanguageToggle';
import { colors, fontSize, radius, spacing } from '../theme/tokens';

export default function CreateProjectScreen({ navigation }) {
  const { createProject } = useProjects();
  const { t, language } = useLanguage();
  const { currentUser } = useAuth();
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    patternUrl: '',
    notes: ''
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const lastSubmitRef = useRef(0);

  const handleCreateProject = async () => {
    const now = Date.now();
    if (now - lastSubmitRef.current < 2000) {
      console.log('⏳ Trop rapide, attendez...');
      return;
    }
    
    if (isSubmitting) {
      console.log('⏳ Déjà en cours de soumission...');
      return;
    }

    if (!formData.name.trim()) {
      Alert.alert(t('register_error_title'), t('create_project_error_name'));
      return;
    }

    if (!currentUser) {
      Alert.alert(t('register_error_title'), t('create_project_error_login'));
      return;
    }

    lastSubmitRef.current = now;
    setIsSubmitting(true);
    setIsLoading(true);

    try {
      const projectData = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        patternUrl: formData.patternUrl.trim(),
        notes: formData.notes.trim(),
        stitches: 0,
        rows: 0,
        status: 'active'
      };

      console.log('🔄 Création projet:', projectData.name);
      const result = await createProject(projectData);
      
      if (result.success && result.project) {
        console.log('✅ Projet créé:', result.project.id);
        navigation.replace('ProjectDetail', {
          projectId: result.project.id,
          projectName: result.project.name,
        });
      } else {
        Alert.alert(t('register_error_title'), result.message);
      }
    } catch (error) {
      Alert.alert(t('register_error_title'), language === 'fr' ? 'Une erreur est survenue' : 'An error occurred');
      console.error('Erreur création projet:', error);
    } finally {
      setIsLoading(false);
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
      
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              disabled={isLoading || isSubmitting}
            >
              <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={styles.title}>{t('create_project_title')}</Text>
            <LanguageToggle />
          </View>

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>{t('create_project_name_label')}</Text>
              <TextInput
                style={styles.input}
                {...{placeholder: t('create_project_name_placeholder')}}
                value={formData.name}
                onChangeText={(value) => handleInputChange('name', value)}
                editable={!(isLoading || isSubmitting)}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>{t('create_project_desc_label')}</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                {...{placeholder: t('create_project_desc_placeholder')}}
                value={formData.description}
                onChangeText={(value) => handleInputChange('description', value)}
                multiline
                numberOfLines={3}
                editable={!(isLoading || isSubmitting)}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>{t('create_project_notes_label')}</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                {...{placeholder: t('create_project_notes_placeholder')}}
                value={formData.notes}
                onChangeText={(value) => handleInputChange('notes', value)}
                multiline
                numberOfLines={4}
                editable={!(isLoading || isSubmitting)}
              />
            </View>

            <TouchableOpacity 
              style={[
                styles.createButton, 
                (isLoading || isSubmitting || !formData.name.trim()) && styles.createButtonDisabled
              ]}
              onPress={handleCreateProject}
              disabled={isLoading || isSubmitting || !formData.name.trim()}
            >
              {isLoading || isSubmitting ? (
                <>
                  <ActivityIndicator color={colors.onPrimary} size="small" />
                  <Text style={styles.createButtonText}>{t('create_project_creating')}</Text>
                </>
              ) : (
                <>
                  <MaterialCommunityIcons name="plus-circle" size={20} color={colors.onPrimary} />
                  <Text style={styles.createButtonText}>{t('create_project_btn')}</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.examples}>
            <Text style={styles.examplesTitle}>{t('create_project_ideas')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <TouchableOpacity 
                style={[styles.exampleCard, (isLoading || isSubmitting) && styles.buttonDisabled]}
                onPress={() => {
                  if (isLoading || isSubmitting) return;
                  setFormData({
                    name: 'Striped scarf',
                    description: 'Wool scarf with colored stripes',
                    patternUrl: '',
                    notes: 'Use 2 alternating colors'
                  });
                }}
                disabled={isLoading || isSubmitting}
              >
                <MaterialCommunityIcons name="scarf" size={32} color={colors.info} />
                <Text style={styles.exampleText}>{t('example_scarf')}</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.exampleCard, (isLoading || isSubmitting) && styles.buttonDisabled]}
                onPress={() => {
                  if (isLoading || isSubmitting) return;
                  setFormData({
                    name: 'Baby blanket',
                    description: 'Small soft cotton blanket',
                    patternUrl: '',
                    notes: 'Shell stitch'
                  });
                }}
                disabled={isLoading || isSubmitting}
              >
                <MaterialCommunityIcons name="baby" size={32} color={colors.danger} />
                <Text style={styles.exampleText}>{t('example_blanket')}</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.exampleCard, (isLoading || isSubmitting) && styles.buttonDisabled]}
                onPress={() => {
                  if (isLoading || isSubmitting) return;
                  setFormData({
                    name: 'Teddy bear amigurumi',
                    description: 'Small stuffed bear',
                    patternUrl: '',
                    notes: 'Stuff with hollow fiber'
                  });
                }}
                disabled={isLoading || isSubmitting}
              >
                <MaterialCommunityIcons name="teddy-bear" size={32} color={colors.highlight} />
                <Text style={styles.exampleText}>{t('example_amigurumi')}</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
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
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    padding: spacing.sm,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
  },
  form: {
    padding: spacing.xl,
  },
  inputGroup: {
    marginBottom: spacing.xl,
  },
  label: {
    fontSize: fontSize.bodyLg,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    padding: spacing.lg,
    fontSize: fontSize.bodyLg,
    backgroundColor: colors.surfaceAlt,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  createButton: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    borderRadius: radius.md,
    marginTop: spacing.xl,
    gap: spacing.md,
  },
  createButtonDisabled: {
    opacity: 0.7,
  },
  createButtonText: {
    color: colors.onPrimary,
    fontSize: fontSize.title,
    fontWeight: 'bold',
  },
  examples: {
    paddingHorizontal: spacing.xl,
    marginTop: spacing.xl,
  },
  examplesTitle: {
    fontSize: fontSize.title,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.md,
  },
  exampleCard: {
    backgroundColor: colors.surfaceAlt,
    padding: spacing.xl,
    borderRadius: radius.md,
    alignItems: 'center',
    marginRight: spacing.md,
    minWidth: 120,
    borderWidth: 1,
    borderColor: colors.border,
  },
  exampleText: {
    marginTop: spacing.sm,
    fontSize: fontSize.body,
    color: colors.text,
    fontWeight: '500',
  },
});
