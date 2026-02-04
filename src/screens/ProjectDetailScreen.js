// src/screens/ProjectDetailScreen.js
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useProjects } from '../contexts/ProjectContext'; // CHANGÉ: useProjects

export default function ProjectDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { getProjectById } = useProjects(); // CHANGÉ: useProjects
  const [project, setProject] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const projectId = route.params?.projectId;

  useEffect(() => {
    if (projectId) {
      loadProject();
    } else {
      setIsLoading(false);
    }
  }, [projectId]);

  const loadProject = () => {
    setIsLoading(true);
    try {
      const foundProject = getProjectById(projectId);
      if (foundProject) {
        setProject(foundProject);
      } else {
        Alert.alert('Erreur', 'Projet non trouvé');
        navigation.goBack();
      }
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de charger le projet');
      console.error('Erreur chargement projet:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#f59cd4" />
          <Text style={styles.loadingText}>Chargement du projet...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!project) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <MaterialCommunityIcons name="alert-circle" size={60} color="#FF9800" />
          <Text style={styles.errorText}>Projet non trouvé</Text>
          <TouchableOpacity 
            style={styles.backButtonLarge}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backButtonText}>Retour</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* En-tête */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#333" />
        </TouchableOpacity>
        
        <Text style={styles.headerTitle} numberOfLines={1}>
          {project.name || 'Nom du projet'}
        </Text>
        
        <View style={styles.headerRight}>
          <TouchableOpacity   
            style={styles.iconButton}
            onPress={() => navigation.navigate('EditProject', { 
              projectId: project.id,
              projectData: project 
    })}>
            <MaterialCommunityIcons name="pencil" size={22} color="#f59cd4" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content}>
        {/* Carte d'information principale */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[
              styles.statusBadge,
              { backgroundColor: project.status === 'active' ? '#4CAF50' : '#FF9800' }
            ]}>
              <Text style={styles.statusText}>
                {project.status === 'active' ? 'Actif' : 'Terminé'}
              </Text>
            </View>
            <Text style={styles.projectId}>ID: {project.id || 'N/A'}</Text>
          </View>

          <Text style={styles.projectName}>{project.name || 'Nom du projet'}</Text>
          
          {project.description && (
            <View style={styles.descriptionSection}>
              <Text style={styles.sectionTitle}>Description</Text>
              <Text style={styles.description}>{project.description}</Text>
            </View>
          )}

          <View style={styles.detailsGrid}>
            <View style={styles.detailItem}>
              <MaterialCommunityIcons name="calendar" size={20} color="#666" />
              <Text style={styles.detailLabel}>Créé le</Text>
              <Text style={styles.detailValue}>
                {project.createdAt ? new Date(project.createdAt).toLocaleDateString('fr-FR') : 'N/A'}
              </Text>
            </View>

            {project.budget && (
              <View style={styles.detailItem}>
                <MaterialCommunityIcons name="cash" size={20} color="#666" />
                <Text style={styles.detailLabel}>Budget</Text>
                <Text style={styles.detailValue}>{project.budget} €</Text>
              </View>
            )}

            <View style={styles.detailItem}>
              <MaterialCommunityIcons name="account" size={20} color="#666" />
              <Text style={styles.detailLabel}>Propriétaire</Text>
              <Text style={styles.detailValue}>Vous</Text>
            </View>

            <View style={styles.detailItem}>
              <MaterialCommunityIcons name="progress-clock" size={20} color="#666" />
              <Text style={styles.detailLabel}>Progression</Text>
              <Text style={styles.detailValue}>
                {project.stitches && project.targetStitches 
                  ? `${Math.round((project.stitches / project.targetStitches) * 100)}%`
                  : '0%'}
              </Text>
            </View>
          </View>

          {/* Statistiques du projet */}
          <View style={styles.projectStatsSection}>
            <Text style={styles.sectionTitle}>Statistiques</Text>
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statNumber}>{project.stitches || 0}</Text>
                <Text style={styles.statLabel}>Points</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statNumber}>{project.rows || 0}</Text>
                <Text style={styles.statLabel}>Rangs</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statNumber}>
                  {project.targetStitches || '∞'}
                </Text>
                <Text style={styles.statLabel}>Objectif</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Section Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Actions rapides</Text>
          <View style={styles.actionsContainer}>
            <TouchableOpacity style={styles.actionButton}>
              <MaterialCommunityIcons name="plus-circle" size={24} color="#f59cd4" />
              <Text style={styles.actionText}>Ajouter points</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionButton}>
              <MaterialCommunityIcons name="file-document" size={24} color="#f59cd4" />
              <Text style={styles.actionText}>Documents</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionButton}>
              <MaterialCommunityIcons name="chart-bar" size={24} color="#f59cd4" />
              <Text style={styles.actionText}>Rapports</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionButton}>
              <MaterialCommunityIcons name="share-variant" size={24} color="#f59cd4" />
              <Text style={styles.actionText}>Partager</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Section Détails */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Détails du projet</Text>
          <View style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <MaterialCommunityIcons name="needle" size={20} color="#666" />
              <Text style={styles.detailLabelSmall}>Taille crochet:</Text>
              <Text style={styles.detailValueSmall}>{project.hookSize || 'N/A'} mm</Text>
            </View>
            
            <View style={styles.detailRow}>
              <MaterialCommunityIcons name="yarn" size={20} color="#666" />
              <Text style={styles.detailLabelSmall}>Type de fil:</Text>
              <Text style={styles.detailValueSmall}>{project.yarnType || 'Non spécifié'}</Text>
            </View>
            
            {project.color && (
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="palette" size={20} color="#666" />
                <Text style={styles.detailLabelSmall}>Couleur:</Text>
                <View style={[styles.colorDot, { backgroundColor: project.color }]} />
                <Text style={styles.detailValueSmall}>{project.color}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Section Notes */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <TouchableOpacity>
              <Text style={styles.addButton}>+ Ajouter</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.notesCard}>
            {project.notes ? (
              <Text style={styles.notesText}>{project.notes}</Text>
            ) : (
              <>
                <Text style={styles.noDataText}>Aucune note pour le moment</Text>
                <Text style={styles.hintText}>Ajoutez des notes importantes sur votre projet</Text>
              </>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Bouton d'action flottant */}
      <TouchableOpacity 
        style={styles.floatingButton}
        onPress={() => alert('Ajouter des points')}
      >
        <MaterialCommunityIcons name="plus" size={28} color="#FFF" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 20,
    color: '#FF9800',
    marginTop: 16,
    marginBottom: 24,
  },
  backButtonLarge: {
    backgroundColor: '#f59cd4',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginHorizontal: 8,
  },
  headerRight: {
    width: 40,
    alignItems: 'flex-end',
  },
  iconButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  projectId: {
    fontSize: 12,
    color: '#666',
  },
  projectName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  descriptionSection: {
    marginBottom: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  detailItem: {
    width: '48%',
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 6,
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  projectStatsSection: {
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statBox: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#f59cd4',
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  addButton: {
    fontSize: 14,
    color: '#ffa9df',
    fontWeight: '500',
  },
  actionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionButton: {
    width: '48%',
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  actionText: {
    marginTop: 8,
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  detailsCard: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailLabelSmall: {
    fontSize: 14,
    color: '#666',
    marginLeft: 12,
    marginRight: 8,
    width: 100,
  },
  detailValueSmall: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
    flex: 1,
  },
  colorDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginRight: 8,
  },
  notesCard: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  notesText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  noDataText: {
    fontSize: 16,
    color: '#999',
    marginBottom: 8,
    textAlign: 'center',
  },
  hintText: {
    fontSize: 12,
    color: '#CCC',
    textAlign: 'center',
  },
  floatingButton: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#f59cd4',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});  