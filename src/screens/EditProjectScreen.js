import React, { useState, useEffect } from 'react';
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
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useProjects } from '../contexts/ProjectContext';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageToggle from '../components/LanguageToggle';
import { ScreenHeader, LoadingState } from '../components/DashboardUI';
import { colors, spacing, radius, fontSize } from '../theme/tokens';

export default function EditProjectScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { updateProject, getProjectById, deleteProject } = useProjects();
  
  const { t, language } = useLanguage();
  const projectId = route.params?.projectId;
  const [initialProjectData, setInitialProjectData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    targetStitches: '',
    targetRows: '',
    patternUrl: '',
    notes: '',
    status: 'active'
  });

  useEffect(() => {
    const loadProjectData = async () => {
      try {
        console.log('Chargement projet ID:', projectId);
        
        if (route.params?.projectData) {
          const project = route.params.projectData;
          setInitialProjectData(project);
          setFormData({
            name: project.name || '',
            description: project.description || '',
            targetStitches: project.targetStitches || project.target_stitches ? String(project.targetStitches || project.target_stitches) : '',
            targetRows: project.targetRows || project.target_rows ? String(project.targetRows || project.target_rows) : '',
            patternUrl: project.patternUrl || project.pattern_url || '',
            notes: project.notes || '',
            status: project.status || 'active'
          });
        } else if (projectId) {
          const project = await getProjectById(projectId);
          if (project) {
            setInitialProjectData(project);
            setFormData({
              name: project.name || '',
              description: project.description || '',
              targetStitches: project.targetStitches || project.target_stitches ? String(project.targetStitches || project.target_stitches) : '',
              targetRows: project.targetRows || project.target_rows ? String(project.targetRows || project.target_rows) : '',
              patternUrl: project.patternUrl || project.pattern_url || '',
              notes: project.notes || '',
              status: project.status || 'active'
            });
          } else {
            Alert.alert(t('register_error_title'), language === 'fr' ? 'Projet introuvable' : 'Project not found');
            navigation.goBack();
          }
        } else {
          Alert.alert(t('register_error_title'), language === 'fr' ? 'ID du projet manquant' : 'Project ID missing');
          navigation.goBack();
        }
      } catch (error) {
        console.error('Erreur chargement projet:', error);
        Alert.alert(t('register_error_title'), language === 'fr' ? 'Impossible de charger le projet' : 'Unable to load project');
        navigation.goBack();
      } finally {
        setIsLoading(false);
      }
    };

    loadProjectData();
  }, [projectId, route.params?.projectData]);

  const handleUpdateProject = async () => {
    if (!formData.name.trim()) {
      Alert.alert(t('register_error_title'), language === 'fr' ? 'Le nom du projet est requis' : 'Project name is required');
      return;
    }

    if (!projectId) {
      Alert.alert(t('register_error_title'), language === 'fr' ? 'ID du projet manquant' : 'Project ID missing');
      return;
    }

    setIsUpdating(true);

    try {
      const updates = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        targetStitches: formData.targetStitches ? parseInt(formData.targetStitches, 10) || null : null,
        targetRows: formData.targetRows ? parseInt(formData.targetRows, 10) || null : null,
        patternUrl: formData.patternUrl.trim(),
        notes: formData.notes.trim(),
        status: formData.status
      };

      console.log('Mise à jour projet:', projectId, updates);
      const result = await updateProject(projectId, updates);
      
      if (result.success) {
        Alert.alert(
          '✓',
          t('edit_project_success'),
          [
            { 
              text: 'OK', 
              onPress: () => {
                navigation.goBack();
              }
            }
          ]
        );
      } else {
        Alert.alert(t('register_error_title'), result.message || (language === 'fr' ? 'Erreur de mise à jour' : 'Error updating project'));
      }
    } catch (error) {
      console.error('Erreur mise à jour projet:', error);
      Alert.alert(t('register_error_title'), (language === 'fr' ? 'Une erreur est survenue: ' : 'An error occurred: ') + error.message);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleDeleteProject = () => {
    Alert.alert(
      'Delete project',
      t('edit_project_delete_confirm'),
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await deleteProject(projectId);
              if (result.success) {
                Alert.alert('✓', t('edit_project_delete_success'), [
                  { text: 'OK', onPress: () => navigation.navigate('Main', { screen: 'Projects' }) }
                ]);
              } else {
                Alert.alert(t('register_error_title'), result.message || (language === 'fr' ? 'Impossible de supprimer' : 'Unable to delete project'));
              }
            } catch (error) {
              console.error('Erreur suppression:', error);
              Alert.alert(t('register_error_title'), language === 'fr' ? 'Impossible de supprimer' : 'Unable to delete project');
            }
          }
        }
      ]
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <LoadingState label="Loading project..." />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
      
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <ScreenHeader
            title={t('edit_project_title')}
            onBack={() => { if (!isUpdating) navigation.goBack(); }}
            right={
              <>
                <LanguageToggle />
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={handleDeleteProject}
                  disabled={isUpdating}
                >
                  <MaterialCommunityIcons name="trash-can" size={22} color={colors.danger} />
                </TouchableOpacity>
              </>
            }
          />

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Project name *</Text>
              <TextInput
                style={styles.input}
                placeholder="Project name"
                value={formData.name}
                onChangeText={(value) => handleInputChange('name', value)}
                editable={!isUpdating}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Project description..."
                value={formData.description}
                onChangeText={(value) => handleInputChange('description', value)}
                multiline
                numberOfLines={3}
                editable={!isUpdating}
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>{t('edit_project_target_rows')}</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex: 50"
                  keyboardType="numeric"
                  value={formData.targetRows}
                  onChangeText={(value) => handleInputChange('targetRows', value.replace(/[^0-9]/g, ''))}
                  editable={!isUpdating}
                />
              </View>
              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>{t('edit_project_target_stitches')}</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex: 1000"
                  keyboardType="numeric"
                  value={formData.targetStitches}
                  onChangeText={(value) => handleInputChange('targetStitches', value.replace(/[^0-9]/g, ''))}
                  editable={!isUpdating}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Project status</Text>
              <View style={styles.statusContainer}>
                <TouchableOpacity
                  style={[
                    styles.statusButton,
                    formData.status === 'active' && styles.statusButtonActive
                  ]}
                  onPress={() => handleInputChange('status', 'active')}
                  disabled={isUpdating}
                >
                  <Text style={[
                    styles.statusButtonText,
                    formData.status === 'active' && styles.statusButtonTextActive
                  ]}>
                    Active
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[
                    styles.statusButton,
                    formData.status === 'completed' && styles.statusButtonCompleted
                  ]}
                  onPress={() => handleInputChange('status', 'completed')}
                  disabled={isUpdating}
                >
                  <Text style={[
                    styles.statusButtonText,
                    formData.status === 'completed' && styles.statusButtonTextCompleted
                  ]}>
                    Completed
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Pattern link (optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="https://..."
                value={formData.patternUrl}
                onChangeText={(value) => handleInputChange('patternUrl', value)}
                editable={!isUpdating}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Additional notes</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Add notes here..."
                value={formData.notes}
                onChangeText={(value) => handleInputChange('notes', value)}
                multiline
                numberOfLines={4}
                editable={!isUpdating}
              />
            </View>

            <View style={styles.actionButtons}>
              <TouchableOpacity 
                style={[styles.cancelButton, isUpdating && styles.buttonDisabled]}
                onPress={() => navigation.goBack()}
                disabled={isUpdating}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.updateButton, (isUpdating || !formData.name.trim()) && styles.updateButtonDisabled]}
                onPress={handleUpdateProject}
                disabled={isUpdating || !formData.name.trim()}
              >
                {isUpdating ? (
                  <Text style={styles.updateButtonText}>Updating...</Text>
                ) : (
                  <>
                    <MaterialCommunityIcons name="check" size={20} color={colors.onPrimary} />
                    <Text style={styles.updateButtonText}>Update</Text>
                  </>
                )}
              </TouchableOpacity>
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
    backgroundColor: colors.surface,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  deleteButton: {
    padding: spacing.sm,
    marginLeft: spacing.xs,
  },
  form: {
    padding: spacing.xl,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  halfWidth: {
    flex: 1,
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
  statusContainer: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  statusButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radius.sm,
    backgroundColor: colors.border,
    alignItems: 'center',
  },
  statusButtonActive: {
    backgroundColor: colors.success,
  },
  statusButtonCompleted: {
    backgroundColor: colors.info,
  },
  statusButtonText: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.textMuted,
  },
  statusButtonTextActive: {
    color: colors.onPrimary,
  },
  statusButtonTextCompleted: {
    color: colors.onPrimary,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  cancelButton: {
    flex: 1,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  updateButton: {
    flex: 2,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
    gap: spacing.sm,
  },
  updateButtonDisabled: {
    backgroundColor: colors.primaryLight,
    opacity: 0.7,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  cancelButtonText: {
    color: colors.textMuted,
    fontSize: fontSize.bodyLg,
    fontWeight: 'bold',
  },
  updateButtonText: {
    color: colors.onPrimary,
    fontSize: fontSize.bodyLg,
    fontWeight: 'bold',
  },
});
