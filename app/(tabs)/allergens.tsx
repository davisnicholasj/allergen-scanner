import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  FlatList, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Modal, ScrollView,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../hooks/useAuth';
import { useAllergens } from '../../hooks/useAllergens';
import { extractAllergensFromImage } from '../../lib/claude';
import { Allergen } from '../../types';

export default function AllergensScreen() {
  const { session } = useAuth();
  const { allergens, loading, error, addAllergen, deleteAllergen } = useAllergens(session?.user.id);
  const [newAllergen, setNewAllergen] = useState('');
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importedAllergens, setImportedAllergens] = useState<string[]>([]);
  const [selectedForImport, setSelectedForImport] = useState<Set<string>>(new Set());
  const [showImportModal, setShowImportModal] = useState(false);

  const handleAdd = async () => {
    const trimmed = newAllergen.trim();
    if (!trimmed) return;
    setAdding(true);
    await addAllergen(trimmed);
    setNewAllergen('');
    setAdding(false);
  };

  const handleImportPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'] as ImagePicker.MediaType[],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0]?.base64) {
      const asset = result.assets[0];
      setImporting(true);
      try {
        const extracted = await extractAllergensFromImage(asset.base64!, asset.mimeType ?? 'image/jpeg');
        if (extracted.length === 0) {
          Alert.alert('No Allergens Found', 'Could not extract any allergens from that image. Try a clearer photo.');
        } else {
          const existing = new Set(allergens.map((a) => a.name.toLowerCase()));
          const newOnes = extracted.filter((e) => !existing.has(e.toLowerCase()));
          setImportedAllergens(extracted);
          setSelectedForImport(new Set(newOnes));
          setShowImportModal(true);
        }
      } catch (err: any) {
        Alert.alert('Import Failed', err.message ?? 'Could not read the image.');
      } finally {
        setImporting(false);
      }
    }
  };

  const toggleImportSelection = (name: string) => {
    setSelectedForImport((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const handleConfirmImport = async () => {
    setShowImportModal(false);
    for (const name of selectedForImport) {
      await addAllergen(name);
    }
    setImportedAllergens([]);
    setSelectedForImport(new Set());
  };

  const handleDelete = (allergen: Allergen) => {
    Alert.alert(
      'Remove Allergen',
      `Remove "${allergen.name}" from your list?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => deleteAllergen(allergen.id) },
      ],
    );
  };

  const renderItem = ({ item }: { item: Allergen }) => (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        <Text style={styles.dot}>●</Text>
        <Text style={styles.allergenName}>{item.name}</Text>
      </View>
      <TouchableOpacity onPress={() => handleDelete(item)} style={styles.deleteButton}>
        <Text style={styles.deleteText}>✕</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={80}
    >
      <View style={styles.addSection}>
        <Text style={styles.sectionTitle}>Add Allergen</Text>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="e.g. Peanuts, Dairy, Gluten..."
            placeholderTextColor="#aaa"
            value={newAllergen}
            onChangeText={setNewAllergen}
            onSubmitEditing={handleAdd}
            returnKeyType="done"
          />
          <TouchableOpacity
            style={[styles.addButton, !newAllergen.trim() && styles.addButtonDisabled]}
            onPress={handleAdd}
            disabled={!newAllergen.trim() || adding}
          >
            {adding ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.addButtonText}>Add</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.importButton, importing && styles.importButtonDisabled]}
        onPress={handleImportPhoto}
        disabled={importing}
      >
        {importing ? (
          <ActivityIndicator color="#2E7D32" size="small" />
        ) : (
          <Text style={styles.importButtonText}>Import from Photo</Text>
        )}
      </TouchableOpacity>

      <Text style={styles.listTitle}>
        My Allergens {allergens.length > 0 && `(${allergens.length})`}
      </Text>

      {error && <Text style={styles.errorText}>{error}</Text>}

      {loading ? (
        <ActivityIndicator style={{ marginTop: 32 }} color="#2E7D32" />
      ) : allergens.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>🔍</Text>
          <Text style={styles.emptyTitle}>No allergens yet</Text>
          <Text style={styles.emptySubtitle}>
            Add the ingredients you're allergic or sensitive to. We'll check every label you scan.
          </Text>
        </View>
      ) : (
        <FlatList
          data={allergens}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
      <Modal visible={showImportModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Allergens Found</Text>
            <Text style={styles.modalSubtitle}>
              Select the ones you want to add. Already-saved allergens are unchecked by default.
            </Text>
            <ScrollView style={styles.modalList}>
              {importedAllergens.map((name) => {
                const alreadySaved = allergens.some((a) => a.name.toLowerCase() === name.toLowerCase());
                const selected = selectedForImport.has(name);
                return (
                  <TouchableOpacity
                    key={name}
                    style={styles.importRow}
                    onPress={() => toggleImportSelection(name)}
                  >
                    <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
                      {selected && <Text style={styles.checkmark}>✓</Text>}
                    </View>
                    <Text style={styles.importName}>{name}</Text>
                    {alreadySaved && <Text style={styles.alreadySavedBadge}>saved</Text>}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => { setShowImportModal(false); setImportedAllergens([]); setSelectedForImport(new Set()); }}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirm, selectedForImport.size === 0 && styles.modalConfirmDisabled]}
                onPress={handleConfirmImport}
                disabled={selectedForImport.size === 0}
              >
                <Text style={styles.modalConfirmText}>
                  Add {selectedForImport.size > 0 ? `(${selectedForImport.size})` : ''}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  addSection: {
    padding: 20, paddingBottom: 16,
    borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
  },
  sectionTitle: { fontSize: 13, color: '#999', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },
  inputRow: { flexDirection: 'row', gap: 10 },
  input: {
    flex: 1, borderWidth: 1, borderColor: '#ddd', borderRadius: 10,
    padding: 12, fontSize: 16, color: '#1a1a1a', backgroundColor: '#fafafa',
  },
  addButton: {
    backgroundColor: '#2E7D32', borderRadius: 10,
    paddingHorizontal: 18, justifyContent: 'center', alignItems: 'center',
  },
  addButtonDisabled: { backgroundColor: '#a5d6a7' },
  addButtonText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  listTitle: { fontSize: 13, color: '#999', textTransform: 'uppercase', letterSpacing: 0.5, padding: 20, paddingBottom: 8 },
  list: { paddingHorizontal: 20, paddingBottom: 40 },
  row: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f5f5f5',
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  dot: { color: '#2E7D32', fontSize: 10, marginRight: 10 },
  allergenName: { fontSize: 16, color: '#1a1a1a', fontWeight: '500', flex: 1 },
  deleteButton: { padding: 8 },
  deleteText: { color: '#e53935', fontSize: 16, fontWeight: '600' },
  errorText: { color: '#e53935', padding: 20 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyEmoji: { fontSize: 56, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: '#1a1a1a', marginBottom: 8 },
  emptySubtitle: { fontSize: 15, color: '#666', textAlign: 'center', lineHeight: 22 },
  importButton: {
    marginHorizontal: 20, marginTop: 12, paddingVertical: 11,
    borderWidth: 1.5, borderColor: '#2E7D32', borderRadius: 10,
    alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6,
  },
  importButtonDisabled: { borderColor: '#a5d6a7' },
  importButtonText: { color: '#2E7D32', fontWeight: '600', fontSize: 14 },
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 24, maxHeight: '80%',
  },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#1a1a1a', marginBottom: 6 },
  modalSubtitle: { fontSize: 14, color: '#666', marginBottom: 16, lineHeight: 20 },
  modalList: { maxHeight: 320 },
  importRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: '#f0f0f0', gap: 12,
  },
  checkbox: {
    width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: '#ccc',
    alignItems: 'center', justifyContent: 'center',
  },
  checkboxSelected: { backgroundColor: '#2E7D32', borderColor: '#2E7D32' },
  checkmark: { color: '#fff', fontSize: 14, fontWeight: '700' },
  importName: { flex: 1, fontSize: 16, color: '#1a1a1a' },
  alreadySavedBadge: {
    fontSize: 11, color: '#999', backgroundColor: '#f0f0f0',
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10,
  },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 20 },
  modalCancel: {
    flex: 1, padding: 14, borderRadius: 12, borderWidth: 1.5, borderColor: '#ddd', alignItems: 'center',
  },
  modalCancelText: { fontSize: 15, color: '#555', fontWeight: '600' },
  modalConfirm: {
    flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#2E7D32', alignItems: 'center',
  },
  modalConfirmDisabled: { backgroundColor: '#a5d6a7' },
  modalConfirmText: { fontSize: 15, color: '#fff', fontWeight: '700' },
});
