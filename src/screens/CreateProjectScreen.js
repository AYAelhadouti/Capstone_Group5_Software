// src/screens/CreateProjectScreen.js - VERSION CORRIGÉE
import React, { useState, useRef } from 'react'; // Ajoutez useRef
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
  ActivityIndicator, // Ajoutez ActivityIndicator
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useProjects } from '../contexts/ProjectContext';
import { useAuth } from '../contexts/AuthContext';

export default function CreateProjectScreen({ navigation }) {
  const { createProject } = useProjects();
  const { currentUser } = useAuth();
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    hookSize: '5.0',
    yarnType: '',
    color: '',
    targetStitches: '',
    targetRows: '',
    patternUrl: '',
    notes: ''
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false); // 🔒 Nouveau state
  const lastSubmitRef = useRef(0); // 🔒 Pour éviter les soumissions rapides

  const handleCreateProject = async () => {
    // 🔒 EMPÊCHER LES DOUBLES SOUMISSIONS
    const now = Date.now();
    if (now - lastSubmitRef.current < 2000) { // 2 secondes entre les soumissions
      console.log('⏳ Trop rapide, attendez...');
      return;
    }
    
    if (isSubmitting) {
      console.log('⏳ Déjà en cours de soumission...');
      return;
    }

    if (!formData.name.trim()) {
      Alert.alert('Erreur', 'Veuillez donner un nom à votre projet');
      return;
    }

    if (!currentUser) {
      Alert.alert('Erreur', 'Vous devez être connecté pour créer un projet');
      return;
    }

    lastSubmitRef.current = now;
    setIsSubmitting(true); // 🔒 Bloquer
    setIsLoading(true);

    try {
      const projectData = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        hookSize: formData.hookSize || '5.0',
        yarnType: formData.yarnType.trim(),
        color: formData.color.trim(),
        targetStitches: formData.targetStitches ? parseInt(formData.targetStitches) : null,
        targetRows: formData.targetRows ? parseInt(formData.targetRows) : null,
        patternUrl: formData.patternUrl.trim(),
        notes: formData.notes.trim(),
        stitches: 0,
        rows: 0,
        status: 'active'
      };

      console.log('🔄 Création projet:', projectData.name);
      const result = await createProject(projectData);
      
      if (result.success) {
        console.log('✅ Projet créé:', result.project?.id);
        
        Alert.alert(
          'Succès',
          'Projet créé avec succès!',
          [
            { 
              text: 'Voir le projet', 
              onPress: () => {
                // ✅ NAVIGUER VERS LE DÉTAIL, PAS REMPLACER
                navigation.navigate('ProjectDetail', {
                  projectId: result.project.id,
                  projectName: result.project.name
                });
              }
            },
            { 
              text: 'Créer un autre', 
              onPress: () => {
                // Réinitialiser le formulaire
                setFormData({
                  name: '',
                  description: '',
                  hookSize: '5.0',
                  yarnType: '',
                  color: '',
                  targetStitches: '',
                  targetRows: '',
                  patternUrl: '',
                  notes: ''
                });
              },
              style: 'cancel'
            }
          ]
        );
      } else {
        Alert.alert('Erreur', result.message);
      }
    } catch (error) {
      Alert.alert('Erreur', 'Une erreur est survenue');
      console.error('Erreur création projet:', error);
    } finally {
      setIsLoading(false);
      setIsSubmitting(false); // 🔓 Débloquer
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
              disabled={isLoading || isSubmitting}
            >
              <MaterialCommunityIcons name="arrow-left" size={24} color="#333" />
            </TouchableOpacity>
            <Text style={styles.title}>Nouveau projet</Text>
            <View style={styles.headerSpacer} />
          </View>

          {/* Formulaire */}
          <View style={styles.form}>
            {/* Nom du projet */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nom du projet *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: Écharpe d'hiver"
                value={formData.name}
                onChangeText={(value) => handleInputChange('name', value)}
                editable={!(isLoading || isSubmitting)}
              />
            </View>

            {/* Description */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Décrivez votre projet..."
                value={formData.description}
                onChangeText={(value) => handleInputChange('description', value)}
                multiline
                numberOfLines={3}
                editable={!(isLoading || isSubmitting)}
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
                      formData.hookSize === size && styles.sizeButtonSelected,
                      (isLoading || isSubmitting) && styles.buttonDisabled
                    ]}
                    onPress={() => handleInputChange('hookSize', size)}
                    disabled={isLoading || isSubmitting}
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
                editable={!(isLoading || isSubmitting)}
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
                      formData.color === color && styles.colorButtonSelected,
                      (isLoading || isSubmitting) && styles.buttonDisabled
                    ]}
                    onPress={() => handleInputChange('color', color)}
                    disabled={isLoading || isSubmitting}
                  />
                ))}
              </ScrollView>
              <TextInput
                style={[styles.input, styles.marginTop]}
                placeholder="Ou saisissez une couleur"
                value={formData.color}
                onChangeText={(value) => handleInputChange('color', value)}
                editable={!(isLoading || isSubmitting)}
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
                  editable={!(isLoading || isSubmitting)}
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
                  editable={!(isLoading || isSubmitting)}
                />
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
                editable={!(isLoading || isSubmitting)}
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
                editable={!(isLoading || isSubmitting)}
              />
            </View>

            {/* Bouton de création */}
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
                  <ActivityIndicator color="#fff" size="small" />
                  <Text style={styles.createButtonText}>Création en cours...</Text>
                </>
              ) : (
                <>
                  <MaterialCommunityIcons name="plus-circle" size={20} color="#fff" />
                  <Text style={styles.createButtonText}>Créer le projet</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Exemples de projets */}
          <View style={styles.examples}>
            <Text style={styles.examplesTitle}>Idées de projets</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <TouchableOpacity 
                style={[styles.exampleCard, (isLoading || isSubmitting) && styles.buttonDisabled]}
                onPress={() => {
                  if (isLoading || isSubmitting) return;
                  setFormData({
                    name: 'Écharpe rayée',
                    description: 'Écharpe en laine avec rayures colorées',
                    hookSize: '6.0',
                    yarnType: 'Laine',
                    color: '#45B7D1',
                    targetStitches: '200',
                    targetRows: '60',
                    patternUrl: '',
                    notes: 'Utiliser 2 couleurs alternées'
                  });
                }}
                disabled={isLoading || isSubmitting}
              >
                <MaterialCommunityIcons name="scarf" size={32} color="#45B7D1" />
                <Text style={styles.exampleText}>Écharpe</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.exampleCard, (isLoading || isSubmitting) && styles.buttonDisabled]}
                onPress={() => {
                  if (isLoading || isSubmitting) return;
                  setFormData({
                    name: 'Couverture bébé',
                    description: 'Petite couverture en coton doux',
                    hookSize: '4.0',
                    yarnType: 'Coton',
                    color: '#FF6B6B',
                    targetStitches: '150',
                    targetRows: '80',
                    patternUrl: '',
                    notes: 'Point de coquille'
                  });
                }}
                disabled={isLoading || isSubmitting}
              >
                <MaterialCommunityIcons name="baby" size={32} color="#FF6B6B" />
                <Text style={styles.exampleText}>Couverture</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.exampleCard, (isLoading || isSubmitting) && styles.buttonDisabled]}
                onPress={() => {
                  if (isLoading || isSubmitting) return;
                  setFormData({
                    name: 'Amigurumi ours',
                    description: 'Petit ours en peluche',
                    hookSize: '3.0',
                    yarnType: 'Acrylique',
                    color: '#F7DC6F',
                    targetStitches: '500',
                    targetRows: '',
                    patternUrl: '',
                    notes: 'Remplir avec fibre creuse'
                  });
                }}
                disabled={isLoading || isSubmitting}
              >
                <MaterialCommunityIcons name="teddy-bear" size={32} color="#F7DC6F" />
                <Text style={styles.exampleText}>Amigurumi</Text>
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
  buttonDisabled: {
    opacity: 0.5,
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
  createButton: {
    backgroundColor: '#ffa9df',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    borderRadius: 12,
    marginTop: 20,
    gap: 12,
  },
  createButtonDisabled: {
    backgroundColor: '#f59cd4',
    opacity: 0.7,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  examples: {
    paddingHorizontal: 20,
    marginTop: 20,
  },
  examplesTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  exampleCard: {
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    marginRight: 12,
    minWidth: 120,
    borderWidth: 1,
    borderColor: '#eee',
  },
  exampleText: {
    marginTop: 8,
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
});