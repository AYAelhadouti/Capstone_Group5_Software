// src/screens/CreateSubprojectScreen.js
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, TextInput, ActivityIndicator, Alert,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useProjects } from '../contexts/ProjectContext';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageToggle from '../components/LanguageToggle';

export default function CreateSubprojectScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { createSubproject } = useProjects();
  const { t } = useLanguage();

  const projectId = route.params?.projectId;
  const projectName = route.params?.projectName || 'Project';

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [targetStitches, setTargetStitches] = useState('');
  const [targetRows, setTargetRows] = useState('');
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
        targetStitches: targetStitches ? parseInt(targetStitches) : null,
        targetRows: targetRows ? parseInt(targetRows) : null,
        notes: notes.trim(),
      });

      if (result.success) {
        Alert.alert('Success', `"${name}" created!`, [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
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
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          New Part · {projectName}
        </Text>
        <LanguageToggle />
      </View>

      <ScrollView style={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.label}>Part Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Left Arm, Head, Body..."
            placeholderTextColor="#aaa"
            value={name}
            onChangeText={setName}
            maxLength={60}
          />

          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="Optional description..."
            placeholderTextColor="#aaa"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
          />

          <View style={styles.row}>
            <View style={styles.halfField}>
              <Text style={styles.label}>Target Stitches</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 120"
                placeholderTextColor="#aaa"
                value={targetStitches}
                onChangeText={setTargetStitches}
                keyboardType="numeric"
                maxLength={6}
              />
            </View>
            <View style={styles.halfField}>
              <Text style={styles.label}>Target Rows</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 20"
                placeholderTextColor="#aaa"
                value={targetRows}
                onChangeText={setTargetRows}
                keyboardType="numeric"
                maxLength={6}
              />
            </View>
          </View>

          <Text style={styles.label}>Notes</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="Any notes for this part..."
            placeholderTextColor="#aaa"
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
          />
        </View>
      </ScrollView>

      {/* Save button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={isSaving}
        >
          {isSaving
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.saveButtonText}>Create Part</Text>
          }
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#EEE',
    elevation: 2,
  },
  backButton: { padding: 8 },
  headerTitle: {
    flex: 1, fontSize: 18, fontWeight: 'bold',
    color: '#333', textAlign: 'center', marginHorizontal: 8,
  },
  content: { flex: 1, padding: 16 },
  card: {
    backgroundColor: '#FFF', borderRadius: 12, padding: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08, shadowRadius: 6, elevation: 2,
  },
  label: { fontSize: 13, fontWeight: '600', color: '#555', marginBottom: 6, marginTop: 14 },
  input: {
    borderWidth: 1, borderColor: '#E0E0E0', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 10,
    fontSize: 15, color: '#333', backgroundColor: '#FAFAFA',
  },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: 12 },
  halfField: { flex: 1 },
  footer: { padding: 16, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: '#EEE' },
  saveButton: {
    backgroundColor: '#dc267f', borderRadius: 12,
    paddingVertical: 16, alignItems: 'center',
  },
  saveButtonDisabled: { backgroundColor: '#e8a0c0' },
  saveButtonText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
});