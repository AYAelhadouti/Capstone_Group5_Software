// src/screens/ProjectsScreen.js
import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Alert,
  Animated,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useProjects } from '../contexts/ProjectContext';
import Swipeable from 'react-native-gesture-handler/Swipeable';

// Si Swipeable ne fonctionne pas, on utilise une version simple
const ProjectItem = ({ item, onPress, onDelete }) => {
  const swipeableRef = useRef(null);
  const [isSwiped, setIsSwiped] = useState(false);

  const renderRightActions = (progress, dragX) => {
    const scale = dragX.interpolate({
      inputRange: [-100, 0],
      outputRange: [1, 0],
      extrapolate: 'clamp',
    });

    return (
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => {
          swipeableRef.current?.close();
          Alert.alert(
            'Supprimer le projet',
            `Êtes-vous sûr de vouloir supprimer "${item.name}" ?`,
            [
              { text: 'Annuler', style: 'cancel' },
              {
                text: 'Supprimer',
                style: 'destructive',
                onPress: () => {
                  onDelete(item.id);
                },
              },
            ]
          );
        }}
      >
        <Animated.View style={{ transform: [{ scale }] }}>
          <MaterialCommunityIcons name="trash-can" size={24} color="#FFF" />
        </Animated.View>
      </TouchableOpacity>
    );
  };

  // Version simple si Swipeable ne marche pas
  const SimpleProjectItem = () => (
    <View style={styles.projectCard}>
      <TouchableOpacity 
        onPress={onPress} 
        style={styles.projectTouchable}
        onLongPress={() => {
          Alert.alert(
            'Options du projet',
            `Que voulez-vous faire avec "${item.name}" ?`,
            [
              { text: 'Annuler', style: 'cancel' },
              {
                text: 'Supprimer',
                style: 'destructive',
                onPress: () => onDelete(item.id),
              },
              { 
                text: 'Éditer', 
                onPress: () => navigation.navigate('EditProject', { projectId: item.id })
              },
            ]
          );
        }}
      >
        <View style={styles.projectHeader}>
          <MaterialCommunityIcons name="folder" size={24} color="#f59cd4" />
          <Text style={styles.projectName} numberOfLines={1}>{item.name}</Text>
          <View style={[
            styles.statusBadge,
            { backgroundColor: item.status === 'active' ? '#4CAF50' : '#FF9800' }
          ]}>
            <Text style={styles.statusText}>
              {item.status === 'active' ? 'Actif' : 'Terminé'}
            </Text>
          </View>
        </View>
        
        {item.description && (
          <Text style={styles.projectDescription} numberOfLines={2}>
            {item.description}
          </Text>
        )}
        
        <View style={styles.projectStats}>
          <View style={styles.statItem}>
            <MaterialCommunityIcons name="needle" size={16} color="#666" />
            <Text style={styles.statText}>{item.stitches || 0} points</Text>
          </View>
          <View style={styles.statItem}>
            <MaterialCommunityIcons name="format-line-spacing" size={16} color="#666" />
            <Text style={styles.statText}>{item.rows || 0} rangs</Text>
          </View>
          <View style={styles.statItem}>
            <MaterialCommunityIcons name="calendar" size={16} color="#666" />
            <Text style={styles.statText}>
              {item.createdAt ? new Date(item.createdAt).toLocaleDateString('fr-FR') : 'N/A'}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
      
      {/* Bouton de suppression visible en permanence */}
      <TouchableOpacity
        style={styles.deleteButtonSmall}
        onPress={() => {
          Alert.alert(
            'Supprimer le projet',
            `Êtes-vous sûr de vouloir supprimer "${item.name}" ?`,
            [
              { text: 'Annuler', style: 'cancel' },
              {
                text: 'Supprimer',
                style: 'destructive',
                onPress: () => onDelete(item.id),
              },
            ]
          );
        }}
      >
        <MaterialCommunityIcons name="trash-can-outline" size={20} color="#FF6B6B" />
      </TouchableOpacity>
    </View>
  );

  // Essayez d'abord avec Swipeable, sinon utilisez la version simple
  try {
    return (
      <Swipeable
        ref={swipeableRef}
        renderRightActions={renderRightActions}
        rightThreshold={40}
        onSwipeableWillOpen={() => setIsSwiped(true)}
        onSwipeableWillClose={() => setIsSwiped(false)}
      >
        <View style={styles.projectCard}>
          <TouchableOpacity onPress={onPress} style={styles.projectTouchable}>
            <View style={styles.projectHeader}>
              <MaterialCommunityIcons name="folder" size={24} color="#f59cd4" />
              <Text style={styles.projectName} numberOfLines={1}>{item.name}</Text>
              <View style={[
                styles.statusBadge,
                { backgroundColor: item.status === 'active' ? '#4CAF50' : '#FF9800' }
              ]}>
                <Text style={styles.statusText}>
                  {item.status === 'active' ? 'Actif' : 'Terminé'}
                </Text>
              </View>
            </View>
            
            {item.description && (
              <Text style={styles.projectDescription} numberOfLines={2}>
                {item.description}
              </Text>
            )}
            
            <View style={styles.projectStats}>
              <View style={styles.statItem}>
                <MaterialCommunityIcons name="needle" size={16} color="#666" />
                <Text style={styles.statText}>{item.stitches || 0} points</Text>
              </View>
              <View style={styles.statItem}>
                <MaterialCommunityIcons name="format-line-spacing" size={16} color="#666" />
                <Text style={styles.statText}>{item.rows || 0} rangs</Text>
              </View>
              <View style={styles.statItem}>
                <MaterialCommunityIcons name="calendar" size={16} color="#666" />
                <Text style={styles.statText}>
                  {item.createdAt ? new Date(item.createdAt).toLocaleDateString('fr-FR') : 'N/A'}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>
      </Swipeable>
    );
  } catch (error) {
    // Fallback à la version simple si Swipeable échoue
    return <SimpleProjectItem />;
  }
};

export default function ProjectsScreen() {
  const navigation = useNavigation();
  const { projects, isLoading, deleteProject } = useProjects();

  const handleDeleteProject = async (projectId) => {
    try {
      const result = await deleteProject(projectId);
      if (result.success) {
        Alert.alert('Succès', 'Projet supprimé avec succès!');
      } else {
        Alert.alert('Erreur', result.message || 'Impossible de supprimer le projet');
      }
    } catch (error) {
      Alert.alert('Erreur', 'Une erreur est survenue lors de la suppression');
    }
  };

  const renderProjectItem = ({ item }) => (
    <ProjectItem
      item={item}
      onPress={() => navigation.navigate('ProjectDetail', {
        projectId: item.id,
        projectName: item.name,
        description: item.description,
        status: item.status
      })}
      onDelete={handleDeleteProject}
    />
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#333" />
        </TouchableOpacity>
        
        <Text style={styles.headerTitle}>Mes Projets</Text>
        
        <TouchableOpacity 
          style={styles.addButton}
          onPress={() => navigation.navigate('CreateProject')}
        >
          <MaterialCommunityIcons name="plus" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Section Actions Rapides */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Actions Rapides</Text>
          <View style={styles.actionsContainer}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => navigation.navigate('CreateProject')}
            >
              <MaterialCommunityIcons name="plus-circle" size={28} color="#f59cd4" />
              <Text style={styles.actionText}>Nouveau projet</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => {
                Alert.alert(
                  'Partager',
                  'Que souhaitez-vous partager ?',
                  [
                    { text: 'Annuler', style: 'cancel' },
                    { text: 'Tous les projets', onPress: () => alert('Partage de tous les projets') },
                    { text: 'Projet sélectionné', onPress: () => alert('Sélectionnez un projet d\'abord') },
                  ]
                );
              }}
            >
              <MaterialCommunityIcons name="share-variant" size={28} color="#f59cd4" />
              <Text style={styles.actionText}>Partager</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => navigation.navigate('SessionHistory')}
            >
              <MaterialCommunityIcons name="history" size={28} color="#f59cd4" />
              <Text style={styles.actionText}>Historique</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => alert('Session en cours')}
            >
              <MaterialCommunityIcons name="play-circle" size={28} color="#f59cd4" />
              <Text style={styles.actionText}>Session</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Section Projets */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Mes Projets ({projects.length})</Text>
            <TouchableOpacity 
              style={styles.filterButton}
              onPress={() => alert('Filtrer')}
            >
              <MaterialCommunityIcons name="filter" size={20} color="#f59cd4" />
            </TouchableOpacity>
          </View>

          {isLoading ? (
            <View style={styles.loadingContainer}>
              <MaterialCommunityIcons name="loading" size={40} color="#f59cd4" />
              <Text style={styles.loadingText}>Chargement des projets...</Text>
            </View>
          ) : projects.length === 0 ? (
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons name="folder-open" size={80} color="#ddd" />
              <Text style={styles.emptyTitle}>Aucun projet</Text>
              <Text style={styles.emptyText}>
                Créez votre premier projet pour commencer à compter vos points!
              </Text>
              <TouchableOpacity 
                style={styles.createButton}
                onPress={() => navigation.navigate('CreateProject')}
              >
                <MaterialCommunityIcons name="plus" size={20} color="#fff" />
                <Text style={styles.createButtonText}>Créer un projet</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={projects}
              renderItem={renderProjectItem}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              contentContainerStyle={styles.listContainer}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>



        {/* Section Statistiques Globales */}
        {projects.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Statistiques Globales</Text>
            <View style={styles.statsCard}>
              <View style={styles.statRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statNumber}>
                    {projects.reduce((total, project) => total + (project.stitches || 0), 0)}
                  </Text>
                  <Text style={styles.statLabel}>Points totaux</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statNumber}>
                    {projects.reduce((total, project) => total + (project.rows || 0), 0)}
                  </Text>
                  <Text style={styles.statLabel}>Rangs totaux</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statNumber}>
                    {projects.filter(p => p.status === 'active').length}
                  </Text>
                  <Text style={styles.statLabel}>Projets actifs</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Section Notes */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Notes Récentes</Text>
            <TouchableOpacity>
              <Text style={styles.addButton}>+ Ajouter</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.notesCard}>
            <MaterialCommunityIcons name="note-text" size={40} color="#ddd" />
            <Text style={styles.noDataText}>Aucune note récente</Text>
          </View>
        </View>
      </ScrollView>

      {/* Bouton d'action flottant */}
      <TouchableOpacity 
        style={styles.floatingButton}
        onPress={() => navigation.navigate('CreateProject')}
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
  scrollContent: {
    padding: 16,
    paddingBottom: 80,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  addButton: {
    backgroundColor: '#f59cd4',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  filterButton: {
    padding: 8,
  },
  actionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionButton: {
    width: '48%',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  actionText: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  emptyContainer: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#999',
    marginTop: 20,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    color: '#AAA',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  createButton: {
    backgroundColor: '#f59cd4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  listContainer: {
    paddingBottom: 8,
  },
  projectCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    position: 'relative',
  },
  projectTouchable: {
    flex: 1,
  },
  projectHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  projectName: {
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 12,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  projectDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 12,
  },
  projectStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingTop: 12,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statText: {
    fontSize: 12,
    color: '#666',
  },
  deleteButton: {
    backgroundColor: '#FF6B6B',
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    height: '100%',
    borderRadius: 12,
    marginLeft: 8,
  },
  deleteButtonSmall: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 8,
  },
  hintContainer: {
    backgroundColor: '#FFF8E1',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    alignItems: 'center',
  },
  hintText: {
    fontSize: 14,
    color: '#FF9800',
    textAlign: 'center',
  },
  statsCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statBox: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#f59cd4',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  notesCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  addButton: {
    fontSize: 14,
    color: '#ffa9df',
    fontWeight: '500',
  },
  noDataText: {
    fontSize: 18,
    color: '#999',
    marginTop: 16,
    marginBottom: 8,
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