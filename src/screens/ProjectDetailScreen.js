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
import { useProjects } from '../contexts/ProjectContext'; 

export default function ProjectDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { getProjectById, updateProject } = useProjects(); 
  const [project, setProject] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [localRowCount, setLocalRowCount] = useState(0);

  const projectFromParams = route.params?.project;
  const projectId = projectFromParams?.id || route.params?.projectId;

  useEffect(() => {
    const loadProject = async () => {
      setIsLoading(true);
      try {
        console.log('Chargement projet, ID:', projectId, 'Params:', projectFromParams);
        
        if (projectFromParams) {
          console.log('Projet depuis params:', projectFromParams);
          setProject(projectFromParams);
          setLocalRowCount(projectFromParams.rows || projectFromParams.rowCount || 0);
          setIsLoading(false);
          return;
        }
        
        if (projectId) {
          const foundProject = await getProjectById(projectId);
          console.log('Projet depuis DB:', foundProject);
          if (foundProject) {
            setProject(foundProject);
            setLocalRowCount(foundProject.rows || foundProject.rowCount || 0);
          } else {
            Alert.alert('Erreur', 'Projet non trouvé');
            navigation.goBack();
          }
        } else {
          Alert.alert('Erreur', 'ID de projet manquant');
          navigation.goBack();
        }
      } catch (error) {
        Alert.alert('Erreur', 'Impossible de charger le projet');
        console.error('Erreur chargement projet:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadProject();
  }, [projectId, projectFromParams]);

  const handleAddRow = async () => {
    if (isPaused) return;
    
    const newRowCount = localRowCount + 1;
    setLocalRowCount(newRowCount);
    
    if (project) {
      try {
        const updatedProject = await updateProject(project.id, { 
          rows: newRowCount,
          stitches: (project.stitches || 0) + (project.stitchesPerRow || 1),
          lastUpdated: new Date().toISOString()
        });
        
        if (updatedProject) {
          setProject(updatedProject);
        }
      } catch (error) {
        console.error('Erreur mise à jour projet:', error);
      }
    }
  };

  const handleDecrement = async () => {
    if (localRowCount > 0 && !isPaused) {
      const newRowCount = localRowCount - 1;
      setLocalRowCount(newRowCount);
      
      if (project) {
        try {
          const updatedProject = await updateProject(project.id, { 
            rows: newRowCount,
            stitches: Math.max(0, (project.stitches || 0) - (project.stitchesPerRow || 1)),
            lastUpdated: new Date().toISOString()
          });
          
          if (updatedProject) {
            setProject(updatedProject);
          }
        } catch (error) {
          console.error('Erreur mise à jour projet:', error);
        }
      }
    }
  };

  const handlePause = () => {
    setIsPaused(!isPaused);
  };

  const handleReset = () => {
    Alert.alert(
      'Réinitialiser le compteur',
      'Êtes-vous sûr de vouloir remettre le compteur de rangées à zéro?',
      [
        { text: 'Annuler', style: 'cancel' },
        { 
          text: 'Réinitialiser', 
          style: 'destructive',
          onPress: async () => {
            setLocalRowCount(0);
            setIsPaused(false);
            
            if (project) {
              try {
                const updatedProject = await updateProject(project.id, { 
                  rows: 0,
                  stitches: 0,
                  lastUpdated: new Date().toISOString()
                });
                
                if (updatedProject) {
                  setProject(updatedProject);
                }
              } catch (error) {
                console.error('Erreur réinitialisation:', error);
              }
            }
          }
        }
      ]
    );
  };

  const handleAddStitches = () => {
    navigation.navigate('AddStitches', { 
      projectId: project.id,
      projectName: project.name,
      currentStitches: project.stitches || 0
    });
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

  const totalStitches = project.stitches || 0;
  const targetStitches = project.targetStitches || project.target_stitches || 0;
  const progressPercentage = targetStitches > 0 
    ? Math.min(100, Math.round((totalStitches / targetStitches) * 100)) 
    : 0;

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
            })}
          >
            <MaterialCommunityIcons name="pencil" size={22} color="#f59cd4" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content}>
        {/* Section du compteur de rangées - EN HAUT */}
        <View style={styles.counterSection}>
          <Text style={styles.counterTitle}>Compteur de Rangées</Text>
          
          {/* Ligne du haut : Bouton Ajouter et Nombre Total */}
          <View style={styles.topRow}>
            {/* Bouton pour ajouter une rangée (à gauche) */}
            <TouchableOpacity 
              style={[
                styles.controlButton, 
                styles.addButton,
                isPaused && styles.disabledButton
              ]}
              onPress={handleAddRow}
              disabled={isPaused}
            >
              <MaterialCommunityIcons 
                name="plus-circle" 
                size={32} 
                color={isPaused ? "#ccc" : "#fff"} 
              />
              <Text style={[
                styles.buttonText,
                isPaused && styles.disabledText
              ]}>
                Ajouter
              </Text>
              <Text style={[
                styles.buttonText,
                isPaused && styles.disabledText
              ]}>
                une rangée
              </Text>
            </TouchableOpacity>
            
            {/* Affichage du nombre total de rangées (au centre) */}
            <View style={styles.totalRowsContainer}>
              <Text style={styles.totalRowsLabel}>RANGÉES</Text>
              <Text style={[
                styles.totalRowsNumber,
                isPaused && styles.pausedNumber
              ]}>
                {localRowCount}
              </Text>
              <Text style={styles.totalRowsLabel}>TOTALES</Text>
              {isPaused && (
                <View style={styles.pausedIndicator}>
                  <Text style={styles.pausedText}>PAUSE</Text>
                </View>
              )}
            </View>
            
            {/* Bouton pour décrémenter (à droite) */}
            <TouchableOpacity 
              style={[
                styles.controlButton, 
                styles.decrementButton,
                (localRowCount === 0 || isPaused) && styles.disabledButton
              ]}
              onPress={handleDecrement}
              disabled={localRowCount === 0 || isPaused}
            >
              <MaterialCommunityIcons 
                name="minus-circle" 
                size={32} 
                color={(localRowCount === 0 || isPaused) ? "#aaa" : "#fff"} 
              />
              <Text style={[
                styles.buttonText,
                (localRowCount === 0 || isPaused) && styles.disabledText
              ]}>
                Décrémenter
              </Text>
            </TouchableOpacity>
          </View>
          
          {/* Ligne du bas : Boutons Pause et Reset */}
          <View style={styles.bottomRow}>
            {/* Bouton pause (à gauche) */}
            <TouchableOpacity 
              style={[
                styles.controlButton, 
                styles.pauseButton,
                isPaused && styles.pauseButtonActive
              ]}
              onPress={handlePause}
            >
              <MaterialCommunityIcons 
                name={isPaused ? "play-circle" : "pause-circle"} 
                size={32} 
                color="#fff" 
              />
              <Text style={styles.buttonText}>
                {isPaused ? "Reprendre" : "Pause"}
              </Text>
            </TouchableOpacity>
            
            {/* Bouton reset (à droite) */}
            <TouchableOpacity 
              style={[
                styles.controlButton, 
                styles.resetButton,
                (localRowCount === 0 || isPaused) && styles.disabledButton
              ]}
              onPress={handleReset}
              disabled={localRowCount === 0 || isPaused}
            >
              <MaterialCommunityIcons 
                name="restart" 
                size={32} 
                color={(localRowCount === 0 || isPaused) ? "#aaa" : "#fff"} 
              />
              <Text style={[
                styles.buttonText,
                (localRowCount === 0 || isPaused) && styles.disabledText
              ]}>
                Réinitialiser
              </Text>
            </TouchableOpacity>
          </View>

          {/* Informations supplémentaires */}
          <View style={styles.counterInfo}>
            <Text style={styles.infoText}>
              Points totaux: {project.stitches || 0} points
            </Text>
            <Text style={styles.infoText}>
              Points par rangée: {project.stitchesPerRow || 1} point(s)
            </Text>
            {project.lastUpdated && (
              <Text style={styles.infoTextSmall}>
                Dernière mise à jour: {new Date(project.lastUpdated).toLocaleString('fr-FR')}
              </Text>
            )}
          </View>
        </View>

        {/* Carte d'information principale */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[
              styles.statusBadge,
              { backgroundColor: (project.status || 'active') === 'active' ? '#4CAF50' : '#FF9800' }
            ]}>
              <Text style={styles.statusText}>
                {(project.status || 'active') === 'active' ? 'Actif' : 'Terminé'}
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
                {(project.createdAt || project.created_at) 
                  ? new Date(project.createdAt || project.created_at).toLocaleDateString('fr-FR') 
                  : 'N/A'}
              </Text>
            </View>

            <View style={styles.detailItem}>
              <MaterialCommunityIcons name="account" size={20} color="#666" />
              <Text style={styles.detailLabel}>Propriétaire</Text>
              <Text style={styles.detailValue}>Vous</Text>
            </View>

            <View style={styles.detailItem}>
              <MaterialCommunityIcons name="progress-clock" size={20} color="#666" />
              <Text style={styles.detailLabel}>Progression</Text>
              <Text style={styles.detailValue}>
                {progressPercentage}%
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
                <Text style={styles.statNumber}>{localRowCount}</Text>
                <Text style={styles.statLabel}>Rangs</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statNumber}>
                  {project.targetStitches || project.target_stitches || '∞'}
                </Text>
                <Text style={styles.statLabel}>Objectif points</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Section Détails */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Détails du projet</Text>
          <View style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <MaterialCommunityIcons name="needle" size={20} color="#666" />
              <Text style={styles.detailLabelSmall}>Taille crochet:</Text>
              <Text style={styles.detailValueSmall}>
                {project.hookSize || project.hook_size || '5.0'} mm
              </Text>
            </View>
            
            <View style={styles.detailRow}>
              <MaterialCommunityIcons name="yarn" size={20} color="#666" />
              <Text style={styles.detailLabelSmall}>Type de fil:</Text>
              <Text style={styles.detailValueSmall}>
                {project.yarnType || project.yarn_type || 'Non spécifié'}
              </Text>
            </View>
            
            {(project.color) && (
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="palette" size={20} color="#666" />
                <Text style={styles.detailLabelSmall}>Couleur:</Text>
                <View style={[styles.colorDot, { backgroundColor: project.color }]} />
                <Text style={styles.detailValueSmall}>{project.color}</Text>
              </View>
            )}

            {(project.patternUrl || project.pattern_url) && (
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="link" size={20} color="#666" />
                <Text style={styles.detailLabelSmall}>Modèle:</Text>
                <Text style={[styles.detailValueSmall, { color: '#2196F3' }]}>
                  {project.patternUrl || project.pattern_url}
                </Text>
              </View>
            )}

            <View style={styles.detailRow}>
              <MaterialCommunityIcons name="counter" size={20} color="#666" />
              <Text style={styles.detailLabelSmall}>Points/rangée:</Text>
              <Text style={styles.detailValueSmall}>
                {project.stitchesPerRow || 1}
              </Text>
            </View>
          </View>
        </View>

        {/* Section Notes */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Notes</Text>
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
        onPress={handleAddStitches}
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
  counterSection: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  counterTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  controlButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 10,
    width: '30%',
    minHeight: 100,
  },
  addButton: {
    backgroundColor: '#4CAF50', 
  },
  decrementButton: {
    backgroundColor: '#FF9800', 
  },
  pauseButton: {
    backgroundColor: '#2196F3', 
  },
  pauseButtonActive: {
    backgroundColor: '#4CAF50', 
  },
  resetButton: {
    backgroundColor: '#F44336', 
  },
  disabledButton: {
    backgroundColor: '#e0e0e0',
  },
  totalRowsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '35%',
  },
  totalRowsLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  totalRowsNumber: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#f59cd4',
    marginVertical: 5,
  },
  pausedNumber: {
    color: '#ccc',
  },
  pausedIndicator: {
    marginTop: 5,
    paddingHorizontal: 10,
    paddingVertical: 2,
    backgroundColor: '#FF9800',
    borderRadius: 10,
  },
  pausedText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 8,
  },
  disabledText: {
    color: '#aaa',
  },
  counterInfo: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    alignItems: 'center',
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  infoTextSmall: {
    fontSize: 12,
    color: '#999',
    marginTop: 10,
    fontStyle: 'italic',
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