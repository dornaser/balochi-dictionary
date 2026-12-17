import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  I18nManager,
  SafeAreaView,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import type { SearchEngine, Direction, SearchResult } from "@balochi/shared";
import { loadEngine } from "./src/db";
import { getEngine } from "./src/db";

const TABS: { key: Direction; label: string }[] = [
  { key: "fa-bal", label: "فارسی ← بلوچی" },
  { key: "en-bal", label: "English ← Balochi" },
  { key: "bal", label: "بلوچی ← فارسی/English" },
];

export default function App() {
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

  if (error)
    return (
      <View style={s.center}>
        <Text>{error}</Text>
      </View>
    );
  if (!engine)
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" />
      </View>
    );

  return (
    <SafeAreaView style={s.container}>
      <StatusBar style="auto" />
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

      <TextInput
        style={s.input}
        value={query}
        onChangeText={setQuery}
        placeholder="جست‌وجو..."
        autoCorrect={false}
        autoCapitalize="none"
      />

      <FlatList
        data={results}
        keyExtractor={(r) => String(r.entry.id)}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          query ? <Text style={s.empty}>نتیجه‌ای پیدا نشد</Text> : undefined
        }
        renderItem={({ item }) => (
          <View style={s.card}>
            <Text style={s.balochi}>{item.entry.balochi}</Text>
            {item.entry.pos ? (
              <Text style={s.pos}>{item.entry.pos}</Text>
            ) : null}
            {item.entry.fa.length > 0 && (
              <Text style={s.line}>فارسی: {item.entry.fa.join("، ")}</Text>
            )}
            {item.entry.en.length > 0 && (
              <Text style={s.line}>English: {item.entry.en.join(", ")}</Text>
            )}
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", paddingTop: 40 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  tabs: { flexDirection: "row", paddingHorizontal: 8, gap: 6 },
  tab: {
    flex: 1,
    padding: 8,
    borderRadius: 8,
    backgroundColor: "#eee",
    alignItems: "center",
  },
  tabActive: { backgroundColor: "#1a73e8" },
  tabText: { fontSize: 12, color: "#333" },
  tabTextActive: { color: "#fff" },
  input: {
    margin: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    fontSize: 18,
    textAlign: "right",
  },
  empty: { textAlign: "center", marginTop: 24, color: "#888" },
  card: {
    marginHorizontal: 12,
    marginBottom: 8,
    padding: 12,
    borderRadius: 8,
    backgroundColor: "#f6f8fa",
  },
  balochi: { fontSize: 22, fontWeight: "bold", textAlign: "right" },
  pos: { fontSize: 12, color: "#888", textAlign: "right" },
  line: { fontSize: 15, marginTop: 4, textAlign: "right" },
});
