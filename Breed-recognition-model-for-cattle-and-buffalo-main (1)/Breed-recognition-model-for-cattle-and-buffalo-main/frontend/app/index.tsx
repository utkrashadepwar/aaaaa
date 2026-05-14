import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  TouchableOpacity,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors, FontFamily, Radius, Spacing, Shadow } from "../constants/theme";

const { width, height } = Dimensions.get("window");

export default function Welcome() {
  const router = useRouter();

  return (
    <View style={styles.container} testID="welcome-screen">
      <ImageBackground
        source={{
          uri: "https://images.pexels.com/photos/19878025/pexels-photo-19878025.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=1200&w=800",
        }}
        style={styles.bg}
        resizeMode="cover"
      >
        <LinearGradient
          colors={[
            "rgba(17, 51, 41, 0.55)",
            "rgba(17, 51, 41, 0.85)",
            "rgba(17, 51, 41, 0.97)",
          ]}
          style={styles.overlay}
        >
          <View style={styles.topSection}>
            <View style={styles.logoPill} testID="welcome-logo">
              <View style={styles.logoIcon}>
                <Ionicons name="paw" size={18} color={Colors.primaryDark} />
              </View>
              <Text style={styles.logoText}>PASHU AI</Text>
            </View>
          </View>

          <View style={styles.middleSection}>
            <Text style={styles.tagline}>Indigenous Breed Intelligence</Text>
            <Text style={styles.title} testID="welcome-title">
              Identify Indian{"\n"}Cattle & Buffalo{"\n"}
              <Text style={styles.titleAccent}>in seconds.</Text>
            </Text>
            <Text style={styles.subtitle}>
              Snap a photo. Our on-device AI recognises 50+ indigenous breeds with
              confidence scores backed by EfficientNet.
            </Text>
          </View>

          <View style={styles.bottomSection}>
            <View style={styles.featureRow}>
              <FeatureChip icon="flash" label="Instant AI" />
              <FeatureChip icon="leaf" label="50+ Breeds" />
              <FeatureChip icon="shield-checkmark" label="Verified Data" />
            </View>

            <TouchableOpacity
              style={styles.ctaButton}
              onPress={() => router.replace("/(tabs)/scan")}
              testID="welcome-start-button"
              activeOpacity={0.85}
            >
              <Text style={styles.ctaText}>Start Scanning</Text>
              <View style={styles.ctaArrow}>
                <Ionicons name="arrow-forward" size={18} color={Colors.primaryDark} />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => router.replace("/(tabs)/directory")}
              testID="welcome-browse-button"
            >
              <Text style={styles.secondaryText}>Browse Breed Directory</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </ImageBackground>
    </View>
  );
}

function FeatureChip({ icon, label }: { icon: any; label: string }) {
  return (
    <View style={styles.chip}>
      <Ionicons name={icon} size={14} color={Colors.primaryLight} />
      <Text style={styles.chipText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.primaryDark },
  bg: { width, height, flex: 1 },
  overlay: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xxl + 16,
    paddingBottom: Spacing.xl,
    justifyContent: "space-between",
  },
  topSection: { alignItems: "flex-start" },
  logoPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  logoIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  logoText: {
    color: "#fff",
    fontFamily: FontFamily.headingBold,
    fontSize: 13,
    letterSpacing: 2,
    marginRight: 4,
  },
  middleSection: { marginTop: Spacing.xl },
  tagline: {
    color: Colors.secondary,
    fontFamily: FontFamily.bodyBold,
    fontSize: 13,
    letterSpacing: 2.5,
    textTransform: "uppercase",
    marginBottom: Spacing.md,
  },
  title: {
    color: "#fff",
    fontFamily: FontFamily.headingBold,
    fontSize: 44,
    lineHeight: 50,
    letterSpacing: -1,
  },
  titleAccent: { color: Colors.secondary, fontStyle: "italic" },
  subtitle: {
    color: "rgba(255,255,255,0.78)",
    fontFamily: FontFamily.body,
    fontSize: 15,
    lineHeight: 23,
    marginTop: Spacing.md,
    maxWidth: 340,
  },
  bottomSection: { gap: Spacing.md },
  featureRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
    flexWrap: "wrap",
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  },
  chipText: {
    color: Colors.primaryLight,
    fontFamily: FontFamily.bodyMedium,
    fontSize: 12,
  },
  ctaButton: {
    flexDirection: "row",
    backgroundColor: "#fff",
    paddingVertical: 18,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.pill,
    alignItems: "center",
    justifyContent: "space-between",
    ...Shadow.medium,
  },
  ctaText: {
    color: Colors.primaryDark,
    fontFamily: FontFamily.headingBold,
    fontSize: 17,
    letterSpacing: 0.3,
  },
  ctaArrow: {
    backgroundColor: Colors.primaryLight,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButton: { alignItems: "center", paddingVertical: 10 },
  secondaryText: {
    color: "rgba(255,255,255,0.85)",
    fontFamily: FontFamily.bodyMedium,
    fontSize: 14,
    textDecorationLine: "underline",
  },
});
