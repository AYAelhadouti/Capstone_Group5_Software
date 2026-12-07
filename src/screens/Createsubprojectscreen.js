import React, { useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, TextInput, ActivityIndicator, Alert,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useProjects } from '../contexts/ProjectContext';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageToggle from '../components/LanguageToggle';
import { Card, ScreenHeader } from '../components/DashboardUI';
import { colors, spacing, radius, fontSize } from '../theme/tokens';

export default function CreateSubprojectScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { createSubproject } = useProjects();
  const { t } = useLanguage();

  const projectId = route.params?.projectId;
  const projectName = route.params?.projectName || 'Project';

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Required', 'Please enter a name for the subproject.');
      return;
    }

    setIsSaving(true);
    try {
      const result = await createSubproject(projectId, {
        name: name.trim(),
        description: description.trim(),
        notes: notes.trim(),
      });

      if (result.success && result.subproject?.id) {
        navigation.replace('SubprojectDetail', { subprojectId: result.subproject.id });
      } else if (result.success) {
        navigation.goBack();
      } else {
        Alert.alert('Error', result.message || 'Could not create subproject.');
      }
    } catch (error) {
      Alert.alert('Error', 'Something went wrong.');
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader
        title={`New Part · ${projectName}`}
        right={<LanguageToggle />}
      />

      <ScrollView style={styles.content} keyboardShouldPersistTaps="handled">
        <Card style={styles.card}>
          <Text style={styles.label}>Part Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Left Arm, Head, Body..."
            placeholderTextColor={colors.textFaint}
            value={name}
            onChangeText={setName}
            maxLength={60}
          />

          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="Optional description..."
            placeholderTextColor={colors.textFaint}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
          />

          <Text style={styles.label}>Notes</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="Any notes for this part..."
            placeholderTextColor={colors.textFaint}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
          />
        </Card>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={isSaving}
        >
          {isSaving
            ? <ActivityIndicator color={colors.onPrimary} />
            : <Text style={styles.saveButtonText}>Create Part</Text>
          }
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { flex: 1, padding: spacing.lg },
  card: { padding: spacing.xl },
  label: { fontSize: 13, fontWeight: '600', color: colors.textMuted, marginBottom: 6, marginTop: 14 },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm,
    paddingHorizontal: spacing.md, paddingVertical: 10,
    fontSize: 15, color: colors.text, backgroundColor: colors.surfaceAlt,
  },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  footer: { padding: spacing.lg, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  saveButton: {
    backgroundColor: colors.primary, borderRadius: radius.md,
    paddingVertical: spacing.lg, alignItems: 'center',
  },
  saveButtonDisabled: { backgroundColor: colors.primaryLight },
  saveButtonText: { color: colors.onPrimary, fontSize: fontSize.bodyLg, fontWeight: 'bold' },
});
