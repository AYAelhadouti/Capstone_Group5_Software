// src/screens/EditProjectScreen.js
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

export default function EditProjectScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { updateProject, getProjectById } = useProjects();
  
  const projectId = route.params?.projectId;
  const initialProjectData = route.params?.projectData || getProjectById(projectId);
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    hookSize: '5.0',
    yarnType: '',
    color: '',
    targetStitches: '',
    targetRows: '',
    patternUrl: '',
    notes: '',
    status: 'active'
  });
  
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (initialProjectData) {
      setFormData({
        name: initialProjectData.name || '',
        description: initialProjectData.description || '',
        hookSize: initialProjectData.hookSize || '5.0',
        yarnType: initialProjectData.yarnType || '',
        color: initialProjectData.color || '',
        targetStitches: initialProjectData.targetStitches ? String(initialProjectData.targetStitches) : '',
        targetRows: initialProjectData.targetRows ? String(initialProjectData.targetRows) : '',
        patternUrl: initialProjectData.patternUrl || '',
        notes: initialProjectData.notes || '',
        status: initialProjectData.status || 'active'
      });
    }
  }, [initialProjectData]);

  const handleUpdateProject = async () => {
    // Validation
    if (!formData.name.trim()) {
      Alert.alert('Erreur', 'Le nom du projet est requis');
      return;
    }

    if (!projectId) {
      Alert.alert('Erreur', 'ID du projet manquant');
      return;
    }

    setIsLoading(true);

    try {
      const updates = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        hookSize: formData.hookSize || '5.0',
        yarnType: formData.yarnType.trim(),
        color: formData.color.trim(),
        targetStitches: formData.targetStitches ? parseInt(formData.targetStitches) : null,
        targetRows: formData.targetRows ? parseInt(formData.targetRows) : null,
        patternUrl: formData.patternUrl.trim(),
        notes: formData.notes.trim(),
        status: formData.status
      };

      const result = await updateProject(projectId, updates);
      
      if (result.success) {
        Alert.alert(
          'Succès',
          'Projet mis à jour avec succès!',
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
        Alert.alert('Erreur', result.message);
      }
    } catch (error) {
      Alert.alert('Erreur', 'Une erreur est survenue');
      console.error('Erreur mise à jour projet:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const hookSizes = ['2.0', '2.5', '3.0', '3.5', '4.0', '4.5', '5.0', '5.5', '6.0', '6.5', '7.0'];
  const yarnColors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
    '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
    '#F8C471', '#82E0AA', '#F1948A', '#D7BDE2'
  ];

  const handleDeleteProject = () => {
    Alert.alert(
      'Supprimer le projet',
      'Êtes-vous sûr de vouloir supprimer ce projet ? Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              const { deleteProject } = useProjects();
              const result = await deleteProject(projectId);
              if (result.success) {
                Alert.alert('Succès', 'Projet supprimé!', [
                  { text: 'OK', onPress: () => navigation.navigate('Projects') }
                ]);
              }
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de supprimer le projet');
            }
          }
        }
      ]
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
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              disabled={isLoading}
            >
              <MaterialCommunityIcons name="arrow-left" size={24} color="#333" />
            </TouchableOpacity>
            <Text style={styles.title}>Modifier le projet</Text>
            <TouchableOpacity 
              style={styles.deleteButton}
              onPress={handleDeleteProject}
              disabled={isLoading}
            >
              <MaterialCommunityIcons name="trash-can" size={22} color="#FF6B6B" />
            </TouchableOpacity>
          </View>

          {/* Formulaire */}
          <View style={styles.form}>
            {/* Nom du projet */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nom du projet *</Text>
              <TextInput
                style={styles.input}
                placeholder="Nom du projet"
                value={formData.name}
                onChangeText={(value) => handleInputChange('name', value)}
                editable={!isLoading}
              />
            </View>

            {/* Description */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Description du projet..."
                value={formData.description}
                onChangeText={(value) => handleInputChange('description', value)}
                multiline
                numberOfLines={3}
                editable={!isLoading}
              />
            </View>

            {/* Taille de crochet */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Taille de crochet (mm)</Text>
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                style={styles.horizontalScroll}
              >
                {hookSizes.map((size, index) => (
                  <TouchableOpacity
                    key={`hook-${size}-${index}`}
                    style={[
                      styles.sizeButton,
                      formData.hookSize === size && styles.sizeButtonSelected
                    ]}
                    onPress={() => handleInputChange('hookSize', size)}
                    disabled={isLoading}
                  >
                    <Text style={[
                      styles.sizeButtonText,
                      formData.hookSize === size && styles.sizeButtonTextSelected
                    ]}>
                      {size} mm
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Type de fil */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Type de fil</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: Laine, Coton, Acrylique"
                value={formData.yarnType}
                onChangeText={(value) => handleInputChange('yarnType', value)}
                editable={!isLoading}
              />
            </View>

            {/* Couleur */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Couleur</Text>
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                style={styles.horizontalScroll}
              >
                {yarnColors.map((color, index) => (
                  <TouchableOpacity
                    key={`color-${color}-${index}`}
                    style={[
                      styles.colorButton,
                      { backgroundColor: color },
                      formData.color === color && styles.colorButtonSelected
                    ]}
                    onPress={() => handleInputChange('color', color)}
                    disabled={isLoading}
                  />
                ))}
              </ScrollView>
              <TextInput
                style={[styles.input, styles.marginTop]}
                placeholder="Ou saisissez une couleur"
                value={formData.color}
                onChangeText={(value) => handleInputChange('color', value)}
                editable={!isLoading}
              />
            </View>

            {/* Objectifs */}
            <View style={styles.row}>
              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>Objectif points</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex: 1000"
                  keyboardType="numeric"
                  value={formData.targetStitches}
                  onChangeText={(value) => handleInputChange('targetStitches', value)}
                  editable={!isLoading}
                />
              </View>
              
              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>Objectif rangs</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex: 50"
                  keyboardType="numeric"
                  value={formData.targetRows}
                  onChangeText={(value) => handleInputChange('targetRows', value)}
                  editable={!isLoading}
                />
              </View>
            </View>

            {/* Statut */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Statut du projet</Text>
              <View style={styles.statusContainer}>
                <TouchableOpacity
                  style={[
                    styles.statusButton,
                    formData.status === 'active' && styles.statusButtonActive
                  ]}
                  onPress={() => handleInputChange('status', 'active')}
                  disabled={isLoading}
                >
                  <Text style={[
                    styles.statusButtonText,
                    formData.status === 'active' && styles.statusButtonTextActive
                  ]}>
                    Actif
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[
                    styles.statusButton,
                    formData.status === 'completed' && styles.statusButtonCompleted
                  ]}
                  onPress={() => handleInputChange('status', 'completed')}
                  disabled={isLoading}
                >
                  <Text style={[
                    styles.statusButtonText,
                    formData.status === 'completed' && styles.statusButtonTextCompleted
                  ]}>
                    Terminé
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Lien du modèle */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Lien du modèle (optionnel)</Text>
              <TextInput
                style={styles.input}
                placeholder="https://..."
                value={formData.patternUrl}
                onChangeText={(value) => handleInputChange('patternUrl', value)}
                editable={!isLoading}
              />
            </View>

            {/* Notes */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Notes supplémentaires</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Ajoutez des notes ici..."
                value={formData.notes}
                onChangeText={(value) => handleInputChange('notes', value)}
                multiline
                numberOfLines={4}
                editable={!isLoading}
              />
            </View>

            {/* Boutons d'action */}
            <View style={styles.actionButtons}>
              <TouchableOpacity 
                style={[styles.cancelButton, isLoading && styles.buttonDisabled]}
                onPress={() => navigation.goBack()}
                disabled={isLoading}
              >
                <Text style={styles.cancelButtonText}>Annuler</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.updateButton, isLoading && styles.updateButtonDisabled]}
                onPress={handleUpdateProject}
                disabled={isLoading || !formData.name.trim()}
              >
                {isLoading ? (
                  <Text style={styles.updateButtonText}>Mise à jour...</Text>
                ) : (
                  <>
                    <MaterialCommunityIcons name="check" size={20} color="#fff" />
                    <Text style={styles.updateButtonText}>Mettre à jour</Text>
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
  deleteButton: {
    padding: 8,
  },
  form: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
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
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  horizontalScroll: {
    marginTop: 8,
  },
  sizeButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#f0f0f0',
    borderRadius: 20,
    marginRight: 10,
  },
  sizeButtonSelected: {
    backgroundColor: '#f59cd4',
  },
  sizeButtonText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  sizeButtonTextSelected: {
    color: '#fff',
  },
  colorButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorButtonSelected: {
    borderColor: '#333',
    transform: [{ scale: 1.1 }],
  },
  marginTop: {
    marginTop: 10,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  halfWidth: {
    flex: 1,
  },
  statusContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  statusButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
  },
  statusButtonActive: {
    backgroundColor: '#4CAF50',
  },
  statusButtonCompleted: {
    backgroundColor: '#2196F3',
  },
  statusButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  statusButtonTextActive: {
    color: '#fff',
  },
  statusButtonTextCompleted: {
    color: '#fff',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  cancelButton: {
    flex: 1,
    borderWidth: 2,
    borderColor: '#ddd',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  updateButton: {
    flex: 2,
    backgroundColor: '#f59cd4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  updateButtonDisabled: {
    backgroundColor: '#b39ddb',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: 'bold',
  },
  updateButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});