import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Keyboard,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import {
  useFonts,
  Vazirmatn_400Regular,
  Vazirmatn_700Bold,
} from "@expo-google-fonts/vazirmatn";
import type { SearchEngine, Direction, SearchResult } from "@balochi/shared";
import { getEngine } from "./src/db";

const TABS: { key: Direction; label: string; placeholder: string }[] = [
  {
    key: "fa-bal",
    label: "فارسی ← بلوچی",
    placeholder: "کلمه‌ی فارسی را بنویسید",
  },
  {
    key: "en-bal",
    label: "English ← بلوچی",
    placeholder: "Type an English word",
  },
  {
    key: "bal",
    label: "بلوچی ← فارسی/EN",
    placeholder: "کلمه‌ی بلوچی را بنویسید",
  },
];

const C = {
  bg: "#F5F7FA",
  card: "#FFFFFF",
  primary: "#0F766E",
  primarySoft: "#CCFBF1",
  text: "#1F2937",
  muted: "#6B7280",
  border: "#E5E7EB",
};

export default function App() {
  const [fontsLoaded] = useFonts({
    Vazirmatn_400Regular,
    Vazirmatn_700Bold,
  });
  const [engine, setEngine] = useState<SearchEngine | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dir, setDir] = useState<Direction>("fa-bal");
  const [query, setQuery] = useState("");

  useEffect(() => {
    getEngine()
      .then(setEngine)
      .catch((e) => setError(String(e)));
  }, []);

  const results: SearchResult[] = useMemo(
    () => (engine ? engine.search(query, dir, 30) : []),
    [engine, query, dir],
  );

  if (error) {
    return (
      <View style={s.center}>
        <Text>{error}</Text>
      </View>
    );
  }
  if (!engine || !fontsLoaded) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={C.primary} />
      </View>
    );
  }

  const tab = TABS.find((t) => t.key === dir)!;
  const inputAlign = dir === "en-bal" ? "left" : "right";

  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.container}>
        <StatusBar style="dark" />

        <Text style={s.title}>واژه‌نامه‌ی بلوچی</Text>

        <View style={s.tabs}>
          {TABS.map((t) => (
            <TouchableOpacity
              key={t.key}
              style={[s.tab, dir === t.key && s.tabActive]}
              onPress={() => setDir(t.key)}
            >
              <Text style={[s.tabText, dir === t.key && s.tabTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={s.inputWrap}>
          <TextInput
            style={[s.input, { textAlign: inputAlign }]}
            value={query}
            onChangeText={setQuery}
            placeholder={tab.placeholder}
            placeholderTextColor={C.muted}
            autoCorrect={false}
            autoCapitalize="none"
          />
          {query.length > 0 && (
            <TouchableOpacity
              style={s.clear}
              onPress={() => {
                setQuery("");
                Keyboard.dismiss();
              }}
            >
              <Text style={s.clearText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        <FlatList
          data={results}
          keyExtractor={(r) => String(r.entry.id)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 24 }}
          ListEmptyComponent={
            query ? <Text style={s.empty}>نتیجه‌ای پیدا نشد</Text> : undefined
          }
          renderItem={({ item }) => (
            <View style={s.card}>
              <View style={s.cardHead}>
                <Text style={s.balochi}>{item.entry.balochi}</Text>
                {item.entry.pos ? (
                  <Text style={s.pos}>{item.entry.pos}</Text>
                ) : null}
              </View>

              {item.rank === 3 && <Text style={s.similar}>نتیجه‌ی مشابه</Text>}

              {item.entry.fa.length > 0 && (
                <View style={s.row}>
                  <Text style={s.label}>فارسی</Text>
                  <Text style={s.value}>{item.entry.fa.join("، ")}</Text>
                </View>
              )}
              {item.entry.en.length > 0 && (
                <View style={s.row}>
                  <Text style={s.label}>EN</Text>
                  <Text style={[s.value, s.ltr]}>
                    {item.entry.en.join(", ")}
                  </Text>
                </View>
              )}
              {item.entry.note ? (
                <Text style={s.note}>{item.entry.note}</Text>
              ) : null}
            </View>
          )}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const F = { regular: "Vazirmatn_400Regular", bold: "Vazirmatn_700Bold" };

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  title: {
    fontFamily: F.bold,
    fontSize: 22,
    color: C.primary,
    textAlign: "center",
    marginTop: 12,
    marginBottom: 8,
  },
  tabs: { flexDirection: "row-reverse", paddingHorizontal: 12, gap: 6 },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
  },
  tabActive: { backgroundColor: C.primary, borderColor: C.primary },
  tabText: { fontFamily: F.regular, fontSize: 12, color: C.text },
  tabTextActive: { color: "#fff", fontFamily: F.bold },
  inputWrap: { margin: 12, justifyContent: "center" },
  input: {
    fontFamily: F.regular,
    backgroundColor: C.card,
    paddingVertical: 12,
    paddingHorizontal: 40,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    fontSize: 18,
    color: C.text,
  },
  clear: { position: "absolute", left: 12, padding: 6 },
  clearText: { fontSize: 16, color: C.muted },
  empty: {
    fontFamily: F.regular,
    textAlign: "center",
    marginTop: 24,
    color: C.muted,
    fontSize: 16,
  },
  card: {
    marginHorizontal: 12,
    marginBottom: 10,
    padding: 14,
    borderRadius: 12,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
  },
  cardHead: {
    flexDirection: "row-reverse",
    alignItems: "baseline",
    gap: 8,
  },
  balochi: {
    fontFamily: F.bold,
    fontSize: 26,
    color: C.text,
    writingDirection: "rtl",
  },
  pos: {
    fontFamily: F.regular,
    fontSize: 12,
    color: C.primary,
    backgroundColor: C.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: "hidden",
  },
  similar: {
    fontFamily: F.regular,
    fontSize: 12,
    color: C.muted,
    textAlign: "right",
    marginTop: 2,
  },
  row: {
    flexDirection: "row-reverse",
    gap: 8,
    marginTop: 8,
    alignItems: "baseline",
  },
  label: {
    fontFamily: F.bold,
    fontSize: 12,
    color: C.muted,
    minWidth: 36,
    textAlign: "right",
  },
  value: {
    flex: 1,
    fontFamily: F.regular,
    fontSize: 17,
    color: C.text,
    textAlign: "right",
    writingDirection: "rtl",
  },
  ltr: { textAlign: "left", writingDirection: "ltr" },
  note: {
    fontFamily: F.regular,
    fontSize: 13,
    color: C.muted,
    textAlign: "right",
    marginTop: 8,
  },
});
