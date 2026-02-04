// src/screens/HomeScreen.js - VERSION AVEC ALERTE RESET ET BOUTONS GRISÉS EN PAUSE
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
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';

export default function HomeScreen({ navigation }) {
  const { currentUser } = useAuth();
  
  const [totalRows, setTotalRows] = React.useState(0);
  const [isPaused, setIsPaused] = React.useState(false);

  const handleAddRow = () => {
    if (isPaused) return; 
    setTotalRows(prev => prev + 1);
  };

  const handleDecrement = () => {
    if (isPaused) return; 
    if (totalRows > 0) {
      setTotalRows(prev => prev - 1);
    }
  };

  const handlePause = () => {
    setIsPaused(prev => !prev);
  };

  const handleReset = () => {
    Alert.alert(
      'Reset Counter',
      'Are you sure you want to reset the row counter to zero?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            setTotalRows(0);
            setIsPaused(false);
          },
        },
      ]
    );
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
              <Text style={styles.welcome}>Bonjour, {currentUser.name}!</Text>
              <Text style={styles.subtitle}>Prêt à commencer un nouveau projet?</Text>
              
              {/* Vos statistiques (en premier) */}
              <View style={styles.statsCard}>
                <Text style={styles.statsTitle}>Vos statistiques</Text>
                <View style={styles.statsRow}>
                  <View style={styles.stat}>
                    <Text style={styles.statNumber}>{currentUser.projects?.length || 0}</Text>
                    <Text style={styles.statLabel}>Projets</Text>
                  </View>
                  <View style={styles.stat}>
                    <Text style={styles.statNumber}>{currentUser.totalStitches || 0}</Text>
                    <Text style={styles.statLabel}>Points</Text>
                  </View>
                  <View style={styles.stat}>
                    <Text style={styles.statNumber}>{currentUser.totalHours || 0}</Text>
                    <Text style={styles.statLabel}>Heures</Text>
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
                  <Text style={styles.actionText}>Nouveau projet</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={() => navigation.navigate('Projects')}
                >
                  <MaterialCommunityIcons name="view-list" size={32} color="#f59cd4" />
                  <Text style={styles.actionText}>Mes projets</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={() => navigation.navigate('Profile')}
                >
                  <MaterialCommunityIcons name="account" size={32} color="#f59cd4" />
                  <Text style={styles.actionText}>Mon profil</Text>
                </TouchableOpacity>
              </View>

              {/* Section des 4 boutons comme dans le screenshot - APRÈS les statistiques et les 3 boutons */}
              <View style={styles.counterSection}>
                <Text style={styles.counterTitle}>Rows Counter</Text>
                
                {/* Ligne du haut : Bouton Ajouter et Nombre Total */}
                <View style={styles.topRow}>
                  {/* Bouton pour ajouter manuellement une rangée (à gauche) */}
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
                  
                  {/* Affichage du nombre total de rangées (au centre) */}
                  <View style={styles.totalRowsContainer}>
                    <Text style={styles.totalRowsLabel}>TOTAL</Text>
                    <Text style={[
                      styles.totalRowsNumber,
                      isPaused && styles.pausedNumber
                    ]}>
                      {totalRows}
                    </Text>
                    <Text style={styles.totalRowsLabel}>ROWS</Text>
                    {isPaused && (
                      <View style={styles.pausedIndicator}>
                        <Text style={styles.pausedText}>PAUSED</Text>
                      </View>
                    )}
                  </View>
                  
                  {/* Bouton pour décrémenter (à droite) */}
                  <TouchableOpacity 
                    style={[
                      styles.controlButton, 
                      styles.decrementButton,
                      (totalRows === 0 || isPaused) && styles.disabledButton
                    ]}
                    onPress={handleDecrement}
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
                      Remove Row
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
                      {isPaused ? "Continue" : "Pause"}
                    </Text>
                  </TouchableOpacity>
                  
                  {/* Bouton reset (à droite) */}
                  <TouchableOpacity 
                    style={[
                      styles.controlButton, 
                      styles.resetButton,
                      (totalRows === 0 || isPaused) && styles.disabledButton
                    ]}
                    onPress={handleReset}
                    disabled={totalRows === 0 || isPaused}
                  >
                    <MaterialCommunityIcons 
                      name="restart" 
                      size={32} 
                      color={(totalRows === 0 || isPaused) ? "#aaa" : "#fff"} 
                    />
                    <Text style={[
                      styles.buttonText,
                      (totalRows === 0 || isPaused) && styles.disabledText
                    ]}>
                      Reset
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
    marginBottom: 30,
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
    backgroundColor: '#a5eca8', 
  },
  decrementButton: {
    backgroundColor: '#fad69f', 
  },
  pauseButton: {
    backgroundColor: '#b1d4f1', 
  },
  pauseButtonActive: {
    backgroundColor: '#a5eca8', 
  },
  resetButton: {
    backgroundColor: '#eaa9a4', 
  },
  disabledButton: {
    backgroundColor: '#e0e0e0',
  },
  pausedButton: {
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
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 8,
  },
  pausedButtonText: {
    color: '#aaa', 
  },
  disabledText: {
    color: '#aaa',
  },
  pausedIndicator: {
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: '#FF9800',
    borderRadius: 12,
  },
  pausedText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
    textTransform: 'uppercase',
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