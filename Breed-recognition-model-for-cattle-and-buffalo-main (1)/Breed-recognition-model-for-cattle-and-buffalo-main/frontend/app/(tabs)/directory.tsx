import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Colors, FontFamily, Radius, Spacing, Shadow } from "../../constants/theme";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL as string;

type Breed = {
  id: string;
  name: string;
  type: "Cattle" | "Buffalo";
  origin: string;
  milk_yield: string;
  purpose: string;
  image_url: string;
};

const FILTERS = ["All", "Cattle", "Buffalo"] as const;

export default function Directory() {
  const router = useRouter();
  const [breeds, setBreeds] = useState<Breed[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [search, setSearch] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(`${BACKEND_URL}/api/breeds`);
        const data = await r.json();
        setBreeds(data.breeds ?? []);
      } catch {
        setBreeds([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    let list = breeds;
    if (filter !== "All") list = list.filter((b) => b.type === filter);
    if (search.trim())
      list = list.filter(
        (b) =>
          b.name.toLowerCase().includes(search.toLowerCase()) ||
          b.origin.toLowerCase().includes(search.toLowerCase())
      );
    return list;
  }, [breeds, filter, search]);

  const stats = useMemo(() => {
    const cattle = breeds.filter((b) => b.type === "Cattle").length;
    const buffalo = breeds.filter((b) => b.type === "Buffalo").length;
    return { cattle, buffalo, total: breeds.length };
  }, [breeds]);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <View style={styles.header}>
              <Text style={styles.eyebrow}>KNOWLEDGE BASE</Text>
              <Text style={styles.title} testID="directory-title">
                Breed Directory
              </Text>
              <Text style={styles.sub}>
                {stats.total} indigenous breeds · {stats.cattle} cattle · {stats.buffalo} buffalo
              </Text>
            </View>

            <View style={styles.searchBox}>
              <Ionicons name="search" size={18} color={Colors.textMuted} />
              <TextInput
                placeholder="Search breed or origin..."
                placeholderTextColor={Colors.textMuted}
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                testID="directory-search"
              />
              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch("")}>
                  <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.filterRow}>
              {FILTERS.map((f) => (
                <TouchableOpacity
                  key={f}
                  style={[styles.filterPill, filter === f && styles.filterPillActive]}
                  onPress={() => setFilter(f)}
                  testID={`filter-${f.toLowerCase()}`}
                >
                  <Text
                    style={[
                      styles.filterText,
                      filter === f && styles.filterTextActive,
                    ]}
                  >
                    {f}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {loading && (
              <View style={{ paddingVertical: Spacing.xl }}>
                <ActivityIndicator size="large" color={Colors.primary} />
              </View>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push(`/breed/${item.id}`)}
            activeOpacity={0.8}
            testID={`breed-card-${item.id}`}
          >
            <Image source={{ uri: item.image_url }} style={styles.cardImage} />
            <View style={styles.cardBody}>
              <View style={styles.cardTopRow}>
                <View
                  style={[
                    styles.typePill,
                    item.type === "Buffalo" ? styles.typeBuffalo : styles.typeCattle,
                  ]}
                >
                  <Text style={styles.typePillText}>{item.type}</Text>
                </View>
              </View>
              <Text style={styles.cardTitle}>{item.name}</Text>
              <View style={styles.cardMeta}>
                <Ionicons name="location" size={12} color={Colors.textMuted} />
                <Text style={styles.cardMetaText}>{item.origin}</Text>
              </View>
              <View style={styles.cardMeta}>
                <Ionicons name="water" size={12} color={Colors.textMuted} />
                <Text style={styles.cardMetaText}>{item.milk_yield}</Text>
              </View>
            </View>
            <View style={styles.chevron}>
              <Ionicons name="chevron-forward" size={18} color={Colors.primary} />
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <Ionicons name="search-outline" size={40} color={Colors.textMuted} />
              <Text style={styles.emptyText}>No breeds found</Text>
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  list: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xxl },
  header: { marginTop: Spacing.md, marginBottom: Spacing.md },
  eyebrow: {
    color: Colors.secondary,
    fontFamily: FontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 2.5,
  },
  title: {
    color: Colors.textMain,
    fontFamily: FontFamily.headingBold,
    fontSize: 30,
    letterSpacing: -0.5,
    marginTop: 4,
  },
  sub: {
    color: Colors.textMuted,
    fontFamily: FontFamily.body,
    fontSize: 13.5,
    marginTop: 4,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    backgroundColor: Colors.surface,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
  },
  searchInput: {
    flex: 1,
    color: Colors.textMain,
    fontFamily: FontFamily.body,
    fontSize: 14,
    padding: 0,
  },
  filterRow: { flexDirection: "row", gap: 8, marginBottom: Spacing.md },
  filterPill: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterPillActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { color: Colors.textMuted, fontFamily: FontFamily.bodyMedium, fontSize: 13 },
  filterTextActive: { color: "#fff", fontFamily: FontFamily.headingBold },
  card: {
    flexDirection: "row",
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
  },
  cardImage: { width: 86, height: 86, borderRadius: Radius.md },
  cardBody: { flex: 1, marginLeft: Spacing.md, gap: 4 },
  cardTopRow: { flexDirection: "row" },
  typePill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: Radius.pill },
  typeCattle: { backgroundColor: Colors.primaryLight },
  typeBuffalo: { backgroundColor: Colors.secondaryLight },
  typePillText: {
    color: Colors.primaryDark,
    fontFamily: FontFamily.bodyBold,
    fontSize: 10,
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  cardTitle: {
    color: Colors.textMain,
    fontFamily: FontFamily.headingBold,
    fontSize: 17,
    letterSpacing: -0.2,
  },
  cardMeta: { flexDirection: "row", alignItems: "center", gap: 5 },
  cardMetaText: { color: Colors.textMuted, fontFamily: FontFamily.body, fontSize: 12 },
  chevron: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  empty: { alignItems: "center", paddingVertical: Spacing.xxl, gap: Spacing.sm },
  emptyText: { color: Colors.textMuted, fontFamily: FontFamily.bodyMedium, fontSize: 14 },
});
