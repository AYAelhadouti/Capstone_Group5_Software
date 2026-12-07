import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  SafeAreaView, StatusBar, Alert, Linking, Modal,
  TextInput, ActivityIndicator, Image, KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { useAuth } from '../contexts/AuthContext';
import { useProjects } from '../contexts/ProjectContext';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageToggle from '../components/LanguageToggle';
import { formatDateEasternLong, formatDateTimeEastern } from '../lib/easternTime';
import * as Sharing from 'expo-sharing';
import { restoreUserData } from '../services/BackupService';
import autoBackup, { useBackupStatus } from '../services/AutoBackup';
import BackupStatus from '../components/BackupStatus';
import { Button, Card, SectionTitle } from '../components/DashboardUI';
import { colors, fontSize, radius, spacing } from '../theme/tokens';

export default function ProfileScreen({ navigation }) {
  const { currentUser, logout, updateProfile } = useAuth();
  const { projects, loadProjects } = useProjects();
  const { t, language } = useLanguage();

  const [editVisible, setEditVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editAvatar, setEditAvatar] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [backupBusy, setBackupBusy] = useState(null);
  const lastBackupAt = useBackupStatus((s) => s.lastBackupAt);

  const openEditModal = () => {
    setEditName(currentUser?.name || '');
    setEditAvatar(currentUser?.avatarUri || null);
    setEditVisible(true);
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission required',
        'Please allow access to your photo library to change your profile picture.'
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });
    if (!result.canceled && result.assets?.[0]?.uri) {
      const base64 = await FileSystem.readAsStringAsync(result.assets[0].uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      setEditAvatar(`data:image/jpeg;base64,${base64}`);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission required',
        'Please allow camera access to take a profile photo.'
      );
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });
    if (!result.canceled && result.assets?.[0]?.uri) {
      const base64 = await FileSystem.readAsStringAsync(result.assets[0].uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      setEditAvatar(`data:image/jpeg;base64,${base64}`);
    }
  };

  const handlePhotoOptions = () => {
    Alert.alert(
      'Profile Photo',
      'Choose an option',
      [
        { text: 'Take Photo', onPress: takePhoto },
        { text: 'Choose from Library', onPress: pickImage },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      Alert.alert('Error', 'Name cannot be empty.');
      return;
    }
    setIsSaving(true);
    try {
      const result = await updateProfile({
        name: editName.trim(),
        avatarUri: editAvatar,
      });
      if (result.success) {
        setEditVisible(false);
        Alert.alert('✓', 'Profile updated successfully!');
      } else {
        Alert.alert('Error', result.message || 'Could not save changes.');
      }
    } catch (e) {
      Alert.alert('Error', 'Something went wrong.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      t('profile_sign_out_title'),
      t('profile_sign_out_confirm'),
      [
        { text: t('profile_cancel'), style: 'cancel' },
        {
          text: t('profile_sign_out'),
          style: 'destructive',
          onPress: async () => {
            const result = await logout();
            if (result.success) {
              Alert.alert(t('profile_signed_out'), t('profile_signed_out_msg'));
            }
          },
        },
      ]
    );
  };

  const handleContactUs = () => {
    Linking.openURL('mailto:elhadoutiiaya@gmail.com');
  };

  const handleBackup = () => {
    Alert.alert(t('profile_backup_confirm_title'), t('profile_backup_confirm'), [
      { text: t('profile_cancel'), style: 'cancel' },
      {
        text: t('profile_backup'),
        onPress: async () => {
          if (!currentUser?.id) return;
          setBackupBusy('backup');
          try {
            const result = await autoBackup.backupNow();
            if (result.success) {
              Alert.alert(t('profile_backup'), t('profile_backup_done'));
            } else {
              Alert.alert('Error', result.message);
            }
          } catch (e) {
            Alert.alert('Error', e.message);
          } finally {
            setBackupBusy(null);
          }
        },
      },
    ]);
  };

  const handleRestore = () => {
    Alert.alert(t('profile_restore_confirm_title'), t('profile_restore_confirm'), [
      { text: t('profile_cancel'), style: 'cancel' },
      {
        text: t('profile_restore'),
        style: 'destructive',
        onPress: async () => {
          if (!currentUser?.id) return;
          setBackupBusy('restore');
          try {
            const result = await restoreUserData(currentUser.id);
            if (result.empty) {
              Alert.alert(t('profile_restore'), t('profile_restore_empty'));
            } else if (result.success) {
              autoBackup.markRestored(result.updatedAt);
              await loadProjects();
              Alert.alert(t('profile_restore'), t('profile_restore_done'));
            } else {
              Alert.alert('Error', result.message);
            }
          } catch (e) {
            Alert.alert('Error', e.message);
          } finally {
            setBackupBusy(null);
          }
        },
      },
    ]);
  };

  const shareDb = async () => {
    try {
      const dbPath = FileSystem.documentDirectory + 'SQLite/SmartCrochetDB';
      const copyPath = FileSystem.cacheDirectory + 'SmartCrochetDB.db';
      await FileSystem.copyAsync({ from: dbPath, to: copyPath });
      await Sharing.shareAsync(copyPath, {
        mimeType: 'application/octet-stream',
        dialogTitle: 'Save SmartCrochetDB.db',
        UTI: 'public.database',
      });
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return t('profile_not_available');
    try {
      const formatted = formatDateEasternLong(dateString, language);
      return formatted || t('profile_invalid_date');
    } catch {
      return t('profile_invalid_date');
    }
  };

  const calculateStats = () => {
    if (!projects || projects.length === 0)
      return { totalProjects: 0, ongoingProjects: 0, completedProjects: 0 };
    const completedProjects = projects.filter(p => p.status === 'completed').length;
    return {
      totalProjects: projects.length,
      ongoingProjects: projects.length - completedProjects,
      completedProjects,
    };
  };

  const stats = calculateStats();
  const avatarUri = currentUser?.avatarUri || null;

  if (!currentUser) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
        <View style={styles.errorContainer}>
          <MaterialCommunityIcons name="alert-circle" size={64} color={colors.danger} />
          <Text style={styles.errorText}>{t('profile_user_not_signed')}</Text>
          <Button label={t('profile_sign_in')} onPress={() => navigation?.navigate('Login')} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />

      <View style={styles.topBar}>
        <LanguageToggle />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Card style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatar}>
                <MaterialCommunityIcons name="account" size={60} color={colors.primary} />
              </View>
            )}
            <TouchableOpacity style={styles.editAvatarButton} onPress={openEditModal}>
              <MaterialCommunityIcons name="pencil" size={20} color={colors.onPrimary} />
            </TouchableOpacity>
          </View>
          <Text style={styles.userName}>{currentUser.name || 'User'}</Text>
          <Text style={styles.userEmail}>{currentUser.email || t('profile_email_not_available')}</Text>
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats.totalProjects}</Text>
              <Text style={styles.statLabel}>{t('profile_projects')}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats.ongoingProjects}</Text>
              <Text style={styles.statLabel}>{t('profile_ongoing')}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats.completedProjects}</Text>
              <Text style={styles.statLabel}>{t('profile_completed')}</Text>
            </View>
          </View>
        </Card>

        <Card style={styles.section}>
          <SectionTitle title={t('profile_my_account')} />
          <TouchableOpacity style={styles.menuItem} onPress={openEditModal}>
            <MaterialCommunityIcons name="account-edit" size={24} color={colors.textMuted} />
            <Text style={styles.menuText}>{t('profile_edit_profile')}</Text>
            <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textFaint} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('ForgotPassword')}>
            <MaterialCommunityIcons name="lock" size={24} color={colors.textMuted} />
            <Text style={styles.menuText}>{t('profile_change_password')}</Text>
            <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textFaint} />
          </TouchableOpacity>
        </Card>

        <Card style={styles.section}>
          <SectionTitle title={t('profile_my_projects')} />
          <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('Projects')}>
            <MaterialCommunityIcons name="folder" size={24} color={colors.textMuted} />
            <Text style={styles.menuText}>{t('profile_view_projects')}</Text>
            <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textFaint} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('Analytics')}>
            <MaterialCommunityIcons name="chart-bar" size={24} color={colors.textMuted} />
            <Text style={styles.menuText}>{t('profile_detailed_stats')}</Text>
            <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textFaint} />
          </TouchableOpacity>
        </Card>

        <Card style={styles.accountInfo}>
          <Text style={styles.infoTitle}>{t('profile_account_info')}</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{t('profile_member_since')}</Text>
            <Text style={styles.infoValue}>{formatDate(currentUser.createdAt || currentUser.created_at)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{t('profile_email_verified')}</Text>
            <View style={styles.verifiedBadge}>
              <MaterialCommunityIcons name="check-circle" size={16} color={colors.success} />
              <Text style={styles.verifiedText}>{t('profile_yes')}</Text>
            </View>
          </View>
        </Card>

        <Card style={styles.section}>
          <SectionTitle title={t('profile_help')} />
          <TouchableOpacity style={styles.menuItem} onPress={handleContactUs}>
            <MaterialCommunityIcons name="email" size={24} color={colors.textMuted} />
            <Text style={styles.menuText}>{t('profile_contact')}</Text>
            <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textFaint} />
          </TouchableOpacity>
        </Card>

        <Card style={styles.section}>
          <SectionTitle title={t('profile_data_title')} />
          <Text style={styles.backupMeta}>
            {t('profile_last_backup')}{' '}
            {lastBackupAt
              ? formatDateTimeEastern(lastBackupAt, language)
              : t('profile_no_backup_yet')}
          </Text>
          <BackupStatus style={{ paddingHorizontal: 0, marginBottom: 4 }} />
          <Text style={styles.backupHint}>{t('profile_backup_hint')}</Text>
          <TouchableOpacity
            style={styles.backupButton}
            onPress={handleBackup}
            disabled={backupBusy != null}
          >
            {backupBusy === 'backup' ? (
              <ActivityIndicator color={colors.onPrimary} />
            ) : (
              <>
                <MaterialCommunityIcons name="cloud-upload" size={22} color={colors.onPrimary} />
                <Text style={styles.backupButtonText}>{t('profile_backup')}</Text>
              </>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.restoreButton}
            onPress={handleRestore}
            disabled={backupBusy != null}
          >
            {backupBusy === 'restore' ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <>
                <MaterialCommunityIcons name="cloud-download" size={22} color={colors.primary} />
                <Text style={styles.restoreButtonText}>{t('profile_restore')}</Text>
              </>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.exportButton} onPress={shareDb} disabled={backupBusy != null}>
            <MaterialCommunityIcons name="database-export" size={22} color={colors.onPrimary} />
            <Text style={styles.exportButtonText}>{t('profile_export_db')}</Text>
          </TouchableOpacity>
        </Card>

        <TouchableOpacity onPress={handleLogout}>
          <Card style={styles.logoutButton}>
            <MaterialCommunityIcons name="logout" size={24} color={colors.danger} />
            <Text style={styles.logoutText}>{t('profile_sign_out')}</Text>
          </Card>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.version}>{t('profile_version')}</Text>
        </View>
      </ScrollView>

      <Modal
        visible={editVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setEditVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('profile_edit_profile')}</Text>
              <TouchableOpacity onPress={() => setEditVisible(false)} disabled={isSaving}>
                <MaterialCommunityIcons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.modalAvatarWrapper} onPress={handlePhotoOptions} disabled={isSaving}>
              {editAvatar ? (
                <Image source={{ uri: editAvatar }} style={styles.modalAvatarImage} />
              ) : (
                <View style={styles.modalAvatarPlaceholder}>
                  <MaterialCommunityIcons name="account" size={60} color={colors.primary} />
                </View>
              )}
              <View style={styles.modalCameraButton}>
                <MaterialCommunityIcons name="camera" size={18} color={colors.onPrimary} />
              </View>
            </TouchableOpacity>
            <Text style={styles.modalAvatarHint}>Tap to change photo</Text>

            <View style={styles.modalInputGroup}>
              <Text style={styles.modalLabel}>Display Name</Text>
              <View style={styles.modalInputRow}>
                <MaterialCommunityIcons name="account" size={20} color={colors.textFaint} style={{ marginRight: 10 }} />
                <TextInput
                  style={styles.modalInput}
                  value={editName}
                  onChangeText={setEditName}
                  placeholder="Enter your name"
                  placeholderTextColor={colors.textFaint}
                  autoCorrect={false}
                  editable={!isSaving}
                />
              </View>
            </View>

            <TouchableOpacity
              style={[styles.modalSaveButton, isSaving && styles.modalSaveButtonDisabled]}
              onPress={handleSaveProfile}
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator color={colors.onPrimary} />
              ) : (
                <>
                  <MaterialCommunityIcons name="content-save" size={20} color={colors.onPrimary} />
                  <Text style={styles.modalSaveText}>Save Changes</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalCancelButton}
              onPress={() => setEditVisible(false)}
              disabled={isSaving}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surfaceAlt },
  topBar: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: spacing.lg, paddingVertical: 10, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  scrollContent: { padding: spacing.lg, paddingBottom: 40 },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  errorText: { fontSize: fontSize.title, color: colors.text, marginTop: spacing.lg, marginBottom: spacing.xxl },

  profileHeader: { alignItems: 'center', borderRadius: 20, padding: spacing.xxl, marginBottom: spacing.xl },
  avatarContainer: { position: 'relative', marginBottom: spacing.lg },
  avatarImage: { width: 100, height: 100, borderRadius: 50 },
  avatar: { width: 100, height: 100, borderRadius: 50, backgroundColor: colors.primarySoft, justifyContent: 'center', alignItems: 'center' },
  editAvatarButton: { position: 'absolute', bottom: 0, right: 0, backgroundColor: colors.primary, width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: colors.surface },
  userName: { fontSize: 24, fontWeight: 'bold', color: colors.text, marginBottom: spacing.xs },
  userEmail: { fontSize: fontSize.bodyLg, color: colors.textMuted, marginBottom: spacing.xxl },
  statsContainer: { flexDirection: 'row', justifyContent: 'space-around', width: '100%', paddingHorizontal: spacing.xl },
  statItem: { alignItems: 'center', flex: 1 },
  statNumber: { fontSize: 24, fontWeight: 'bold', color: colors.primary },
  statLabel: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs },
  statDivider: { width: 1, height: 40, backgroundColor: colors.border },

  section: { padding: spacing.xl, marginBottom: spacing.lg },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  menuText: { flex: 1, fontSize: fontSize.bodyLg, color: colors.text, marginLeft: spacing.lg },
  accountInfo: { padding: spacing.xl, marginBottom: spacing.xl },
  infoTitle: { fontSize: fontSize.bodyLg, fontWeight: '600', color: colors.text, marginBottom: spacing.lg },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  infoLabel: { fontSize: fontSize.body, color: colors.textMuted },
  infoValue: { fontSize: fontSize.body, color: colors.text, fontWeight: '500' },
  verifiedBadge: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  verifiedText: { fontSize: fontSize.body, color: colors.success, fontWeight: '500' },
  backupMeta: { fontSize: fontSize.body, color: colors.text, fontWeight: '600', marginBottom: spacing.sm },
  backupHint: { fontSize: 13, color: colors.textMuted, lineHeight: 18, marginBottom: spacing.lg },
  backupButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 14, marginBottom: 10, gap: 10 },
  backupButtonText: { fontSize: fontSize.bodyLg, fontWeight: '700', color: colors.onPrimary },
  restoreButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderRadius: radius.md, paddingVertical: 14, marginBottom: 10, gap: 10, borderWidth: 2, borderColor: colors.primary },
  restoreButtonText: { fontSize: fontSize.bodyLg, fontWeight: '700', color: colors.primary },
  exportButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.textMuted, borderRadius: radius.md, paddingVertical: 14, gap: 10 },
  exportButtonText: { fontSize: fontSize.bodyLg, fontWeight: '600', color: colors.onPrimary },
  logoutButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: spacing.xl, marginBottom: spacing.xl, gap: spacing.md },
  logoutText: { fontSize: fontSize.title, fontWeight: '600', color: colors.danger },
  footer: { alignItems: 'center', padding: spacing.xl },
  version: { color: colors.textFaint, fontSize: fontSize.caption, marginBottom: spacing.sm },

  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  modalSheet: { backgroundColor: colors.surface, borderTopLeftRadius: spacing.xxl, borderTopRightRadius: spacing.xxl, padding: spacing.xxl, paddingBottom: 40 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xxl },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: colors.text },
  modalAvatarWrapper: { alignSelf: 'center', position: 'relative', marginBottom: spacing.sm },
  modalAvatarImage: { width: 110, height: 110, borderRadius: 55 },
  modalAvatarPlaceholder: { width: 110, height: 110, borderRadius: 55, backgroundColor: colors.primarySoft, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: colors.border },
  modalCameraButton: { position: 'absolute', bottom: 4, right: 4, backgroundColor: colors.primary, width: 34, height: 34, borderRadius: 17, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: colors.surface },
  modalAvatarHint: { textAlign: 'center', fontSize: fontSize.caption, color: colors.textFaint, marginBottom: spacing.xxl },
  modalInputGroup: { marginBottom: spacing.xxl },
  modalLabel: { fontSize: fontSize.body, fontWeight: '600', color: colors.text, marginBottom: 10 },
  modalInputRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: colors.borderStrong, borderRadius: radius.md, paddingHorizontal: 14, backgroundColor: colors.surfaceAlt },
  modalInput: { flex: 1, height: 52, fontSize: fontSize.bodyLg, color: colors.text },
  modalSaveButton: { backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.lg, borderRadius: radius.md, gap: 10, marginBottom: spacing.md },
  modalSaveButtonDisabled: { opacity: 0.6 },
  modalSaveText: { color: colors.onPrimary, fontSize: fontSize.bodyLg, fontWeight: 'bold' },
  modalCancelButton: { alignItems: 'center', paddingVertical: spacing.md },
  modalCancelText: { fontSize: fontSize.bodyLg, color: colors.textFaint },
});