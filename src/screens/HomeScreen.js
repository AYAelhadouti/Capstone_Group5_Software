// src/screens/HomeScreen.js
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';

export default function HomeScreen({ navigation }) {
  const { currentUser } = useAuth();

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

              {/* Actions rapides */}
              <View style={styles.quickActions}>
   
                // Trouve la section "Actions rapides" et ajoute:
                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={() => navigation.navigate('CreateProject')}
                >
                  <MaterialCommunityIcons name="folder-plus" size={32} color="#f59cd4" />
                  <Text style={styles.actionText}>Nouveau projet</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={() => navigation.navigate('Profile')}
                >
                  <MaterialCommunityIcons name="account" size={32} color="#f59cd4" />
                  <Text style={styles.actionText}>Mon profil</Text>
                </TouchableOpacity>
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
                // Dans HomeScreen.js, ajoutez un bouton
<TouchableOpacity 
  style={styles.testButton}
  onPress={async () => {
    const db = await SQLite.openDatabaseAsync('SmartCrochetDB');
    const tables = await db.getAllAsync(
      "SELECT name FROM sqlite_master WHERE type='table'"
    );
    alert(`Tables: ${tables.map(t => t.name).join(', ')}`);
  }}
>
  <Text>Vérifier DB</Text>
</TouchableOpacity>
                <Text style={styles.loginButtonText}>Se connecter</Text>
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
    marginTop: 20,
  },
  actionButton: {
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    minWidth: 120,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  actionText: {
    marginTop: 8,
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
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
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});