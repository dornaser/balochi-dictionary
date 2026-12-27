import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Image,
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
    label: "انگلیسی ← بلوچی",
    placeholder: "Type an English word",
  },
  {
    key: "bal",
    label: "بلوچی ← فارسی",
    placeholder: "کلمه‌ی بلوچی را بنویسید",
  },
];

const C = {
  bg: "#FBF6EF",
  card: "#FFFFFF",
  primary: "#8E1B2E",
  primaryDark: "#6E1323",
  accent: "#E9A23B",
  green: "#1F6F5C",
  soft: "#FBEBD0",
  text: "#2B2024",
  muted: "#8A7B7F",
  border: "#EFE4D8",
};

const LOGO = require("./assets/icon.png");
const SPLASH_MS = 1800;

const F = { regular: "Vazirmatn_400Regular", bold: "Vazirmatn_700Bold" };

/** نوار لوزی‌ها، الهام‌گرفته از سوزن‌دوزی بلوچی */
function Pattern() {
  const colors = [C.accent, "#FFFFFF", C.green, "#FFFFFF"];
  return (
    <View style={s.pattern}>
      {Array.from({ length: 48 }, (_, i) => (
        <View key={i} style={[s.diamond, { backgroundColor: colors[i % 4] }]} />
      ))}
    </View>
  );
}

function Splash({ fontsLoaded }: { fontsLoaded: boolean }) {
  return (
    <View style={s.splash}>
      <StatusBar style="light" />
      <Image source={LOGO} style={s.splashLogo} />
      {fontsLoaded && (
        <>
          <Text style={s.splashName}>ریشگ</Text>
          <Text style={s.splashLatin}>Rishag</Text>
          <Text style={s.splashSub}>واژه‌نامه‌ی بلوچی</Text>
        </>
      )}
      <ActivityIndicator color={C.accent} style={s.splashSpinner} />
    </View>
  );
}

function ResultCard({ item }: { item: SearchResult }) {
  const { entry, rank } = item;
  return (
    <View style={s.card}>
      <View style={s.cardHead}>
        <Text style={s.balochi}>{entry.balochi}</Text>
        {entry.pos ? <Text style={s.pos}>{entry.pos}</Text> : null}
        <View style={s.spacer} />
        {rank === 3 && <Text style={s.similar}>مشابه</Text>}
      </View>

      <View style={s.divider} />

      {entry.fa.length > 0 && (
        <View style={s.row}>
          <Text style={[s.badge, s.badgeFa]}>فا</Text>
          <Text style={s.value}>{entry.fa.join("، ")}</Text>
        </View>
      )}
      {entry.en.length > 0 && (
        <View style={s.row}>
          <Text style={[s.badge, s.badgeEn]}>EN</Text>
          <Text style={[s.value, s.ltr]}>{entry.en.join(", ")}</Text>
        </View>
      )}
      {entry.note ? <Text style={s.note}>{entry.note}</Text> : null}
    </View>
  );
}

function Message({ title, hint }: { title: string; hint: string }) {
  return (
    <View style={s.message}>
      <View style={s.emblem}>
        <View style={s.emblemInner} />
      </View>
      <Text style={s.messageTitle}>{title}</Text>
      <Text style={s.messageHint}>{hint}</Text>
    </View>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({ Vazirmatn_400Regular, Vazirmatn_700Bold });
  const [engine, setEngine] = useState<SearchEngine | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dir, setDir] = useState<Direction>("fa-bal");
  const [query, setQuery] = useState("");

  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSplashDone(true), SPLASH_MS);
    return () => clearTimeout(timer);
  }, []);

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
  if (!engine || !fontsLoaded || !splashDone) {
    return <Splash fontsLoaded={fontsLoaded} />;
  }

  const tab = TABS.find((t) => t.key === dir)!;
  const isEnglish = dir === "en-bal";

  return (
    <SafeAreaProvider>
      <View style={s.screen}>
        <StatusBar style="light" />

        <SafeAreaView edges={["top"]} style={s.header}>
          <View style={s.brand}>
            <Image source={LOGO} style={s.logo} />
            <View>
              <Text style={s.title}>ریشگ</Text>
              <Text style={s.subtitle}>واژه‌نامه‌ی بلوچی</Text>
            </View>
          </View>

          <View style={s.search}>
            <View style={s.icon}>
              <View style={s.iconRing} />
              <View style={s.iconHandle} />
            </View>
            <TextInput
              style={[s.input, { textAlign: isEnglish ? "left" : "right" }]}
              value={query}
              onChangeText={setQuery}
              placeholder={tab.placeholder}
              placeholderTextColor={C.muted}
              selectionColor={C.accent}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
            />
            {query.length > 0 && (
              <Pressable
                style={s.clear}
                hitSlop={8}
                accessibilityLabel="پاک کردن"
                onPress={() => {
                  setQuery("");
                  Keyboard.dismiss();
                }}
              >
                <Text style={s.clearText}>✕</Text>
              </Pressable>
            )}
          </View>
        </SafeAreaView>
        <Pattern />

        <View style={s.tabs}>
          {TABS.map((t) => {
            const active = dir === t.key;
            return (
              <Pressable
                key={t.key}
                style={[s.tab, active && s.tabActive]}
                onPress={() => setDir(t.key)}
              >
                <Text style={[s.tabText, active && s.tabTextActive]}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <FlatList
          data={results}
          keyExtractor={(r) => String(r.entry.id)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.list}
          ListHeaderComponent={
            results.length > 0 ? (
              <Text style={s.count}>
                {results.length.toLocaleString("fa-IR")} نتیجه
              </Text>
            ) : undefined
          }
          ListEmptyComponent={
            query ? (
              <Message
                title="نتیجه‌ای پیدا نشد"
                hint="املای دیگری را امتحان کنید"
              />
            ) : (
              <Message
                title="کلمه‌ای را جست‌وجو کنید"
                hint="بدون نیاز به اینترنت"
              />
            )
          }
          renderItem={({ item }) => <ResultCard item={item} />}
        />
      </View>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.bg,
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.bg,
  },

  header: {
    backgroundColor: C.primary,
    paddingHorizontal: 16,
    paddingBottom: 18,
  },
  brand: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    marginTop: 12,
    marginBottom: 14,
  },
  logo: {
    width: 52,
    height: 52,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: C.accent,
  },
  title: {
    fontFamily: F.bold,
    fontSize: 24,
    lineHeight: 36,
    color: "#fff",
    textAlign: "right",
  },
  subtitle: {
    fontFamily: F.regular,
    fontSize: 12,
    color: C.soft,
    textAlign: "right",
  },

  splash: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.primary,
  },
  splashLogo: { width: 144, height: 144, borderRadius: 32, marginBottom: 20 },
  splashName: {
    fontFamily: F.bold,
    fontSize: 40,
    lineHeight: 62,
    color: "#fff",
  },
  splashLatin: {
    fontFamily: F.regular,
    fontSize: 16,
    letterSpacing: 4,
    color: C.accent,
  },
  splashSub: {
    fontFamily: F.regular,
    fontSize: 14,
    color: C.soft,
    marginTop: 12,
  },
  splashSpinner: { marginTop: 32 },

  search: {
    flexDirection: "row-reverse",
    alignItems: "center",
    backgroundColor: C.card,
    borderRadius: 28,
    paddingHorizontal: 18,
    height: 56,
    elevation: 4,
  },
  input: {
    flex: 1,
    minWidth: 0,
    fontFamily: F.regular,
    fontSize: 18,
    color: C.text,
    paddingHorizontal: 12,
    paddingVertical: 0,
  },
  icon: { width: 20, height: 20 },
  iconRing: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: C.primary,
  },
  iconHandle: {
    position: "absolute",
    width: 8,
    height: 2,
    backgroundColor: C.primary,
    left: 10,
    top: 14,
    transform: [{ rotate: "45deg" }],
  },
  clear: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: C.border,
    alignItems: "center",
    justifyContent: "center",
  },
  clearText: { fontSize: 13, color: C.primaryDark },

  pattern: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 7,
    height: 16,
    overflow: "hidden",
    backgroundColor: C.primaryDark,
  },
  diamond: { width: 7, height: 7, transform: [{ rotate: "45deg" }] },

  tabs: {
    flexDirection: "row-reverse",
    margin: 12,
    padding: 4,
    borderRadius: 16,
    backgroundColor: C.border,
  },
  tab: { flex: 1, paddingVertical: 9, borderRadius: 12, alignItems: "center" },
  tabActive: { backgroundColor: C.card, elevation: 2 },
  tabText: { fontFamily: F.regular, fontSize: 12, color: C.muted },
  tabTextActive: { fontFamily: F.bold, color: C.primary },

  list: { paddingHorizontal: 12, paddingBottom: 32, flexGrow: 1 },
  count: {
    fontFamily: F.regular,
    fontSize: 12,
    color: C.muted,
    textAlign: "right",
    marginBottom: 8,
    marginRight: 4,
  },

  card: {
    marginBottom: 12,
    padding: 16,
    borderRadius: 18,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRightWidth: 5,
    borderRightColor: C.primary,
    elevation: 2,
  },
  cardHead: { flexDirection: "row-reverse", alignItems: "center", gap: 8 },
  spacer: { flex: 1 },
  balochi: {
    fontFamily: F.bold,
    fontSize: 28,
    lineHeight: 46,
    color: C.primaryDark,
    writingDirection: "rtl",
    flexShrink: 1,
  },
  pos: {
    fontFamily: F.regular,
    fontSize: 12,
    color: C.green,
    backgroundColor: "#E3F1EC",
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 10,
    overflow: "hidden",
  },
  similar: {
    fontFamily: F.regular,
    fontSize: 11,
    color: "#8A5A0A",
    backgroundColor: C.soft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: "hidden",
  },
  divider: {
    height: 1,
    backgroundColor: C.border,
    marginTop: 6,
    marginBottom: 2,
  },
  row: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
    marginTop: 8,
  },
  badge: {
    fontFamily: F.bold,
    fontSize: 11,
    width: 30,
    textAlign: "center",
    paddingVertical: 2,
    borderRadius: 8,
    overflow: "hidden",
  },
  badgeFa: { color: C.primary, backgroundColor: "#F8E5E8" },
  badgeEn: { color: C.green, backgroundColor: "#E3F1EC" },
  value: {
    flex: 1,
    fontFamily: F.regular,
    fontSize: 17,
    lineHeight: 28,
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
    marginTop: 10,
  },

  message: { flex: 1, alignItems: "center", paddingTop: 56 },
  emblem: {
    width: 56,
    height: 56,
    borderWidth: 3,
    borderColor: C.accent,
    transform: [{ rotate: "45deg" }],
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 28,
  },
  emblemInner: { width: 24, height: 24, backgroundColor: C.primary },
  messageTitle: { fontFamily: F.bold, fontSize: 17, color: C.text },
  messageHint: {
    fontFamily: F.regular,
    fontSize: 13,
    color: C.muted,
    marginTop: 4,
  },
});
