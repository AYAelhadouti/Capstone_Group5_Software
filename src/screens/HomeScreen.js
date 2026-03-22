// src/screens/HomeScreen.js 
import React, { useEffect, useState } from 'react';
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
import { useProjects } from '../contexts/ProjectContext';

export default function HomeScreen({ navigation }) {
  const { currentUser } = useAuth();
  const { projects, loadProjects, isLoading } = useProjects();
  const [recentProjects, setRecentProjects] = useState([]);

  useEffect(() => {
    if (currentUser) {
      loadProjects();
    }
  }, [currentUser]);

  useEffect(() => {
    // Take up to 3 most recent projects
    const sorted = [...projects].sort((a, b) => {
      const dateA = new Date(a.updated_at || a.created_at || 0);
      const dateB = new Date(b.updated_at || b.created_at || 0);
      return dateB - dateA;
    });
    setRecentProjects(sorted.slice(0, 3));
  }, [projects]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return '#4CAF50';
      case 'in_progress': return '#2196F3';
      case 'paused': return '#FF9800';
      default: return '#9E9E9E';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'completed': return 'Completed';
      case 'in_progress': return 'In Progress';
      case 'paused': return 'Paused';
      default: return 'In Progress';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#dc267f" />
      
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

        {/* Main content */}
        <View style={styles.content}>
          {currentUser ? (
            <>
              <Text style={styles.welcome}>Hello, {currentUser.name}!</Text>
              <Text style={styles.subtitle}>Ready to start a new project?</Text>
              
              {/* Statistics */}
              <View style={styles.statsCard}>
                <Text style={styles.statsTitle}>Your statistics</Text>
                <View style={styles.statsRow}>
                  <View style={styles.stat}>
                    <Text style={styles.statNumber}>{projects.length}</Text>
                    <Text style={styles.statLabel}>Projects</Text>
                  </View>
                  <View style={styles.stat}>
                    <Text style={styles.statNumber}>
                      {projects.reduce((total, project) => total + (project.stitches || 0), 0)}
                    </Text>
                    <Text style={styles.statLabel}>Total stitches</Text>
                  </View>
                  <View style={styles.stat}>
                    <Text style={styles.statNumber}>
                      {projects.filter(p => p.status === 'active').length}
                    </Text>
                    <Text style={styles.statLabel}>Active</Text>
                  </View>
                </View>
              </View>

              {/* Quick actions */}
              <View style={styles.quickActions}>
                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={() => navigation.navigate('CreateProject')}
                >
                  <MaterialCommunityIcons name="folder-plus" size={32} color="#dc267f" />
                  <Text style={styles.actionText}>New project</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={() => navigation.navigate('Profile')}
                >
                  <MaterialCommunityIcons name="account" size={32} color="#dc267f" />
                  <Text style={styles.actionText}>My profile</Text>
                </TouchableOpacity>
              </View>

              {/* Recent Projects Section */}
              <View style={styles.recentSection}>
                <TouchableOpacity
                  style={styles.recentHeader}
                  onPress={() => navigation.navigate('Projects')}
                  activeOpacity={0.8}
                >
                  <View style={styles.recentTitleRow}>
                    <MaterialCommunityIcons name="history" size={22} color="#dc267f" />
                    <Text style={styles.recentTitle}>Recent Projects</Text>
                  </View>
                  <View style={styles.goToButton}>
                    <Text style={styles.goToButtonText}>View All</Text>
                    <MaterialCommunityIcons name="chevron-right" size={18} color="#fff" />
                  </View>
                </TouchableOpacity>

                {isLoading ? (
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyText}>Loading projects...</Text>
                  </View>
                ) : recentProjects.length === 0 ? (
                  <View style={styles.emptyState}>
                    <MaterialCommunityIcons name="folder-open-outline" size={40} color="#ccc" />
                    <Text style={styles.emptyText}>No projects yet</Text>
                    <TouchableOpacity onPress={() => navigation.navigate('CreateProject')}>
                      <Text style={styles.emptyLink}>Create your first project →</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.projectList}>
                    {recentProjects.map((project) => (
                      <TouchableOpacity
                        key={project.id}
                        style={styles.projectCard}
                        onPress={() => navigation.navigate('ProjectDetail', { projectId: project.id })}
                        activeOpacity={0.7}
                      >
                        <View style={styles.projectCardLeft}>
                          <View style={styles.projectIconBg}>
                            <MaterialCommunityIcons name="folder" size={20} color="#dc267f" />
                          </View>
                          <View style={styles.projectInfo}>
                            <Text style={styles.projectName} numberOfLines={1}>
                              {project.name || 'Unnamed Project'}
                            </Text>
                            <View style={styles.projectMeta}>
                              <View style={[styles.statusDot, { backgroundColor: getStatusColor(project.status) }]} />
                              <Text style={styles.projectStatus}>{getStatusLabel(project.status)}</Text>
                            </View>
                          </View>
                        </View>
                        <MaterialCommunityIcons name="chevron-right" size={20} color="#ccc" />
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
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
    backgroundColor: '#dc267f',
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
    color: '#dc267f',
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

  // Recent Projects
  recentSection: {
    marginBottom: 30,
  },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  recentTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recentTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginLeft: 6,
  },
  goToButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dc267f',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  goToButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  projectList: {
    gap: 10,
  },
  projectCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
    marginBottom: 8,
  },
  projectCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  projectIconBg: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#fce4ec',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  projectInfo: {
    flex: 1,
  },
  projectName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  projectMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 5,
  },
  projectStatus: {
    fontSize: 12,
    color: '#888',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 24,
    backgroundColor: '#fff',
    borderRadius: 12,
  },
  emptyText: {
    fontSize: 14,
    color: '#aaa',
    marginTop: 8,
  },
  emptyLink: {
    fontSize: 14,
    color: '#dc267f',
    fontWeight: '600',
    marginTop: 8,
  },

  // Not logged in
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
    backgroundColor: '#dc267f',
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
    borderColor: '#dc267f',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    width: '80%',
    alignItems: 'center',
  },
  registerButtonText: {
    color: '#dc267f',
    fontSize: 18,
    fontWeight: 'bold',
  },
});