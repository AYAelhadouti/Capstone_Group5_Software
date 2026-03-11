// src/components/PatternSection.js
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ActivityIndicator, ScrollView, Alert, Modal,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

// ─── Pattern Parser ───────────────────────────────────────────────────────────
// Parses a raw crochet pattern row string into structured stitch data

function parsePatternRow(rawLine) {
  // Normalize
  const line = rawLine.trim();

  // Match row label: R1, Row 1, Round 1, Rnd 1, etc.
  const rowMatch = line.match(/^(?:R(?:ow|nd|ound)?\.?\s*)(\d+)\s*[:\-]?\s*/i);
  if (!rowMatch) return null;

  const rowNumber = parseInt(rowMatch[1]);
  const content = line.slice(rowMatch[0].length).trim();

  // Parse stitch groups
  const groups = [];

  // Patterns to match:
  // "6SC", "6 SC", "SC Increase", "Increase", "Decrease",
  // "(Increase, 1SC) x 6", "(1SC, Increase) x 5", "Magic Ring"
  // "= 12 stitches" → total
  let totalMatch = content.match(/=\s*(\d+)\s*(?:stitches?|sc|st)?/i);
  const total = totalMatch ? parseInt(totalMatch[1]) : null;

  // Remove the total part for parsing
  const body = totalMatch ? content.slice(0, totalMatch.index).trim() : content;

  // Split on commas but respect parentheses
  const segments = splitRespectingParens(body);

  for (const seg of segments) {
    const s = seg.trim().replace(/^,+|,+$/g, '').trim();
    if (!s) continue;

    // Check for repeat group: (...)  x N
    const repeatMatch = s.match(/^\((.+)\)\s*[xX×]\s*(\d+)$/);
    if (repeatMatch) {
      const innerSegs = splitRespectingParens(repeatMatch[1]);
      const reps = parseInt(repeatMatch[2]);
      const innerGroups = [];
      for (const inner of innerSegs) {
        const parsed = parseStitchSegment(inner.trim());
        if (parsed) innerGroups.push(parsed);
      }
      if (innerGroups.length > 0) {
        groups.push({ type: 'repeat', stitches: innerGroups, repetitions: reps });
      }
      continue;
    }

    // Plain stitch
    const parsed = parseStitchSegment(s);
    if (parsed) groups.push({ type: 'single', ...parsed });
  }

  return { rowNumber, content, groups, total };
}

function splitRespectingParens(str) {
  const parts = [];
  let depth = 0, current = '';
  for (const ch of str) {
    if (ch === '(') { depth++; current += ch; }
    else if (ch === ')') { depth--; current += ch; }
    else if (ch === ',' && depth === 0) { parts.push(current); current = ''; }
    else { current += ch; }
  }
  if (current.trim()) parts.push(current);
  return parts;
}

function parseStitchSegment(seg) {
  const s = seg.trim();
  if (!s) return null;

  // Magic ring
  if (/magic\s*ring/i.test(s)) return { stitch: 'Magic Ring', count: null, modifier: null };

  // "SC Increase" or "Increase" or "Decrease"
  if (/^increase$/i.test(s)) return { stitch: 'SC', count: 1, modifier: 'increase' };
  if (/^decrease$/i.test(s)) return { stitch: 'SC', count: 1, modifier: 'decrease' };
  if (/^sc\s*increase$/i.test(s)) return { stitch: 'SC', count: 1, modifier: 'increase' };
  if (/^sc\s*decrease$/i.test(s)) return { stitch: 'SC', count: 1, modifier: 'decrease' };
  if (/^inc$/i.test(s)) return { stitch: 'SC', count: 1, modifier: 'increase' };
  if (/^dec$/i.test(s)) return { stitch: 'SC', count: 1, modifier: 'decrease' };

  // "6SC" or "6 SC" or "SC" or "6 DC" etc.
  const countFirst = s.match(/^(\d+)\s*([A-Z]{2,4})$/i);
  if (countFirst) return { stitch: countFirst[2].toUpperCase(), count: parseInt(countFirst[1]), modifier: null };

  const stitchFirst = s.match(/^([A-Z]{2,4})\s*(\d+)?$/i);
  if (stitchFirst) return { stitch: stitchFirst[1].toUpperCase(), count: stitchFirst[2] ? parseInt(stitchFirst[2]) : 1, modifier: null };

  // Fallback: just return as raw text
  return { stitch: s, count: null, modifier: null };
}

// ─── Stitch Chip ─────────────────────────────────────────────────────────────

function StitchChip({ stitch, count, modifier }) {
  const isIncrease = modifier === 'increase';
  const isDecrease = modifier === 'decrease';
  const isMagic = stitch === 'Magic Ring';

  return (
    <View style={[
      chipStyles.chip,
      isIncrease && chipStyles.chipIncrease,
      isDecrease && chipStyles.chipDecrease,
      isMagic && chipStyles.chipMagic,
    ]}>
      {count !== null && (
        <Text style={[chipStyles.count, isIncrease && chipStyles.textIncrease, isDecrease && chipStyles.textDecrease, isMagic && chipStyles.textMagic]}>
          {count}
        </Text>
      )}
      <Text style={[chipStyles.stitch, isIncrease && chipStyles.textIncrease, isDecrease && chipStyles.textDecrease, isMagic && chipStyles.textMagic]}>
        {isMagic ? '✦ Magic Ring' : stitch}
      </Text>
      {isIncrease && <MaterialCommunityIcons name="arrow-up-bold" size={11} color="#27A37E" style={{ marginLeft: 2 }} />}
      {isDecrease && <MaterialCommunityIcons name="arrow-down-bold" size={11} color="#e15554" style={{ marginLeft: 2 }} />}
    </View>
  );
}

const chipStyles = StyleSheet.create({
  chip: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#EEF2FF', borderRadius: 8,
    paddingHorizontal: 8, paddingVertical: 4,
    marginRight: 4, marginBottom: 4,
    borderWidth: 1, borderColor: '#C7D2FE',
  },
  chipIncrease: { backgroundColor: '#ECFDF5', borderColor: '#6EE7B7' },
  chipDecrease: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  chipMagic: { backgroundColor: '#FFF7ED', borderColor: '#FED7AA' },
  count: { fontSize: 13, fontWeight: 'bold', color: '#4F46E5', marginRight: 2 },
  stitch: { fontSize: 12, fontWeight: '600', color: '#4F46E5' },
  textIncrease: { color: '#27A37E' },
  textDecrease: { color: '#e15554' },
  textMagic: { color: '#D97706' },
});

// ─── Row Card ────────────────────────────────────────────────────────────────

function RowCard({ row, isActive, onPress }) {
  return (
    <TouchableOpacity
      style={[rowCardStyles.card, isActive && rowCardStyles.cardActive]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {/* Row number badge */}
      <View style={[rowCardStyles.badge, isActive && rowCardStyles.badgeActive]}>
        <Text style={[rowCardStyles.badgeText, isActive && rowCardStyles.badgeTextActive]}>
          R{row.rowNumber}
        </Text>
      </View>

      <View style={rowCardStyles.body}>
        {/* Stitch groups */}
        {row.groups.length > 0 ? (
          <View style={rowCardStyles.groupsContainer}>
            {row.groups.map((group, gi) => {
              if (group.type === 'repeat') {
                return (
                  <View key={gi} style={rowCardStyles.repeatGroup}>
                    <View style={rowCardStyles.repeatInner}>
                      {group.stitches.map((s, si) => (
                        <StitchChip key={si} {...s} />
                      ))}
                    </View>
                    <View style={rowCardStyles.repBadge}>
                      <Text style={rowCardStyles.repText}>× {group.repetitions}</Text>
                    </View>
                  </View>
                );
              }
              return <StitchChip key={gi} stitch={group.stitch} count={group.count} modifier={group.modifier} />;
            })}
          </View>
        ) : (
          <Text style={rowCardStyles.rawText} numberOfLines={2}>{row.content}</Text>
        )}

        {/* Total */}
        {row.total !== null && (
          <View style={rowCardStyles.totalBadge}>
            <Text style={rowCardStyles.totalText}>= {row.total} st</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const rowCardStyles = StyleSheet.create({
  card: {
    backgroundColor: '#FAFAFA',
    borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB',
    marginBottom: 8, overflow: 'hidden',
    flexDirection: 'row', alignItems: 'flex-start',
  },
  cardActive: { borderColor: '#dc267f', backgroundColor: '#FFF0F6' },
  badge: {
    width: 44, minHeight: 44,
    backgroundColor: '#F3F4F6',
    alignItems: 'center', justifyContent: 'center',
    borderRightWidth: 1, borderRightColor: '#E5E7EB',
    paddingVertical: 10,
  },
  badgeActive: { backgroundColor: '#dc267f', borderRightColor: '#dc267f' },
  badgeText: { fontSize: 11, fontWeight: '800', color: '#6B7280', letterSpacing: 0.5 },
  badgeTextActive: { color: '#fff' },
  body: { flex: 1, padding: 10 },
  groupsContainer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  repeatGroup: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#F5F3FF', borderRadius: 8,
    borderWidth: 1, borderColor: '#DDD6FE',
    paddingHorizontal: 6, paddingVertical: 4,
    marginRight: 4, marginBottom: 4,
  },
  repeatInner: { flexDirection: 'row', flexWrap: 'wrap' },
  repBadge: {
    backgroundColor: '#7C3AED', borderRadius: 6,
    paddingHorizontal: 6, paddingVertical: 2, marginLeft: 4,
  },
  repText: { fontSize: 11, fontWeight: 'bold', color: '#fff' },
  totalBadge: {
    marginTop: 6, alignSelf: 'flex-start',
    backgroundColor: '#FEF3C7', borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 3,
    borderWidth: 1, borderColor: '#FDE68A',
  },
  totalText: { fontSize: 12, fontWeight: '700', color: '#92400E' },
  rawText: { fontSize: 13, color: '#555', lineHeight: 18 },
});

// ─── Manual Row Editor ────────────────────────────────────────────────────────

function ManualRowEditor({ onAdd, onClose }) {
  const [rowNum, setRowNum] = useState('');
  const [rowText, setRowText] = useState('');

  const handleAdd = () => {
    if (!rowNum || !rowText.trim()) {
      Alert.alert('Required', 'Please fill in both the row number and the pattern text.');
      return;
    }
    const raw = `R${rowNum}: ${rowText.trim()}`;
    const parsed = parsePatternRow(raw);
    if (parsed) {
      onAdd(parsed);
      setRowNum('');
      setRowText('');
    } else {
      Alert.alert('Parse Error', 'Could not parse this row. Try: "6SC" or "(Increase, 2SC) x 6 = 18 stitches"');
    }
  };

  return (
    <View style={editorStyles.container}>
      <Text style={editorStyles.title}>Add Row Manually</Text>
      <View style={editorStyles.row}>
        <View style={editorStyles.rowNumField}>
          <Text style={editorStyles.label}>Row #</Text>
          <TextInput
            style={editorStyles.input}
            value={rowNum}
            onChangeText={setRowNum}
            keyboardType="numeric"
            placeholder="1"
            placeholderTextColor="#aaa"
            maxLength={3}
          />
        </View>
        <View style={editorStyles.rowTextField}>
          <Text style={editorStyles.label}>Pattern</Text>
          <TextInput
            style={editorStyles.input}
            value={rowText}
            onChangeText={setRowText}
            placeholder="e.g. (Increase, 2SC) x 6 = 18 stitches"
            placeholderTextColor="#aaa"
          />
        </View>
      </View>
      <View style={editorStyles.hint}>
        <MaterialCommunityIcons name="information-outline" size={14} color="#888" />
        <Text style={editorStyles.hintText}>
          Use: SC, DC, Increase, Decrease, Magic Ring, (stitch) x N, = total stitches
        </Text>
      </View>
      <View style={editorStyles.actions}>
        <TouchableOpacity style={editorStyles.cancelBtn} onPress={onClose}>
          <Text style={editorStyles.cancelBtnText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity style={editorStyles.addBtn} onPress={handleAdd}>
          <MaterialCommunityIcons name="plus" size={16} color="#fff" />
          <Text style={editorStyles.addBtnText}>Add Row</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const editorStyles = StyleSheet.create({
  container: {
    backgroundColor: '#FFF', borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: '#E5E7EB', marginBottom: 12,
  },
  title: { fontSize: 14, fontWeight: '700', color: '#333', marginBottom: 10 },
  row: { flexDirection: 'row', gap: 8 },
  rowNumField: { width: 64 },
  rowTextField: { flex: 1 },
  label: { fontSize: 11, fontWeight: '600', color: '#666', marginBottom: 4 },
  input: {
    borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 8,
    fontSize: 13, color: '#333', backgroundColor: '#FAFAFA',
  },
  hint: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 8, gap: 4 },
  hintText: { fontSize: 11, color: '#888', flex: 1, lineHeight: 16 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 12 },
  cancelBtn: {
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 8, borderWidth: 1, borderColor: '#D1D5DB',
  },
  cancelBtnText: { fontSize: 13, color: '#555' },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#dc267f', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8,
  },
  addBtnText: { fontSize: 13, fontWeight: '600', color: '#fff' },
});

// ─── URL Input ────────────────────────────────────────────────────────────────

function UrlInput({ onFetch, isLoading }) {
  const [url, setUrl] = useState('');

  return (
    <View style={urlStyles.container}>
      <Text style={urlStyles.label}>Paste pattern URL</Text>
      <View style={urlStyles.row}>
        <TextInput
          style={urlStyles.input}
          value={url}
          onChangeText={setUrl}
          placeholder="https://..."
          placeholderTextColor="#aaa"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
        <TouchableOpacity
          style={[urlStyles.btn, (!url.trim() || isLoading) && urlStyles.btnDisabled]}
          onPress={() => onFetch(url.trim())}
          disabled={!url.trim() || isLoading}
        >
          {isLoading
            ? <ActivityIndicator size="small" color="#fff" />
            : <MaterialCommunityIcons name="download" size={20} color="#fff" />
          }
        </TouchableOpacity>
      </View>
      <Text style={urlStyles.hint}>
        Pattern rows will be extracted and displayed as structured cards.
      </Text>
    </View>
  );
}

const urlStyles = StyleSheet.create({
  container: { marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', color: '#444', marginBottom: 6 },
  row: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1, borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 10,
    fontSize: 13, color: '#333', backgroundColor: '#FAFAFA',
  },
  btn: {
    width: 44, height: 44, borderRadius: 10,
    backgroundColor: '#dc267f', alignItems: 'center', justifyContent: 'center',
  },
  btnDisabled: { backgroundColor: '#F9A8D4' },
  hint: { fontSize: 11, color: '#888', marginTop: 5 },
});

// ─── Main PatternSection Component ───────────────────────────────────────────

export default function PatternSection({ patternRows = [], onSaveRows }) {
  const [rows, setRows] = useState(patternRows);
  const [isFetching, setIsFetching] = useState(false);
  const [showAddRow, setShowAddRow] = useState(false);
  const [activeRow, setActiveRow] = useState(null);
  const [showUrlInput, setShowUrlInput] = useState(false);

  useEffect(() => {
    setRows(patternRows);
  }, [patternRows]);

  const saveRows = (newRows) => {
    setRows(newRows);
    if (onSaveRows) onSaveRows(newRows);
  };

  const handleFetchUrl = async (url) => {
    setIsFetching(true);
    try {
      // Fetch raw HTML text
      const response = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0' }
      });
      const html = await response.text();

      // Strip HTML tags to get plain text
      const text = html
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/\s{2,}/g, ' ');

      // Extract lines that look like pattern rows
      const lines = text.split(/[\n\r\.]+/).map(l => l.trim()).filter(Boolean);
      const parsed = [];
      for (const line of lines) {
        if (/^(?:R(?:ow|nd|ound)?\.?\s*)\d+/i.test(line)) {
          const row = parsePatternRow(line);
          if (row) parsed.push(row);
        }
      }

      if (parsed.length === 0) {
        Alert.alert(
          'No rows found',
          'Could not automatically extract pattern rows from this page. Try adding rows manually.',
        );
      } else {
        // Merge with existing, avoiding duplicates
        const existing = new Set(rows.map(r => r.rowNumber));
        const newOnes = parsed.filter(r => !existing.has(r.rowNumber));
        const merged = [...rows, ...newOnes].sort((a, b) => a.rowNumber - b.rowNumber);
        saveRows(merged);
        Alert.alert('Done', `${newOnes.length} row(s) imported!`);
        setShowUrlInput(false);
      }
    } catch (e) {
      Alert.alert('Error', 'Could not fetch the URL. Check your connection or try adding rows manually.');
      console.error(e);
    } finally {
      setIsFetching(false);
    }
  };

  const handleAddManualRow = (row) => {
    const existing = rows.filter(r => r.rowNumber !== row.rowNumber);
    const merged = [...existing, row].sort((a, b) => a.rowNumber - b.rowNumber);
    saveRows(merged);
    setShowAddRow(false);
  };

  const handleDeleteRow = (rowNumber) => {
    Alert.alert('Delete Row', `Remove R${rowNumber} from the pattern?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => {
        const updated = rows.filter(r => r.rowNumber !== rowNumber);
        saveRows(updated);
        if (activeRow === rowNumber) setActiveRow(null);
      }},
    ]);
  };

  return (
    <View style={mainStyles.container}>
      {/* Section header */}
      <View style={mainStyles.header}>
        <View style={mainStyles.headerLeft}>
          <MaterialCommunityIcons name="book-open-variant" size={20} color="#dc267f" />
          <Text style={mainStyles.headerTitle}>Pattern</Text>
          {rows.length > 0 && (
            <View style={mainStyles.countBadge}>
              <Text style={mainStyles.countBadgeText}>{rows.length} rows</Text>
            </View>
          )}
        </View>
        <View style={mainStyles.headerActions}>
          <TouchableOpacity
            style={[mainStyles.headerBtn, showUrlInput && mainStyles.headerBtnActive]}
            onPress={() => { setShowUrlInput(v => !v); setShowAddRow(false); }}
          >
            <MaterialCommunityIcons name="link" size={16} color={showUrlInput ? '#fff' : '#dc267f'} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[mainStyles.headerBtn, showAddRow && mainStyles.headerBtnActive]}
            onPress={() => { setShowAddRow(v => !v); setShowUrlInput(false); }}
          >
            <MaterialCommunityIcons name="plus" size={16} color={showAddRow ? '#fff' : '#dc267f'} />
          </TouchableOpacity>
        </View>
      </View>

      {/* URL input */}
      {showUrlInput && (
        <UrlInput onFetch={handleFetchUrl} isLoading={isFetching} />
      )}

      {/* Manual row editor */}
      {showAddRow && (
        <ManualRowEditor onAdd={handleAddManualRow} onClose={() => setShowAddRow(false)} />
      )}

      {/* Row cards */}
      {rows.length === 0 ? (
        <View style={mainStyles.empty}>
          <MaterialCommunityIcons name="book-open-outline" size={36} color="#ddd" />
          <Text style={mainStyles.emptyText}>No pattern rows yet</Text>
          <Text style={mainStyles.emptyHint}>Import from a URL or add rows manually</Text>
        </View>
      ) : (
        <View>
          {rows.map(row => (
            <View key={row.rowNumber} style={{ position: 'relative' }}>
              <RowCard
                row={row}
                isActive={activeRow === row.rowNumber}
                onPress={() => setActiveRow(activeRow === row.rowNumber ? null : row.rowNumber)}
              />
              {activeRow === row.rowNumber && (
                <TouchableOpacity
                  style={mainStyles.deleteRowBtn}
                  onPress={() => handleDeleteRow(row.rowNumber)}
                >
                  <MaterialCommunityIcons name="trash-can-outline" size={14} color="#e15554" />
                  <Text style={mainStyles.deleteRowText}>Remove</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const mainStyles = StyleSheet.create({
  container: {
    backgroundColor: '#FFF', borderRadius: 12, padding: 16,
    marginBottom: 20, elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 4,
  },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 12,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#333' },
  countBadge: {
    backgroundColor: '#FCE7F3', borderRadius: 10,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  countBadgeText: { fontSize: 11, fontWeight: '600', color: '#dc267f' },
  headerActions: { flexDirection: 'row', gap: 6 },
  headerBtn: {
    width: 32, height: 32, borderRadius: 8,
    borderWidth: 1, borderColor: '#dc267f',
    alignItems: 'center', justifyContent: 'center',
  },
  headerBtnActive: { backgroundColor: '#dc267f' },
  empty: { alignItems: 'center', paddingVertical: 24 },
  emptyText: { fontSize: 14, color: '#aaa', marginTop: 8, fontWeight: '600' },
  emptyHint: { fontSize: 12, color: '#ccc', marginTop: 4 },
  deleteRowBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    alignSelf: 'flex-end', marginTop: -4, marginBottom: 6,
    paddingHorizontal: 10, paddingVertical: 4,
    backgroundColor: '#FEF2F2', borderRadius: 6,
    borderWidth: 1, borderColor: '#FECACA',
  },
  deleteRowText: { fontSize: 12, color: '#e15554', fontWeight: '600' },
});