import { useCallback, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ActivityIndicator,
  Alert, Image, ScrollView,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAuth } from '../../hooks/useAuth';
import { useAllergens } from '../../hooks/useAllergens';
import { analyzeIngredients } from '../../lib/claude';

export default function ScanScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { allergens, refetch } = useAllergens(session?.user.id);

  // Refresh allergen list every time the scan tab comes into focus
  useFocusEffect(useCallback(() => { refetch(); }, [refetch]));
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  const pickImage = async (fromCamera: boolean) => {
    let result: ImagePicker.ImagePickerResult;

    if (fromCamera) {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Camera permission is needed to scan labels.');
        return;
      }
      result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'] as ImagePicker.MediaType[],
        quality: 0.8,
        base64: true,
      });
    } else {
      result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'] as ImagePicker.MediaType[],
        quality: 0.8,
        base64: true,
      });
    }

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setImageUri(asset.uri);
      await runAnalysis(asset.base64!, asset.mimeType ?? 'image/jpeg');
    }
  };

  const runAnalysis = async (base64: string, mimeType: string) => {
    if (allergens.length === 0) {
      Alert.alert(
        'No Allergens Set',
        'Add allergens to your list first so we know what to look for.',
        [{ text: 'Go to Allergens', onPress: () => router.push('/(tabs)/allergens') }],
      );
      return;
    }

    setScanning(true);
    try {
      const allergenNames = allergens.map((a) => a.name);
      const result = await analyzeIngredients(base64, mimeType, allergenNames);
      router.push({
        pathname: '/result',
        params: { result: JSON.stringify(result) },
      });
    } catch (err: any) {
      Alert.alert('Scan Failed', err.message ?? 'An error occurred during analysis.');
    } finally {
      setScanning(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Scan Ingredient Label</Text>
      <Text style={styles.subheading}>
        Take a photo of an ingredient list to check it against your allergen list.
      </Text>

      {allergens.length === 0 && (
        <View style={styles.warningBox}>
          <Text style={styles.warningText}>
            ⚠️  You have no allergens saved. Go to the Allergens tab to add some.
          </Text>
        </View>
      )}

      {imageUri && (
        <Image source={{ uri: imageUri }} style={styles.preview} resizeMode="contain" />
      )}

      {scanning ? (
        <View style={styles.scanningBox}>
          <ActivityIndicator size="large" color="#2E7D32" />
          <Text style={styles.scanningText}>Analyzing ingredients...</Text>
        </View>
      ) : (
        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.primaryButton} onPress={() => pickImage(true)}>
            <Text style={styles.primaryButtonText}>📷  Take Photo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton} onPress={() => pickImage(false)}>
            <Text style={styles.secondaryButtonText}>🖼  Choose from Library</Text>
          </TouchableOpacity>
        </View>
      )}

      {allergens.length > 0 && (
        <View style={styles.allergenSummary}>
          <Text style={styles.allergenSummaryTitle}>Checking against:</Text>
          <View style={styles.chipRow}>
            {allergens.map((a) => (
              <View key={a.id} style={styles.chip}>
                <Text style={styles.chipText}>{a.name}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, paddingTop: 32, backgroundColor: '#fff', flexGrow: 1 },
  heading: { fontSize: 24, fontWeight: '700', color: '#1a1a1a', marginBottom: 8 },
  subheading: { fontSize: 15, color: '#666', marginBottom: 24, lineHeight: 22 },
  warningBox: {
    backgroundColor: '#FFF8E1', borderWidth: 1, borderColor: '#FFD54F',
    borderRadius: 10, padding: 12, marginBottom: 20,
  },
  warningText: { color: '#795548', fontSize: 14, lineHeight: 20 },
  preview: { width: '100%', height: 220, borderRadius: 12, marginBottom: 20, backgroundColor: '#f0f0f0' },
  scanningBox: { alignItems: 'center', padding: 32 },
  scanningText: { marginTop: 12, color: '#555', fontSize: 16 },
  buttonRow: { gap: 12 },
  primaryButton: {
    backgroundColor: '#2E7D32', borderRadius: 14, padding: 18, alignItems: 'center',
  },
  primaryButtonText: { color: '#fff', fontSize: 17, fontWeight: '600' },
  secondaryButton: {
    borderWidth: 2, borderColor: '#2E7D32', borderRadius: 14, padding: 16, alignItems: 'center',
  },
  secondaryButtonText: { color: '#2E7D32', fontSize: 17, fontWeight: '600' },
  allergenSummary: { marginTop: 28 },
  allergenSummaryTitle: { fontSize: 13, color: '#999', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: '#E8F5E9', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5,
  },
  chipText: { color: '#2E7D32', fontSize: 13, fontWeight: '500' },
});
