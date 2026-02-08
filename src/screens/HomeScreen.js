// src/screens/HomeScreen.js - VERSION AVEC REMOVE ET PAUSE/RESET DANS STITCH AREA
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  ScrollView,
  Alert,
  TextInput,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';

export default function HomeScreen({ navigation }) {
  const { currentUser } = useAuth();
  
  const [totalRows, setTotalRows] = React.useState(0);
  const [totalStitches, setTotalStitches] = React.useState(0);
  const [isPaused, setIsPaused] = React.useState(false);
  const [isEditingRows, setIsEditingRows] = React.useState(false);
  const [isEditingStitches, setIsEditingStitches] = React.useState(false);
  const [tempRowValue, setTempRowValue] = React.useState('0');
  const [tempStitchValue, setTempStitchValue] = React.useState('0');

  const handleAddRow = () => {
    if (isPaused) return; 
    setTotalRows(prev => prev + 1);
  };

  const handleRemoveRow = () => {
    if (isPaused) return; 
    if (totalRows > 0) {
      setTotalRows(prev => prev - 1);
    }
  };

  const handleAddStitch = () => {
    if (isPaused) return; 
    setTotalStitches(prev => prev + 1);
  };

  const handleRemoveStitch = () => {
    if (isPaused) return; 
    if (totalStitches > 0) {
      setTotalStitches(prev => prev - 1);
    }
  };

  const handlePause = () => {
    setIsPaused(prev => !prev);
  };

  const handleResetAll = () => {
    Alert.alert(
      'Reset All Counters',
      'Are you sure you want to reset both counters to zero?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Reset All',
          style: 'destructive',
          onPress: () => {
            setTotalRows(0);
            setTotalStitches(0);
            setIsPaused(false);
          },
        },
      ]
    );
  };

  const handleEditRows = () => {
    if (isPaused) return;
    setTempRowValue(totalRows.toString());
    setIsEditingRows(true);
  };

  const handleSaveRows = () => {
    const newValue = parseInt(tempRowValue) || 0;
    setTotalRows(newValue);
    setIsEditingRows(false);
  };

  const handleCancelEditRows = () => {
    setIsEditingRows(false);
  };

  const handleEditStitches = () => {
    if (isPaused) return;
    setTempStitchValue(totalStitches.toString());
    setIsEditingStitches(true);
  };

  const handleSaveStitches = () => {
    const newValue = parseInt(tempStitchValue) || 0;
    setTotalStitches(newValue);
    setIsEditingStitches(false);
  };

  const handleCancelEditStitches = () => {
    setIsEditingStitches(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f59cd4" />
      
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>SmartCrochet</Text>
          {currentUser && (
            <TouchableOpacity 
              style={styles.profileButton}
              onPress={() => navigation.navigate('Profile')}
            >
              <MaterialCommunityIcons name="account" size={24} color="#fff" />
            </TouchableOpacity>
          )}
        </View>

        {/* Contenu principal */}
        <View style={styles.content}>
          {currentUser ? (
            <>
              <Text style={styles.welcome}>Hello, {currentUser.name}!</Text>
              <Text style={styles.subtitle}>Ready to start a new project?</Text>
              
              {/* Vos statistiques (en premier) */}
              <View style={styles.statsCard}>
                <Text style={styles.statsTitle}>Your statistics</Text>
                <View style={styles.statsRow}>
                  <View style={styles.stat}>
                    <Text style={styles.statNumber}>{currentUser.projects?.length || 0}</Text>
                    <Text style={styles.statLabel}>Projects</Text>
                  </View>
                  <View style={styles.stat}>
                    <Text style={styles.statNumber}>{currentUser.totalStitches || 0}</Text>
                    <Text style={styles.statLabel}>Stitches</Text>
                  </View>
                  <View style={styles.stat}>
                    <Text style={styles.statNumber}>{currentUser.totalHours || 0}</Text>
                    <Text style={styles.statLabel}>Hours</Text>
                  </View>
                </View>
              </View>

              {/* Actions rapides (les 3 boutons) */}
              <View style={styles.quickActions}>
                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={() => navigation.navigate('CreateProject')}
                >
                  <MaterialCommunityIcons name="folder-plus" size={32} color="#f59cd4" />
                  <Text style={styles.actionText}>New project</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={() => navigation.navigate('Projects')}
                >
                  <MaterialCommunityIcons name="view-list" size={32} color="#f59cd4" />
                  <Text style={styles.actionText}>My projects</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={() => navigation.navigate('Profile')}
                >
                  <MaterialCommunityIcons name="account" size={32} color="#f59cd4" />
                  <Text style={styles.actionText}>My profile</Text>
                </TouchableOpacity>
              </View>

              {/* COMPTEUR DE RANGÉES (EN HAUT) */}
              <View style={styles.counterSection}>
                <Text style={styles.counterTitle}>Row Counter</Text>
                
                {/* Ligne du haut : Bouton Ajouter et Nombre Total */}
                <View style={styles.topRow}>
                  {/* Bouton pour ajouter une rangée (à gauche) */}
                  <TouchableOpacity 
                    style={[
                      styles.controlButton, 
                      styles.addButton,
                      isPaused && styles.pausedButton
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
                      isPaused && styles.pausedButtonText
                    ]}>
                      Add
                    </Text>
                    <Text style={[
                      styles.buttonText,
                      isPaused && styles.pausedButtonText
                    ]}>
                      Row
                    </Text>
                  </TouchableOpacity>
                  
                  {/* Affichage du nombre total de rangées (au centre) - ÉDITABLE */}
                  <TouchableOpacity 
                    style={styles.totalContainer}
                    onPress={handleEditRows}
                    disabled={isPaused}
                  >
                    <Text style={styles.totalLabel}>TOTAL</Text>
                    {isEditingRows ? (
                      <View style={styles.editContainer}>
                        <TextInput
                          style={styles.editInput}
                          value={tempRowValue}
                          onChangeText={setTempRowValue}
                          keyboardType="numeric"
                          autoFocus
                          maxLength={6}
                        />
                        <View style={styles.editButtons}>
                          <TouchableOpacity 
                            style={styles.saveButton} 
                            onPress={handleSaveRows}
                          >
                            <Text style={styles.saveButtonText}>✓</Text>
                          </TouchableOpacity>
                          <TouchableOpacity 
                            style={styles.cancelButton} 
                            onPress={handleCancelEditRows}
                          >
                            <Text style={styles.cancelButtonText}>✗</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ) : (
                      <Text style={[
                        styles.totalNumber,
                        isPaused && styles.pausedNumber
                      ]}>
                        {totalRows}
                      </Text>
                    )}
                    <Text style={styles.totalLabel}>ROWS</Text>
                    {!isEditingRows && (
                      <Text style={styles.editHint}>Tap to edit</Text>
                    )}
                  </TouchableOpacity>
                  
                  {/* Bouton remove row (à droite) */}
                  <TouchableOpacity 
                    style={[
                      styles.controlButton, 
                      styles.removeButton,
                      (totalRows === 0 || isPaused) && styles.disabledButton
                    ]}
                    onPress={handleRemoveRow}
                    disabled={totalRows === 0 || isPaused}
                  >
                    <MaterialCommunityIcons 
                      name="minus-circle" 
                      size={32} 
                      color={(totalRows === 0 || isPaused) ? "#aaa" : "#fff"} 
                    />
                    <Text style={[
                      styles.buttonText,
                      (totalRows === 0 || isPaused) && styles.disabledText
                    ]}>
                      Remove
                    </Text>
                    <Text style={[
                      styles.buttonText,
                      (totalRows === 0 || isPaused) && styles.disabledText
                    ]}>
                      Row
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* COMPTEUR DE POINTS (EN BAS) AVEC PAUSE ET RESET ALL */}
              <View style={[styles.counterSection, styles.stitchCounterSection]}>
                <Text style={styles.counterTitle}>Stitch Counter</Text>
                
                {/* Ligne du haut : Bouton Ajouter et Nombre Total */}
                <View style={styles.topRow}>
                  {/* Bouton pour ajouter un point (à gauche) */}
                  <TouchableOpacity 
                    style={[
                      styles.controlButton, 
                      styles.addStitchButton,
                      isPaused && styles.pausedButton
                    ]}
                    onPress={handleAddStitch}
                    disabled={isPaused}
                  >
                    <MaterialCommunityIcons 
                      name="plus-circle" 
                      size={32} 
                      color={isPaused ? "#ccc" : "#fff"} 
                    />
                    <Text style={[
                      styles.buttonText,
                      isPaused && styles.pausedButtonText
                    ]}>
                      Add
                    </Text>
                    <Text style={[
                      styles.buttonText,
                      isPaused && styles.pausedButtonText
                    ]}>
                      Stitch
                    </Text>
                  </TouchableOpacity>
                  
                  {/* Affichage du nombre total de points (au centre) - ÉDITABLE */}
                  <TouchableOpacity 
                    style={styles.totalContainer}
                    onPress={handleEditStitches}
                    disabled={isPaused}
                  >
                    <Text style={styles.totalLabel}>TOTAL</Text>
                    {isEditingStitches ? (
                      <View style={styles.editContainer}>
                        <TextInput
                          style={styles.editInput}
                          value={tempStitchValue}
                          onChangeText={setTempStitchValue}
                          keyboardType="numeric"
                          autoFocus
                          maxLength={6}
                        />
                        <View style={styles.editButtons}>
                          <TouchableOpacity 
                            style={styles.saveButton} 
                            onPress={handleSaveStitches}
                          >
                            <Text style={styles.saveButtonText}>✓</Text>
                          </TouchableOpacity>
                          <TouchableOpacity 
                            style={styles.cancelButton} 
                            onPress={handleCancelEditStitches}
                          >
                            <Text style={styles.cancelButtonText}>✗</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ) : (
                      <Text style={[
                        styles.totalNumber,
                        isPaused && styles.pausedNumber
                      ]}>
                        {totalStitches}
                      </Text>
                    )}
                    <Text style={styles.totalLabel}>STITCHES</Text>
                    {!isEditingStitches && (
                      <Text style={styles.editHint}>Tap to edit</Text>
                    )}
                  </TouchableOpacity>
                  
                  {/* Bouton remove stitch (à droite) */}
                  <TouchableOpacity 
                    style={[
                      styles.controlButton, 
                      styles.removeStitchButton,
                      (totalStitches === 0 || isPaused) && styles.disabledButton
                    ]}
                    onPress={handleRemoveStitch}
                    disabled={totalStitches === 0 || isPaused}
                  >
                    <MaterialCommunityIcons 
                      name="minus-circle" 
                      size={32} 
                      color={(totalStitches === 0 || isPaused) ? "#aaa" : "#fff"} 
                    />
                    <Text style={[
                      styles.buttonText,
                      (totalStitches === 0 || isPaused) && styles.disabledText
                    ]}>
                      Remove
                    </Text>
                    <Text style={[
                      styles.buttonText,
                      (totalStitches === 0 || isPaused) && styles.disabledText
                    ]}>
                      Stitch
                    </Text>
                  </TouchableOpacity>
                </View>
                
                {/* Ligne du bas : Boutons Pause et Reset All */}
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
                      {isPaused ? "Continue" : "Pause"}
                    </Text>
                  </TouchableOpacity>
                  
                  {/* Indicateur Pause (au centre) */}
                  <View style={styles.pauseIndicatorContainer}>
                    {isPaused && (
                      <View style={styles.pausedIndicator}>
                        <Text style={styles.pausedText}>PAUSED</Text>
                      </View>
                    )}
                  </View>
                  
                  {/* Bouton reset all (à droite) */}
                  <TouchableOpacity 
                    style={[
                      styles.controlButton, 
                      styles.resetAllButton,
                      (totalRows === 0 && totalStitches === 0) && styles.disabledButton
                    ]}
                    onPress={handleResetAll}
                    disabled={totalRows === 0 && totalStitches === 0}
                  >
                    <MaterialCommunityIcons 
                      name="delete-sweep" 
                      size={32} 
                      color={(totalRows === 0 && totalStitches === 0) ? "#aaa" : "#fff"} 
                    />
                    <Text style={[
                      styles.buttonText,
                      (totalRows === 0 && totalStitches === 0) && styles.disabledText
                    ]}>
                      Reset
                    </Text>
                    <Text style={[
                      styles.buttonText,
                      (totalRows === 0 && totalStitches === 0) && styles.disabledText
                    ]}>
                      All
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              
            </>
          ) : (
            <View style={styles.notLoggedIn}>
              <Text style={styles.notLoggedInTitle}>SmartCrochet</Text>
              <Text style={styles.notLoggedInText}>
                Connectez-vous pour commencer à compter vos points de crochet!
              </Text>
              
              <TouchableOpacity 
                style={styles.loginButton}
                onPress={() => navigation.navigate('Login')}
              >
                <Text style={styles.loginButtonText}>Se connecter</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.registerButton}
                onPress={() => navigation.navigate('Register')}
              >
                <Text style={styles.registerButtonText}>Créer un compte</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    backgroundColor: '#f59cd4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  profileButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  welcome: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 30,
  },
  statsCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  stat: {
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
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    flexWrap: 'wrap',
    marginBottom: 25,
    gap: 16,
  },
  actionButton: {
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    minWidth: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    flex: 1,
    marginHorizontal: 4,
  },
  actionText: {
    marginTop: 8,
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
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
  stitchCounterSection: {
    marginTop: 10,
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
    marginBottom: 15,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 15,
  },
  controlButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
    width: '30%',
    minHeight: 100,
  },
  // Styles pour le compteur de rangées
  addButton: {
    backgroundColor: '#a5eca8',
  },
  removeButton: {
    backgroundColor: '#fa7d78',
  },
  // Styles pour le compteur de points
  addStitchButton: {
    backgroundColor: '#a5eca8',
  },
  removeStitchButton: {
    backgroundColor: '#fa7d78',
  },
  // Styles pour les boutons communs (dans stitch area)
  pauseButton: {
    backgroundColor: '#b1d4f1',
  },
  pauseButtonActive: {
    backgroundColor: '#a5eca8',
  },
  resetAllButton: {
    backgroundColor: '#fbd880',
  },
  disabledButton: {
    backgroundColor: '#e0e0e0',
  },
  pausedButton: {
    backgroundColor: '#e0e0e0',
  },
  totalContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '35%',
    paddingVertical: 10,
  },
  totalLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  totalNumber: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#f59cd4',
    marginVertical: 5,
  },
  pausedNumber: {
    color: '#ccc',
  },
  editHint: {
    fontSize: 10,
    color: '#999',
    fontStyle: 'italic',
    marginTop: 5,
  },
  editContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 5,
  },
  editInput: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#f59cd4',
    borderWidth: 2,
    borderColor: '#f59cd4',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    textAlign: 'center',
    minWidth: 100,
    backgroundColor: '#fff',
  },
  editButtons: {
    flexDirection: 'row',
    marginTop: 8,
    gap: 10,
  },
  saveButton: {
    backgroundColor: '#4CAF50',
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cancelButton: {
    backgroundColor: '#F44336',
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 6,
  },
  pausedButtonText: {
    color: '#aaa',
  },
  disabledText: {
    color: '#aaa',
  },
  pauseIndicatorContainer: {
    width: '35%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pausedIndicator: {
    paddingHorizontal: 15,
    paddingVertical: 6,
    backgroundColor: '#FF9800',
    borderRadius: 15,
  },
  pausedText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  notesSection: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginTop: 10,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  notesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  notesTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginLeft: 8,
  },
  notesContent: {
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    padding: 15,
  },
  noteItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  noteText: {
    fontSize: 14,
    color: '#555',
    marginLeft: 10,
    flex: 1,
  },
  noteBold: {
    fontWeight: '600',
    color: '#333',
  },
  noteTip: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  notLoggedIn: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  notLoggedInTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 16,
  },
  notLoggedInText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    paddingHorizontal: 20,
    lineHeight: 24,
  },
  loginButton: {
    backgroundColor: '#f59cd4',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 16,
    width: '80%',
    alignItems: 'center',
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  registerButton: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#f59cd4',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    width: '80%',
    alignItems: 'center',
  },
  registerButtonText: {
    color: '#f59cd4',
    fontSize: 18,
    fontWeight: 'bold',
  },
});