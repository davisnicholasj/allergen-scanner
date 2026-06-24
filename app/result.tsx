import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
} from 'react-native';
import { ScanResult } from '../types';

const VERDICT_CONFIG = {
  'Buy': {
    emoji: '✅',
    bannerStyle: 'bannerSafe',
    titleColor: '#1B5E20',
  },
  'Review': {
    emoji: '⚠️',
    bannerStyle: 'bannerReview',
    titleColor: '#E65100',
  },
  'Do Not Buy': {
    emoji: '🚫',
    bannerStyle: 'bannerDanger',
    titleColor: '#B71C1C',
  },
  'Unreadable': {
    emoji: '📷',
    bannerStyle: 'bannerUnreadable',
    titleColor: '#424242',
  },
} as const;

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
  const verdict = result.recommendation;
  const config = VERDICT_CONFIG[verdict] ?? VERDICT_CONFIG['Do Not Buy'];
  const isUnreadable = verdict === 'Unreadable';

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Main verdict banner */}
      <View style={[styles.banner, styles[config.bannerStyle as keyof typeof styles]]}>
        <Text style={styles.bannerEmoji}>{config.emoji}</Text>
        <Text style={[styles.bannerTitle, { color: config.titleColor }]}>{verdict}</Text>
        <Text style={styles.bannerReason}>{result.reason}</Text>
      </View>

      {/* Flagged allergens */}
      {result.flagged_allergens?.length > 0 && (
        <Section title="Allergens Found" color="#e53935">
          {result.flagged_allergens.map((a, i) => (
            <BadgeRow key={i} label={a} color="#FFEBEE" textColor="#c62828" />
          ))}
        </Section>
      )}

      {/* Hidden sources */}
      {result.hidden_sources?.length > 0 && (
        <Section title="Hidden Sources Detected" color="#E65100">
          <Text style={styles.sectionNote}>
            These ingredients may contain one of your allergens:
          </Text>
          {result.hidden_sources.map((s, i) => (
            <BadgeRow key={i} label={s} color="#FFF3E0" textColor="#E65100" />
          ))}
        </Section>
      )}

      {/* Cross-contamination warnings */}
      {result.cross_contamination_warnings?.length > 0 && (
        <Section title="Cross-Contamination Warnings" color="#F57F17">
          <Text style={styles.sectionNote}>
            The label contains advisory warnings relevant to your allergens:
          </Text>
          {result.cross_contamination_warnings.map((w, i) => (
            <BadgeRow key={i} label={w} color="#FFFDE7" textColor="#F57F17" />
          ))}
        </Section>
      )}

      {/* Ingredients list */}
      {result.ingredients_found?.length > 0 && (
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

      {/* Actions */}
      {isUnreadable ? (
        <View style={styles.buttonStack}>
          <TouchableOpacity style={styles.retakeButton} onPress={() => router.back()}>
            <Text style={styles.retakeText}>Retake Photo</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.buttonStack}>
          <TouchableOpacity style={styles.scanAgainButton} onPress={() => router.back()}>
            <Text style={styles.scanAgainText}>Scan Another Item</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.retakeButtonSecondary} onPress={() => router.back()}>
            <Text style={styles.retakeTextSecondary}>Retake Photo</Text>
          </TouchableOpacity>
        </View>
      )}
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
  bannerReview: { backgroundColor: '#FFFDE7' },
  bannerDanger: { backgroundColor: '#FFEBEE' },
  bannerUnreadable: { backgroundColor: '#F5F5F5' },
  bannerEmoji: { fontSize: 52, marginBottom: 8 },
  bannerTitle: { fontSize: 28, fontWeight: '800', marginBottom: 8 },
  bannerReason: { fontSize: 15, color: '#555', textAlign: 'center', lineHeight: 22 },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },
  sectionNote: { fontSize: 13, color: '#888', marginBottom: 8 },
  badge: {
    borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 6,
  },
  badgeText: { fontSize: 15, fontWeight: '500' },
  ingredientList: {},
  ingredientItem: { fontSize: 14, color: '#555', lineHeight: 24 },
  buttonStack: { gap: 12, marginTop: 8 },
  scanAgainButton: {
    backgroundColor: '#2E7D32', borderRadius: 14, padding: 18, alignItems: 'center',
  },
  scanAgainText: { color: '#fff', fontSize: 17, fontWeight: '600' },
  retakeButton: {
    backgroundColor: '#424242', borderRadius: 14, padding: 18, alignItems: 'center',
  },
  retakeText: { color: '#fff', fontSize: 17, fontWeight: '600' },
  retakeButtonSecondary: {
    borderWidth: 1.5, borderColor: '#bbb', borderRadius: 14, padding: 16, alignItems: 'center',
  },
  retakeTextSecondary: { color: '#555', fontSize: 16, fontWeight: '600' },
});
