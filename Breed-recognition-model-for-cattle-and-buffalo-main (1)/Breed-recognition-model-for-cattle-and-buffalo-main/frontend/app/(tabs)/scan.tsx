import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Colors, FontFamily, Radius, Spacing, Shadow } from "../../constants/theme";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL as string;

type Prediction = {
  class_index: number;
  label: string;
  confidence: number;
  breed_info: any | null;
};

type PredictResponse = {
  top_prediction: Prediction;
  predictions: Prediction[];
  is_recognized: boolean;
  confidence_level: "high" | "medium" | "low";
  top_margin: number;
};

export default function ScanScreen() {
  const router = useRouter();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PredictResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pickImage = async (fromCamera: boolean) => {
    try {
      setError(null);
      let perm;
      if (fromCamera) {
        perm = await ImagePicker.requestCameraPermissionsAsync();
      } else {
        perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      }
      if (!perm.granted) {
        Alert.alert(
          "Permission required",
          `Please grant ${fromCamera ? "camera" : "photo library"} permission to continue.`
        );
        return;
      }

      const pickerOptions: ImagePicker.ImagePickerOptions = {
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.9,
      };

      const res = fromCamera
        ? await ImagePicker.launchCameraAsync(pickerOptions)
        : await ImagePicker.launchImageLibraryAsync(pickerOptions);

      if (!res.canceled && res.assets && res.assets[0]) {
        const asset = res.assets[0];
        setImageUri(asset.uri);
        setResult(null);
        await runPrediction(asset.uri);
      }
    } catch (e: any) {
      setError(e?.message ?? "Failed to pick image");
    }
  };

  const runPrediction = async (uri: string) => {
    setLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      if (Platform.OS === "web") {
        const blob = await (await fetch(uri)).blob();
        formData.append("file", blob, "image.jpg");
      } else {
        formData.append("file", {
          uri,
          name: "image.jpg",
          type: "image/jpeg",
        } as any);
      }
      const res = await fetch(`${BACKEND_URL}/api/predict`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const data: PredictResponse = await res.json();
      setResult(data);
    } catch (e: any) {
      setError(e?.message ?? "Prediction failed");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setImageUri(null);
    setResult(null);
    setError(null);
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>AI RECOGNITION</Text>
            <Text style={styles.headerTitle} testID="scan-header-title">
              Identify a Breed
            </Text>
            <Text style={styles.headerSub}>
              Upload a clear side-view photo of cattle or buffalo
            </Text>
          </View>
          <View style={styles.avatarBadge}>
            <Ionicons name="paw" size={18} color={Colors.primaryDark} />
          </View>
        </View>

        {!imageUri && !result && (
          <EmptyUpload onCamera={() => pickImage(true)} onGallery={() => pickImage(false)} />
        )}

        {imageUri && (
          <View style={styles.previewCard}>
            <Image source={{ uri: imageUri }} style={styles.previewImage} />
            {loading && (
              <View style={styles.scanOverlay}>
                <ActivityIndicator size="large" color="#fff" />
                <Text style={styles.scanText}>Analyzing...</Text>
              </View>
            )}
            {result && result.is_recognized && (
              <View style={styles.confBadge}>
                <Ionicons name="checkmark-circle" size={14} color="#fff" />
                <Text style={styles.confBadgeText}>
                  {(result.top_prediction.confidence * 100).toFixed(1)}%
                </Text>
              </View>
            )}
            {result && !result.is_recognized && (
              <View style={[styles.confBadge, styles.confBadgeWarn]}>
                <Ionicons name="alert-circle" size={14} color="#fff" />
                <Text style={styles.confBadgeText}>Unrecognized</Text>
              </View>
            )}
          </View>
        )}

        {error && (
          <View style={styles.errorBox} testID="scan-error">
            <Ionicons name="alert-circle" size={18} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {result && !loading && !result.is_recognized && (
          <View style={styles.notRecognized} testID="scan-not-recognized">
            <View style={styles.notRecognizedIcon}>
              <Ionicons name="alert-circle" size={44} color={Colors.secondary} />
            </View>
            <Text style={styles.notRecognizedTitle}>Not a Cattle or Buffalo</Text>
            <Text style={styles.notRecognizedSub}>
              We couldn&apos;t confidently match this image to any Indian cattle or buffalo
              breed. Please try again with a clear side-view photo of an actual cow or buffalo.
            </Text>
            <View style={styles.confHintBox}>
              <Text style={styles.confHintLabel}>Top match confidence</Text>
              <Text style={styles.confHintValue}>
                {(result.top_prediction.confidence * 100).toFixed(1)}% — too low to be reliable
              </Text>
            </View>
            <TouchableOpacity style={styles.againBtn} onPress={reset} testID="scan-try-again-btn">
              <Ionicons name="refresh" size={18} color="#fff" />
              <Text style={styles.againText}>Try Another Photo</Text>
            </TouchableOpacity>
          </View>
        )}

        {result && !loading && result.is_recognized && (
          <View style={styles.resultSection} testID="scan-result">
            <Text style={styles.eyebrowDark}>TOP PREDICTION</Text>
            <Text style={styles.breedName}>{result.top_prediction.label}</Text>
            <ConfidenceBar value={result.top_prediction.confidence} />

            {result.top_prediction.breed_info && (
              <TouchableOpacity
                style={styles.breedCard}
                onPress={() =>
                  router.push(`/breed/${result.top_prediction.breed_info.id}`)
                }
                testID="scan-breed-detail-btn"
                activeOpacity={0.85}
              >
                <Image
                  source={{ uri: result.top_prediction.breed_info.image_url }}
                  style={styles.breedThumb}
                />
                <View style={{ flex: 1, marginLeft: Spacing.md }}>
                  <Text style={styles.breedCardType}>
                    {result.top_prediction.breed_info.type} ·{" "}
                    {result.top_prediction.breed_info.origin}
                  </Text>
                  <Text style={styles.breedCardTitle}>
                    View Breed Details
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={22} color={Colors.primary} />
              </TouchableOpacity>
            )}

            <Text style={[styles.eyebrowDark, { marginTop: Spacing.lg }]}>OTHER MATCHES</Text>
            <View style={styles.otherList}>
              {result.predictions.slice(1).map((p, idx) => (
                <View key={idx} style={styles.otherRow}>
                  <View style={styles.rankBadge}>
                    <Text style={styles.rankText}>{idx + 2}</Text>
                  </View>
                  <Text style={styles.otherLabel}>{p.label}</Text>
                  <Text style={styles.otherPct}>
                    {(p.confidence * 100).toFixed(1)}%
                  </Text>
                </View>
              ))}
            </View>

            <TouchableOpacity style={styles.againBtn} onPress={reset} testID="scan-again-btn">
              <Ionicons name="refresh" size={18} color="#fff" />
              <Text style={styles.againText}>Scan Another</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function EmptyUpload({
  onCamera,
  onGallery,
}: {
  onCamera: () => void;
  onGallery: () => void;
}) {
  return (
    <View>
      <View style={styles.uploadCard}>
        <View style={styles.uploadIconWrap}>
          <Ionicons name="cloud-upload-outline" size={42} color={Colors.primary} />
        </View>
        <Text style={styles.uploadTitle}>Choose a photo</Text>
        <Text style={styles.uploadHint}>
          Use a bright, clear side-view image for best accuracy
        </Text>
      </View>
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={[styles.actionBtn, styles.actionPrimary]}
          onPress={onCamera}
          testID="scan-camera-btn"
          activeOpacity={0.85}
        >
          <Ionicons name="camera" size={20} color="#fff" />
          <Text style={styles.actionPrimaryText}>Camera</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionBtn, styles.actionSecondary]}
          onPress={onGallery}
          testID="scan-gallery-btn"
          activeOpacity={0.85}
        >
          <Ionicons name="images" size={20} color={Colors.primary} />
          <Text style={styles.actionSecondaryText}>Gallery</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tipsCard}>
        <Text style={styles.tipsTitle}>📸 Photo Tips</Text>
        <Tip text="Good lighting, ideally daytime" />
        <Tip text="Capture full side profile of the animal" />
        <Tip text="Minimize background clutter" />
      </View>
    </View>
  );
}

function Tip({ text }: { text: string }) {
  return (
    <View style={styles.tipRow}>
      <View style={styles.tipDot} />
      <Text style={styles.tipText}>{text}</Text>
    </View>
  );
}

function ConfidenceBar({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const color =
    value > 0.7 ? Colors.success : value > 0.4 ? Colors.warning : Colors.secondary;
  return (
    <View style={{ marginTop: Spacing.sm }}>
      <View style={styles.confTrack}>
        <View
          style={[styles.confFill, { width: `${Math.max(6, pct)}%`, backgroundColor: color }]}
        />
      </View>
      <Text style={[styles.confPct, { color }]}>{pct}% confidence</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xxl },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  eyebrow: {
    color: Colors.secondary,
    fontFamily: FontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 2.5,
  },
  eyebrowDark: {
    color: Colors.textMuted,
    fontFamily: FontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 2.5,
    marginBottom: 6,
  },
  headerTitle: {
    color: Colors.textMain,
    fontFamily: FontFamily.headingBold,
    fontSize: 30,
    letterSpacing: -0.5,
    marginTop: 4,
  },
  headerSub: {
    color: Colors.textMuted,
    fontFamily: FontFamily.body,
    fontSize: 14,
    marginTop: 4,
  },
  avatarBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  uploadCard: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.lg,
    borderWidth: 2,
    borderColor: Colors.primary + "40",
    borderStyle: "dashed",
    paddingVertical: Spacing.xl + 8,
    paddingHorizontal: Spacing.lg,
    alignItems: "center",
  },
  uploadIconWrap: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
    ...Shadow.soft,
  },
  uploadTitle: {
    color: Colors.primaryDark,
    fontFamily: FontFamily.headingBold,
    fontSize: 20,
  },
  uploadHint: {
    color: Colors.textMuted,
    fontFamily: FontFamily.body,
    fontSize: 13,
    marginTop: 6,
    textAlign: "center",
  },
  actionRow: { flexDirection: "row", gap: Spacing.sm, marginTop: Spacing.md },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: Radius.pill,
  },
  actionPrimary: { backgroundColor: Colors.primary, ...Shadow.soft },
  actionPrimaryText: { color: "#fff", fontFamily: FontFamily.headingBold, fontSize: 15 },
  actionSecondary: {
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  actionSecondaryText: {
    color: Colors.primary,
    fontFamily: FontFamily.headingBold,
    fontSize: 15,
  },
  tipsCard: {
    marginTop: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tipsTitle: {
    fontFamily: FontFamily.headingBold,
    fontSize: 15,
    color: Colors.textMain,
    marginBottom: 8,
  },
  tipRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 },
  tipDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.secondary },
  tipText: { color: Colors.textMuted, fontFamily: FontFamily.body, fontSize: 13.5 },
  previewCard: {
    borderRadius: Radius.lg,
    overflow: "hidden",
    backgroundColor: Colors.surface,
    ...Shadow.medium,
    marginBottom: Spacing.md,
  },
  previewImage: { width: "100%", height: 280 },
  scanOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(17, 51, 41, 0.7)",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
  },
  scanText: { color: "#fff", fontFamily: FontFamily.headingBold, fontSize: 16, letterSpacing: 1 },
  confBadge: {
    position: "absolute",
    top: 14,
    right: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.success,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  confBadgeWarn: { backgroundColor: Colors.warning },
  confBadgeText: { color: "#fff", fontFamily: FontFamily.bodyBold, fontSize: 13 },
  notRecognized: {
    marginTop: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1.5,
    borderColor: Colors.secondary + "55",
    alignItems: "center",
  },
  notRecognizedIcon: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: Colors.secondaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  notRecognizedTitle: {
    color: Colors.textMain,
    fontFamily: FontFamily.headingBold,
    fontSize: 22,
    textAlign: "center",
  },
  notRecognizedSub: {
    color: Colors.textMuted,
    fontFamily: FontFamily.body,
    fontSize: 14,
    textAlign: "center",
    lineHeight: 21,
    marginTop: Spacing.sm,
  },
  confHintBox: {
    marginTop: Spacing.md,
    width: "100%",
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
  },
  confHintLabel: {
    color: Colors.textMuted,
    fontFamily: FontFamily.bodyMedium,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  confHintValue: {
    color: Colors.warning,
    fontFamily: FontFamily.bodyBold,
    fontSize: 13,
    marginTop: 4,
    textAlign: "center",
  },
  resultSection: { marginTop: Spacing.sm },
  breedName: {
    color: Colors.primaryDark,
    fontFamily: FontFamily.headingBold,
    fontSize: 32,
    letterSpacing: -0.5,
  },
  confTrack: {
    height: 10,
    backgroundColor: Colors.primaryLight,
    borderRadius: 5,
    overflow: "hidden",
  },
  confFill: { height: "100%", borderRadius: 5 },
  confPct: { fontFamily: FontFamily.bodyBold, fontSize: 13, marginTop: 6 },
  breedCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    paddingRight: Spacing.md,
    marginTop: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  breedThumb: { width: 64, height: 64, borderRadius: Radius.md },
  breedCardType: {
    color: Colors.textMuted,
    fontFamily: FontFamily.bodyMedium,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  breedCardTitle: {
    color: Colors.textMain,
    fontFamily: FontFamily.headingBold,
    fontSize: 15,
    marginTop: 2,
  },
  otherList: { marginTop: 6, gap: 8 },
  otherRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.sm,
  },
  rankText: {
    color: Colors.primaryDark,
    fontFamily: FontFamily.headingBold,
    fontSize: 12,
  },
  otherLabel: { flex: 1, color: Colors.textMain, fontFamily: FontFamily.bodyMedium, fontSize: 15 },
  otherPct: { color: Colors.textMuted, fontFamily: FontFamily.bodyBold, fontSize: 14 },
  againBtn: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.secondary,
    paddingVertical: 16,
    borderRadius: Radius.pill,
    marginTop: Spacing.lg,
  },
  againText: { color: "#fff", fontFamily: FontFamily.headingBold, fontSize: 15 },
  errorBox: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    backgroundColor: "#FEE2E2",
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginTop: Spacing.sm,
  },
  errorText: { color: Colors.error, fontFamily: FontFamily.bodyMedium, fontSize: 13, flex: 1 },
});
