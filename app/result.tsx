import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
} from 'react-native';
import { ScanResult } from '../types';

export default function ResultScreen() {
  const { result: resultParam } = useLocalSearchParams<{ result: string }>();
  const router = useRouter();

  if (!resultParam) {
    return (
      <View style={styles.center}>
        <Text>No result data found.</Text>
      </View>
    );
  }

  const result: ScanResult = JSON.parse(resultParam);
  const isSafe = result.safe;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Main verdict banner */}
      <View style={[styles.banner, isSafe ? styles.bannerSafe : styles.bannerDanger]}>
        <Text style={styles.bannerEmoji}>{isSafe ? '✅' : '🚫'}</Text>
        <Text style={styles.bannerTitle}>{result.recommendation}</Text>
        <Text style={styles.bannerReason}>{result.reason}</Text>
      </View>

      {/* Flagged allergens */}
      {result.flagged_allergens.length > 0 && (
        <Section title="Allergens Found" color="#e53935">
          {result.flagged_allergens.map((a, i) => (
            <BadgeRow key={i} label={a} color="#FFEBEE" textColor="#c62828" />
          ))}
        </Section>
      )}

      {/* Hidden sources */}
      {result.hidden_sources.length > 0 && (
        <Section title="Hidden Sources Detected" color="#E65100">
          <Text style={styles.hiddenNote}>
            These ingredients may contain one of your allergens:
          </Text>
          {result.hidden_sources.map((s, i) => (
            <BadgeRow key={i} label={s} color="#FFF3E0" textColor="#E65100" />
          ))}
        </Section>
      )}

      {/* Ingredients list */}
      {result.ingredients_found.length > 0 && (
        <Section title="Ingredients Found on Label" color="#555">
          <View style={styles.ingredientList}>
            {result.ingredients_found.map((ing, i) => (
              <Text key={i} style={styles.ingredientItem}>
                • {ing}
              </Text>
            ))}
          </View>
        </Section>
      )}

      <TouchableOpacity style={styles.scanAgainButton} onPress={() => router.back()}>
        <Text style={styles.scanAgainText}>Scan Another Item</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function Section({
  title, color, children,
}: {
  title: string; color: string; children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color }]}>{title}</Text>
      {children}
    </View>
  );
}

function BadgeRow({ label, color, textColor }: { label: string; color: string; textColor: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <Text style={[styles.badgeText, { color: textColor }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 48, backgroundColor: '#fff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  banner: {
    borderRadius: 16, padding: 24, alignItems: 'center', marginBottom: 24,
  },
  bannerSafe: { backgroundColor: '#E8F5E9' },
  bannerDanger: { backgroundColor: '#FFEBEE' },
  bannerEmoji: { fontSize: 52, marginBottom: 8 },
  bannerTitle: { fontSize: 28, fontWeight: '800', marginBottom: 8, color: '#1a1a1a' },
  bannerReason: { fontSize: 15, color: '#555', textAlign: 'center', lineHeight: 22 },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },
  badge: {
    borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 6,
  },
  badgeText: { fontSize: 15, fontWeight: '500' },
  hiddenNote: { fontSize: 13, color: '#888', marginBottom: 8 },
  ingredientList: {},
  ingredientItem: { fontSize: 14, color: '#555', lineHeight: 24 },
  scanAgainButton: {
    backgroundColor: '#2E7D32', borderRadius: 14, padding: 18,
    alignItems: 'center', marginTop: 8,
  },
  scanAgainText: { color: '#fff', fontSize: 17, fontWeight: '600' },
});
