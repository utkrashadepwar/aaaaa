import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors, FontFamily, Radius, Spacing, Shadow } from "../../constants/theme";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL as string;
const { width } = Dimensions.get("window");

type Breed = {
  id: string;
  name: string;
  type: string;
  origin: string;
  milk_yield: string;
  body_weight: string;
  purpose: string;
  image_url: string;
  description: string;
};

export default function BreedDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [breed, setBreed] = useState<Breed | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(`${BACKEND_URL}/api/breeds/${id}`);
        if (r.ok) setBreed(await r.json());
      } catch {}
      setLoading(false);
    })();
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!breed) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.errorText}>Breed not found</Text>
        <TouchableOpacity style={styles.backBtn2} onPress={() => router.back()}>
          <Text style={styles.backBtn2Text}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container} testID="breed-detail-screen">
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.heroWrap}>
          <Image source={{ uri: breed.image_url }} style={styles.hero} />
          <SafeAreaView style={styles.heroTop} edges={["top"]}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backBtn}
              testID="breed-back-btn"
            >
              <Ionicons name="chevron-back" size={22} color="#fff" />
            </TouchableOpacity>
            <View style={[styles.typePill, breed.type === "Buffalo" ? styles.typeBuffalo : styles.typeCattle]}>
              <Text style={styles.typePillText}>{breed.type}</Text>
            </View>
          </SafeAreaView>
        </View>

        <View style={styles.sheet}>
          <Text style={styles.eyebrow}>{breed.origin.toUpperCase()}</Text>
          <Text style={styles.name} testID="breed-detail-name">{breed.name}</Text>

          <View style={styles.metricsGrid}>
            <MetricCard icon="water" label="Milk Yield" value={breed.milk_yield} accent={Colors.primary} />
            <MetricCard icon="barbell" label="Body Weight" value={breed.body_weight} accent={Colors.secondary} />
            <MetricCard icon="location" label="Origin" value={breed.origin} accent={Colors.primary} />
            <MetricCard icon="construct" label="Purpose" value={breed.purpose} accent={Colors.secondary} />
          </View>

          <Text style={styles.sectionTitle}>About the Breed</Text>
          <Text style={styles.description}>{breed.description}</Text>

          <TouchableOpacity
            style={styles.scanCta}
            onPress={() => router.push("/(tabs)/scan")}
            testID="breed-scan-cta"
            activeOpacity={0.85}
          >
            <Ionicons name="scan" size={18} color="#fff" />
            <Text style={styles.scanCtaText}>Identify This Breed</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

function MetricCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: any;
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <View style={styles.metric}>
      <View style={[styles.metricIcon, { backgroundColor: accent + "18" }]}>
        <Ionicons name={icon} size={16} color={accent} />
      </View>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

const HERO_H = 340;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.background,
    gap: Spacing.md,
  },
  errorText: { color: Colors.textMuted, fontFamily: FontFamily.bodyMedium, fontSize: 15 },
  backBtn2: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 12,
    borderRadius: Radius.pill,
  },
  backBtn2Text: { color: "#fff", fontFamily: FontFamily.headingBold },
  heroWrap: { height: HERO_H, width, backgroundColor: Colors.primaryDark },
  hero: { ...StyleSheet.absoluteFillObject, width, height: HERO_H },
  heroTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  typePill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    alignSelf: "flex-start",
  },
  typeCattle: { backgroundColor: Colors.primary },
  typeBuffalo: { backgroundColor: Colors.secondary },
  typePillText: {
    color: "#fff",
    fontFamily: FontFamily.headingBold,
    fontSize: 12,
    letterSpacing: 1.5,
    textTransform: "uppercase",
  },
  sheet: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    marginTop: -30,
    paddingTop: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  eyebrow: {
    color: Colors.secondary,
    fontFamily: FontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 2.5,
  },
  name: {
    color: Colors.textMain,
    fontFamily: FontFamily.headingBold,
    fontSize: 34,
    letterSpacing: -0.5,
    marginTop: 4,
    marginBottom: Spacing.lg,
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  metric: {
    width: (width - Spacing.lg * 2 - Spacing.sm) / 2,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  metricIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  metricLabel: {
    color: Colors.textMuted,
    fontFamily: FontFamily.bodyMedium,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  metricValue: {
    color: Colors.textMain,
    fontFamily: FontFamily.headingBold,
    fontSize: 15,
  },
  sectionTitle: {
    color: Colors.textMain,
    fontFamily: FontFamily.headingBold,
    fontSize: 18,
    marginBottom: Spacing.sm,
  },
  description: {
    color: Colors.textMain,
    fontFamily: FontFamily.body,
    fontSize: 14.5,
    lineHeight: 23,
    opacity: 0.85,
  },
  scanCta: {
    marginTop: Spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: Radius.pill,
    ...Shadow.soft,
  },
  scanCtaText: { color: "#fff", fontFamily: FontFamily.headingBold, fontSize: 15 },
});
