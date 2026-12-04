import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  Alert, Linking,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Card } from './DashboardUI';
import { colors, fontSize, radius, spacing } from '../theme/tokens';

function RowCard({ row, isActive, onPress, onDelete, onEdit }) {
  return (
    <View style={rowS.wrapper}>
      <TouchableOpacity
        style={[rowS.card, isActive && rowS.cardActive]}
        onPress={onPress}
        activeOpacity={0.8}
      >
        <View style={[rowS.badge, isActive && rowS.badgeActive]}>
          <Text style={[rowS.badgeText, isActive && rowS.badgeTextActive]}>R{row.rowNumber}</Text>
        </View>
        <View style={rowS.body}>
          <Text style={[rowS.badgeText, isActive && rowS.badgeTextActive, rowS.rawText]}>{row.content}</Text>
        </View>
      </TouchableOpacity>

      {isActive && (
        <View style={rowS.actions}>
          <TouchableOpacity style={rowS.editBtn} onPress={onEdit}>
            <MaterialCommunityIcons name="pencil-outline" size={13} color={colors.info} />
            <Text style={rowS.editText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity style={rowS.deleteBtn} onPress={onDelete}>
            <MaterialCommunityIcons name="trash-can-outline" size={13} color={colors.danger} />
            <Text style={rowS.deleteText}>Remove</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const rowS = StyleSheet.create({
  wrapper: { marginBottom: spacing.sm },
  card: { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', flexDirection: 'row', alignItems: 'stretch' },
  cardActive: { borderColor: colors.primary, backgroundColor: colors.primarySofter },
  badge: { width: 44, minHeight: 44, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', borderRightWidth: 1, borderRightColor: colors.border, paddingVertical: 10 },
  badgeActive: { backgroundColor: colors.primary, borderRightColor: colors.primary },
  badgeText: { fontSize: 11, fontWeight: '800', color: colors.textMuted, letterSpacing: 0.5 },
  badgeTextActive: { color: colors.onPrimary },
  body: { flex: 1, paddingHorizontal: 10, paddingVertical: 10, justifyContent: 'center' },
  rawText: { lineHeight: 16 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm, marginTop: 2 },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: colors.infoSoft, borderRadius: 6, borderWidth: 1, borderColor: colors.info },
  editText: { fontSize: fontSize.caption, color: colors.info, fontWeight: '600' },
  deleteBtn: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: colors.dangerSoft, borderRadius: 6, borderWidth: 1, borderColor: colors.danger },
  deleteText: { fontSize: fontSize.caption, color: colors.danger, fontWeight: '600' },
});

function RowEditor({ existingRow, nextRowNumber = 1, onSave, onClose }) {
  const isEditing = !!existingRow;
  const rowNum = isEditing ? String(existingRow.rowNumber) : String(nextRowNumber);
  const [rowText, setRowText] = useState(isEditing ? existingRow.content : '');

  const handleSave = () => {
    const text = rowText.trim();
    if (!text) {
      Alert.alert('Required', 'Please enter the pattern text.');
      return;
    }
    onSave({
      id: isEditing ? existingRow.id : `row-${Date.now()}`,
      rowNumber: Number(rowNum),
      content: text,
    });
  };

  return (
    <View style={editorS.container}>
      <Text style={editorS.title}>{isEditing ? `Edit R${existingRow.rowNumber}` : `Row ${rowNum}`}</Text>
      <View style={editorS.row}>
        <View style={editorS.rowTextField}>
          <TextInput
            style={[editorS.input, editorS.multiInput]}
            value={rowText}
            onChangeText={setRowText}
            placeholder="e.g. (INC, 1SC) x 6 (18)"
            placeholderTextColor={colors.textFaint}
            multiline
          />
        </View>
      </View>
      <View style={editorS.actions}>
        <TouchableOpacity style={editorS.cancelBtn} onPress={onClose}>
          <Text style={editorS.cancelText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity style={editorS.saveBtn} onPress={handleSave}>
          <MaterialCommunityIcons name={isEditing ? 'content-save' : 'plus'} size={16} color={colors.onPrimary} />
          <Text style={editorS.saveText}>{isEditing ? 'Save' : 'Add Row'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const editorS = StyleSheet.create({
  container: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md },
  title: { fontSize: fontSize.body, fontWeight: '700', color: colors.text, marginBottom: 10 },
  row: { flexDirection: 'row', gap: spacing.sm },
  rowTextField: { flex: 1 },
  label: { fontSize: 11, fontWeight: '600', color: colors.textMuted, marginBottom: spacing.xs },
  input: { borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: spacing.sm, fontSize: 13, color: colors.text, backgroundColor: colors.surfaceAlt },
  multiInput: { minHeight: 60, textAlignVertical: 'top' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm, marginTop: spacing.md },
  cancelBtn: { paddingHorizontal: 14, paddingVertical: spacing.sm, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.borderStrong },
  cancelText: { fontSize: 13, color: colors.textMuted },
  saveBtn: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: spacing.sm, borderRadius: radius.sm },
  saveText: { fontSize: 13, fontWeight: '600', color: colors.onPrimary },
});

function openPatternLink(url) {
  const trimmed = (url || '').trim();
  if (!trimmed) return;
  const href = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  Linking.openURL(href).catch(() => {
    Alert.alert('Error', 'Could not open this link.');
  });
}

function PatternLinkForm({ initialUrl, onSave, onClose }) {
  const [url, setUrl] = useState(initialUrl || '');
  return (
    <View style={urlS.container}>
      <Text style={urlS.label}>Pattern link</Text>
      <TextInput
        style={urlS.input}
        value={url}
        onChangeText={setUrl}
        placeholder="https://..."
        placeholderTextColor={colors.textFaint}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
      <Text style={urlS.hint}>Saved here or in Edit project. Tap the link to open it.</Text>
      <View style={urlS.actions}>
        <TouchableOpacity style={urlS.cancelBtn} onPress={onClose}>
          <Text style={urlS.cancelText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[urlS.saveBtn, !url.trim() && urlS.saveBtnDisabled]}
          onPress={() => url.trim() && onSave(url.trim())}
          disabled={!url.trim()}
        >
          <Text style={urlS.saveText}>Save link</Text>
        </TouchableOpacity>
        {!!(initialUrl || '').trim() && (
          <TouchableOpacity style={urlS.removeBtn} onPress={() => onSave('')}>
            <Text style={urlS.removeText}>Remove link</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const urlS = StyleSheet.create({
  container: { marginBottom: spacing.md },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 10, paddingHorizontal: spacing.md, paddingVertical: 10, fontSize: 13, color: colors.text, backgroundColor: colors.surfaceAlt },
  hint: { fontSize: 11, color: colors.textFaint, marginTop: 6, lineHeight: 16 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm, marginTop: 10 },
  cancelBtn: { paddingHorizontal: 14, paddingVertical: spacing.sm, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.borderStrong },
  cancelText: { fontSize: 13, color: colors.textMuted },
  saveBtn: { backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: spacing.sm, borderRadius: radius.sm },
  saveBtnDisabled: { backgroundColor: colors.primaryLight },
  saveText: { fontSize: 13, fontWeight: '600', color: colors.onPrimary },
  removeBtn: { paddingHorizontal: 14, paddingVertical: spacing.sm, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.danger },
  removeText: { fontSize: 13, fontWeight: '600', color: colors.danger },
  openRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.primarySofter, borderRadius: 10, paddingHorizontal: spacing.md, paddingVertical: 10, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.primaryLight },
  urlText: { flex: 1, fontSize: 13, color: colors.primary, fontWeight: '600' },
});

export default function PatternSection({ patternRows = [], onSaveRows, patternUrl = '', onSavePatternUrl }) {
  const [rows, setRows] = useState(patternRows);
  const [showAddRow, setShowAddRow] = useState(false);
  const [activeRowId, setActiveRowId] = useState(null);
  const [editingRow, setEditingRow] = useState(null);
  const [showUrlInput, setShowUrlInput] = useState(false);

  useEffect(() => { setRows(patternRows); }, [patternRows]);

  const saveRows = (newRows) => {
    setRows(newRows);
    if (onSaveRows) onSaveRows(newRows);
  };

  const handleSaveLink = (url) => {
    if (onSavePatternUrl) onSavePatternUrl(url);
    setShowUrlInput(false);
  };

  const handleAddRow = (row) => {
    const existing = rows.filter(r => r.rowNumber !== row.rowNumber);
    const merged = [...existing, row].sort((a, b) => a.rowNumber - b.rowNumber);
    saveRows(merged);
    setShowAddRow(false);
  };

  const handleSaveEdit = (updatedRow) => {
    const updated = rows.map(r => r.id === updatedRow.id ? updatedRow : r);
    saveRows(updated);
    setEditingRow(null);
    setActiveRowId(null);
  };

  const handleDeleteRow = (rowId, rowNumber) => {
    Alert.alert('Delete Row', `Remove R${rowNumber} from the pattern?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: () => {
          saveRows(rows.filter(r => r.id !== rowId));
          setActiveRowId(null);
        }
      },
    ]);
  };

  return (
    <Card style={mainS.container}>
      <View style={mainS.header}>
        <View style={mainS.headerLeft}>
          <MaterialCommunityIcons name="book-open-variant" size={20} color={colors.primary} />
          <Text style={mainS.headerTitle}>Pattern</Text>
          {rows.length > 0 && (
            <View style={mainS.countBadge}>
              <Text style={mainS.countBadgeText}>{rows.length} rows</Text>
            </View>
          )}
        </View>
        <View style={mainS.headerActions}>
          {onSavePatternUrl ? (
            <TouchableOpacity
              style={[mainS.headerBtn, showUrlInput && mainS.headerBtnActive]}
              onPress={() => { setShowUrlInput(v => !v); setShowAddRow(false); setEditingRow(null); }}
            >
              <MaterialCommunityIcons name="link" size={16} color={showUrlInput ? colors.onPrimary : colors.primary} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            style={[mainS.headerBtn, showAddRow && mainS.headerBtnActive]}
            onPress={() => { setShowAddRow(v => !v); setShowUrlInput(false); setEditingRow(null); }}
          >
            <MaterialCommunityIcons name="plus" size={16} color={showAddRow ? colors.onPrimary : colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {!!patternUrl && !showUrlInput && (
        <TouchableOpacity style={urlS.openRow} onPress={() => openPatternLink(patternUrl)}>
          <MaterialCommunityIcons name="open-in-new" size={18} color={colors.primary} />
          <Text style={urlS.urlText}>Written Pattern</Text>
        </TouchableOpacity>
      )}

      {showUrlInput && onSavePatternUrl && (
        <PatternLinkForm
          initialUrl={patternUrl}
          onSave={handleSaveLink}
          onClose={() => setShowUrlInput(false)}
        />
      )}

      {showAddRow && (
        <RowEditor
          nextRowNumber={rows.reduce((max, row) => Math.max(max, Number(row.rowNumber) || 0), 0) + 1}
          onSave={handleAddRow}
          onClose={() => setShowAddRow(false)}
        />
      )}

      {editingRow && (
        <RowEditor
          existingRow={editingRow}
          onSave={handleSaveEdit}
          onClose={() => setEditingRow(null)}
        />
      )}

      {rows.length === 0 && !patternUrl.trim() ? (
        <View style={mainS.empty}>
          <MaterialCommunityIcons name="book-open-outline" size={36} color={colors.borderStrong} />
          <Text style={mainS.emptyText}>No pattern rows yet</Text>
          <Text style={mainS.emptyHint}>Add rows manually, or save a pattern link to open later</Text>
        </View>
      ) : (
        <View>
          {rows.map(row => (
            <RowCard
              key={row.id}
              row={row}
              isActive={activeRowId === row.id}
              onPress={() => { setActiveRowId(activeRowId === row.id ? null : row.id); setEditingRow(null); }}
              onEdit={() => { setEditingRow(row); setActiveRowId(null); }}
              onDelete={() => handleDeleteRow(row.id, row.rowNumber)}
            />
          ))}
        </View>
      )}
    </Card>
  );
}

const mainS = StyleSheet.create({
  container: { borderRadius: radius.md, marginBottom: spacing.xl },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headerTitle: { fontSize: fontSize.bodyLg, fontWeight: '700', color: colors.text },
  countBadge: { backgroundColor: colors.primarySoft, borderRadius: 10, paddingHorizontal: spacing.sm, paddingVertical: 2 },
  countBadgeText: { fontSize: 11, fontWeight: '600', color: colors.primary },
  headerActions: { flexDirection: 'row', gap: 6 },
  headerBtn: { width: 32, height: 32, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  headerBtnActive: { backgroundColor: colors.primary },
  empty: { alignItems: 'center', paddingVertical: spacing.xxl },
  emptyText: { fontSize: fontSize.body, color: colors.textFaint, marginTop: spacing.sm, fontWeight: '600' },
  emptyHint: { fontSize: fontSize.caption, color: colors.borderStrong, marginTop: spacing.xs },
});
