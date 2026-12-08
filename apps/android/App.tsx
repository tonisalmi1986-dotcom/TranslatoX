import AsyncStorage from "@react-native-async-storage/async-storage";
import { isLanguageCode, LANGUAGES, type LanguageCode } from "@translatox/shared";
import * as Speech from "expo-speech";
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from "expo-speech-recognition";
import { useEffect, useRef, useState } from "react";
import ConversationWorkspace from "./ConversationWorkspace";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

type SavedPhrase = {
  id: string;
  original: string;
  translation: string;
  sourceLanguage: LanguageCode;
  targetLanguage: LanguageCode;
};

type Tab = "translate" | "phrases" | "about" | "listen";

const HISTORY_KEY = "translatox-phrases-v1";
const API_BASE_URL = process.env.EXPO_PUBLIC_TRANSLATOX_API_URL?.replace(/\/+$/, "");

function language(code: LanguageCode) {
  return LANGUAGES.find((item) => item.code === code)!;
}

export default function App() {
  const [tab, setTab] = useState<Tab>("translate");
  const tabRef = useRef<Tab>(tab);
  const [sourceLanguage, setSourceLanguage] = useState<LanguageCode>("en");
  const [targetLanguage, setTargetLanguage] = useState<LanguageCode>("no");
  const [text, setText] = useState("");
  const [translation, setTranslation] = useState("");
  const [history, setHistory] = useState<SavedPhrase[]>([]);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const { width } = useWindowDimensions();
  const expandedLayout = width >= 600;

  useEffect(() => {
    AsyncStorage.getItem(HISTORY_KEY)
      .then((saved) => {
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          setHistory(Array.isArray(parsed) ? parsed.filter((phrase): phrase is SavedPhrase =>
            typeof phrase?.id === "string"
            && typeof phrase?.original === "string"
            && typeof phrase?.translation === "string"
            && isLanguageCode(phrase?.sourceLanguage)
            && isLanguageCode(phrase?.targetLanguage),
          ) : []);
        }
      })
      .catch(() => setNotice("Your phrase list couldn’t be loaded from this device."));
  }, []);

  useSpeechRecognitionEvent("start", () => {
    if (tabRef.current === "translate") setListening(true);
  });
  useSpeechRecognitionEvent("end", () => {
    if (tabRef.current === "translate") setListening(false);
  });
  useSpeechRecognitionEvent("result", (event) => {
    if (tabRef.current !== "translate") return;
    const spoken = event.results[0]?.transcript;
    if (spoken) {
      setText((current) => current ? `${current} ${spoken}` : spoken);
    }
  });
  useSpeechRecognitionEvent("error", (event) => {
    if (tabRef.current !== "translate") return;
    setListening(false);
    setError(event.error === "not-allowed"
      ? "Microphone permission was denied. Allow microphone access in Android Settings, then try again."
      : "Speech recognition couldn’t hear that phrase. Check your connection and try again.");
  });

  useEffect(() => {
    tabRef.current = tab;
    if (tab !== "translate" && listening) {
      ExpoSpeechRecognitionModule.stop();
      setListening(false);
    }
  }, [tab, listening]);

  async function startVoiceInput() {
    setError("");
    setNotice("");
    try {
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        setError("Microphone permission is needed for voice input. Allow it in Android Settings to continue.");
        return;
      }
      if (tabRef.current !== "translate") return;
      await ExpoSpeechRecognitionModule.start({
        lang: language(sourceLanguage).speechCode,
        interimResults: false,
        continuous: false,
      });
    } catch {
      setListening(false);
      setError("Voice input couldn’t start. Check microphone permission and try typing instead.");
    }
  }

  async function translate() {
    if (!text.trim()) {
      setError("Write or say a phrase to get started.");
      return;
    }
    if (!API_BASE_URL) {
      setError("Translation server isn’t configured. Set EXPO_PUBLIC_TRANSLATOX_API_URL in apps/android/.env and restart Expo.");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${API_BASE_URL}/api/translate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, sourceLanguage, targetLanguage }),
      });
      const result = await response.json() as { translation?: string; error?: string };
      if (!response.ok || !result.translation) {
        throw new Error(result.error ?? "Translation failed. Please try again.");
      }

      setTranslation(result.translation);
      const saved: SavedPhrase = {
        id: `${Date.now()}`,
        original: text.trim(),
        translation: result.translation,
        sourceLanguage,
        targetLanguage,
      };
      const next = [saved, ...history.filter((phrase) => phrase.original !== saved.original)].slice(0, 30);
      setHistory(next);
      try {
        await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next));
        setNotice("Translation added to your phrase list on this device.");
      } catch {
        setNotice("Translation ready, but Android couldn’t save your phrase list.");
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Translation failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function swapLanguages() {
    setSourceLanguage(targetLanguage);
    setTargetLanguage(sourceLanguage);
    setText(translation);
    setTranslation(text);
    setError("");
    setNotice("");
  }

  async function clearHistory() {
    try {
      await AsyncStorage.removeItem(HISTORY_KEY);
      setHistory([]);
      setNotice("Your phrase list was cleared from this device.");
    } catch {
      setError("The phrase list couldn’t be cleared. Please try again.");
    }
  }

  function loadPhrase(phrase: SavedPhrase) {
    setText(phrase.original);
    setTranslation(phrase.translation);
    setSourceLanguage(phrase.sourceLanguage);
    setTargetLanguage(phrase.targetLanguage);
    setTab("translate");
    setError("");
    setNotice("Phrase loaded from your list.");
  }

  function speakTranslation() {
    Speech.speak(translation, {
      language: language(targetLanguage).speechCode,
    });
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <StatusBar barStyle="dark-content" backgroundColor={palette.paper} />
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark}><View style={styles.brandLine} /><View style={styles.brandLine} /><View style={styles.brandLine} /></View>
            <Text style={styles.brand}>TranslatoX</Text>
          </View>
          <Text style={styles.topLanguage}>EN · NO · FI</Text>
        </View>

        <View style={[styles.mainLayout, expandedLayout && styles.mainLayoutExpanded]}>
        {expandedLayout && (
          <View style={styles.navigationRail} accessibilityRole="tablist">
            <TabButton label="Translate" selected={tab === "translate"} onPress={() => setTab("translate")} glyph="⇄" vertical />
            <TabButton label="Listen" selected={tab === "listen"} onPress={() => setTab("listen")} glyph="◉" vertical />
            <TabButton label="Phrases" selected={tab === "phrases"} onPress={() => setTab("phrases")} glyph="≡" vertical />
            <TabButton label="About" selected={tab === "about"} onPress={() => setTab("about")} glyph="i" vertical />
          </View>
        )}
        <ScrollView style={[styles.scroll, expandedLayout && styles.scrollExpanded]} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {tab === "translate" && (
            <>
              <Text style={styles.pageTitle}>Find the words.</Text>
              <Text style={styles.pageSubtitle}>Write or speak a phrase. Hear it in another language. Keep it close.</Text>
              <View style={styles.translatorSurface}>
                <View style={styles.languageRow}>
                  <LanguagePicker label="FROM" selected={sourceLanguage} otherSelected={targetLanguage} onSelect={setSourceLanguage} />
                  <Pressable style={[styles.swapButton, !translation && styles.buttonDisabled]} onPress={swapLanguages} disabled={!translation} accessibilityRole="button" accessibilityLabel="Swap languages" accessibilityState={{ disabled: !translation }}>
                    <Text style={styles.swapText}>⇄</Text>
                  </Pressable>
                  <LanguagePicker label="TO" selected={targetLanguage} otherSelected={sourceLanguage} onSelect={setTargetLanguage} />
                </View>
                <Text style={styles.fieldLabel}>YOUR PHRASE</Text>
                <TextInput
                  accessibilityLabel="Phrase to translate"
                  value={text}
                  onChangeText={(value) => setText(value.slice(0, 1500))}
                  multiline
                  maxLength={1500}
                  placeholder="Write the words you’re looking for…"
                  placeholderTextColor={palette.muted}
                  style={styles.phraseInput}
                  textAlignVertical="top"
                />
                <Text style={styles.characterCount}>{text.length} / 1500</Text>
                <View style={styles.actionRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={listening ? "Stop voice input" : "Speak a phrase"}
                    accessibilityState={{ selected: listening }}
                    onPress={listening ? () => ExpoSpeechRecognitionModule.stop() : startVoiceInput}
                    style={[styles.voiceButton, listening && styles.voiceButtonActive]}
                  >
                    <Text style={[styles.voiceText, listening && styles.voiceTextActive]}>{listening ? "■  Listening…" : "●  Speak a phrase"}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" onPress={translate} disabled={busy || !text.trim()} style={[styles.primaryButton, (busy || !text.trim()) && styles.buttonDisabled]}>
                    {busy ? <ActivityIndicator color={palette.white} /> : <Text style={styles.primaryButtonText}>Translate  →</Text>}
                  </Pressable>
                </View>
                {translation ? (
                  <View style={styles.resultSurface}>
                    <View style={styles.resultHeading}>
                      <Text style={styles.fieldLabel}>TRANSLATION · {language(targetLanguage).nativeName}</Text>
                      <Pressable accessibilityRole="button" onPress={speakTranslation} style={styles.listenButton}>
                        <Text style={styles.listenText}>)))  Listen</Text>
                      </Pressable>
                    </View>
                    <Text selectable style={styles.translationText}>{translation}</Text>
                  </View>
                ) : (
                  <View style={styles.emptyResult}>
                    <Text style={styles.emptyArrow}>↙</Text>
                    <Text style={styles.emptyText}>Your translation will arrive here.</Text>
                  </View>
                )}
              </View>
              {!!error && <Text accessibilityRole="alert" style={styles.errorMessage}>{error}</Text>}
              {!!notice && <Text accessibilityLiveRegion="polite" style={styles.noticeMessage}>{notice}</Text>}
              <Text style={styles.privacyNote}>Your phrase list stays on this device. Translation requests use the project’s secure server.</Text>
            </>
          )}

          {tab === "phrases" && (
            <>
              <Text style={styles.pageTitle}>Your phrase list.</Text>
              <Text style={styles.pageSubtitle}>Translations you’ve kept on this device.</Text>
              {history.length ? (
                <View style={styles.savedList}>
                  {history.map((phrase) => (
                    <Pressable key={phrase.id} accessibilityRole="button" onPress={() => loadPhrase(phrase)} style={styles.savedPhrase}>
                      <Text style={styles.savedLanguages}>{language(phrase.sourceLanguage).nativeName}  →  {language(phrase.targetLanguage).nativeName}</Text>
                      <Text style={styles.savedOriginal}>{phrase.original}</Text>
                      <Text style={styles.savedTranslation}>{phrase.translation}</Text>
                    </Pressable>
                  ))}
                  <Pressable accessibilityRole="button" onPress={clearHistory} style={styles.clearButton}>
                    <Text style={styles.clearText}>Clear phrase list</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.aboutPanel}>
                  <Text style={styles.emptyArrow}>EN → NO → FI</Text>
                  <Text style={styles.aboutText}>Your translations will collect here as you go.</Text>
                  <Pressable accessibilityRole="button" onPress={() => setTab("translate")} style={styles.primaryButton}>
                    <Text style={styles.primaryButtonText}>Translate a phrase  →</Text>
                  </Pressable>
                </View>
              )}
              {!!error && <Text accessibilityRole="alert" style={styles.errorMessage}>{error}</Text>}
              {!!notice && <Text accessibilityLiveRegion="polite" style={styles.noticeMessage}>{notice}</Text>}
            </>
          )}

          {tab === "listen" && <ConversationWorkspace apiBaseUrl={API_BASE_URL} />}

          {tab === "about" && (
            <>
              <Text style={styles.pageTitle}>Built together.</Text>
              <Text style={styles.pageSubtitle}>TranslatoX is an early-stage language companion for English, Norwegian, and Finnish.</Text>
              <View style={styles.aboutPanel}>
                <Text style={styles.aboutHeading}>Help shape what comes next.</Text>
                <Text style={styles.aboutText}>Translators, Android makers, accessibility advocates, and curious learners are welcome to share ideas with the project team.</Text>
                <Text style={styles.aboutHeading}>Your phrases stay yours.</Text>
                <Text style={styles.aboutText}>Saved phrases live in this app on your device. Translation text is sent to the project’s server and AI provider to produce a translation.</Text>
                <Text style={styles.aboutContact}>toni.salmi1986@gmail.com</Text>
              </View>
            </>
          )}
        </ScrollView>

        {!expandedLayout && <View style={styles.bottomBar} accessibilityRole="tablist">
          <TabButton label="Translate" selected={tab === "translate"} onPress={() => setTab("translate")} glyph="⇄" />
          <TabButton label="Listen" selected={tab === "listen"} onPress={() => setTab("listen")} glyph="◉" />
          <TabButton label="Phrases" selected={tab === "phrases"} onPress={() => setTab("phrases")} glyph="≡" />
          <TabButton label="About" selected={tab === "about"} onPress={() => setTab("about")} glyph="i" />
        </View>}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function LanguagePicker({
  label,
  selected,
  otherSelected,
  onSelect,
}: {
  label: string;
  selected: LanguageCode;
  otherSelected: LanguageCode;
  onSelect: (code: LanguageCode) => void;
}) {
  return (
    <View style={styles.languageField}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.languageChoices}>
        {LANGUAGES.map((item) => (
          <Pressable
            key={item.code}
            accessibilityRole="radio"
            accessibilityState={{ selected: selected === item.code, disabled: otherSelected === item.code }}
            disabled={otherSelected === item.code}
            onPress={() => onSelect(item.code)}
            style={[styles.languageChoice, selected === item.code && styles.languageChoiceSelected, otherSelected === item.code && styles.languageChoiceDisabled]}
          >
            <Text style={[styles.languageChoiceText, selected === item.code && styles.languageChoiceTextSelected]}>{item.nativeName}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function TabButton({ label, selected, onPress, glyph, vertical = false }: { label: string; selected: boolean; onPress: () => void; glyph: string; vertical?: boolean }) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.tabButton, vertical && styles.tabRailButton]}
    >
      <Text style={[styles.tabGlyph, selected && styles.tabSelected]}>{glyph}</Text>
      <Text style={[styles.tabLabel, selected && styles.tabSelected]}>{label}</Text>
    </Pressable>
  );
}

const palette = {
  ink: "#132849",
  blue: "#244E9B",
  lime: "#D7ED69",
  coral: "#FF765B",
  paper: "#F3F5EF",
  white: "#FFFEFA",
  muted: "#647286",
  rule: "#D7DCE0",
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.paper },
  topBar: { minHeight: 62, paddingHorizontal: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: palette.white },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  brandMark: { width: 25, height: 25, justifyContent: "center", gap: 2, transform: [{ rotate: "-28deg" }] },
  brandLine: { width: 19, height: 5, borderWidth: 1.5, borderRadius: 6, borderColor: palette.blue },
  brand: { color: palette.ink, fontSize: 17, fontWeight: "800", letterSpacing: -0.8 },
  topLanguage: { color: palette.muted, fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },
  scroll: { flex: 1 },
  mainLayout: { flex: 1 },
  mainLayoutExpanded: { flexDirection: "row" },
  scrollExpanded: { flex: 1 },
  navigationRail: { width: 94, alignItems: "center", gap: 8, paddingTop: 16, borderRightWidth: 1, borderColor: palette.rule, backgroundColor: palette.white },
  content: { width: "100%", maxWidth: 700, alignSelf: "center", paddingHorizontal: 20, paddingTop: 31, paddingBottom: 34 },
  pageTitle: { color: palette.ink, fontSize: 38, fontWeight: "800", letterSpacing: -1.7, lineHeight: 44 },
  pageSubtitle: { marginTop: 8, marginBottom: 22, color: "#56657A", fontSize: 14, lineHeight: 21 },
  translatorSurface: { borderTopWidth: 4, borderTopColor: palette.blue, backgroundColor: palette.white, padding: 17 },
  languageRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 17 },
  languageField: { flex: 1, minWidth: 0 },
  fieldLabel: { color: "#627186", fontSize: 9, fontWeight: "800", letterSpacing: 1.1 },
  languageChoices: { flexDirection: "row", gap: 4, marginTop: 7 },
  languageChoice: { minHeight: 48, flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 4, borderWidth: 1, borderColor: "#D0D8DE", backgroundColor: palette.white },
  languageChoiceSelected: { borderColor: palette.blue, backgroundColor: "#E5ECF5" },
  languageChoiceDisabled: { opacity: 0.55 },
  languageChoiceText: { color: "#596981", fontSize: 11, fontWeight: "600" },
  languageChoiceTextSelected: { color: palette.ink, fontWeight: "800" },
  swapButton: { width: 48, height: 48, alignItems: "center", justifyContent: "center", marginTop: 16, borderWidth: 1, borderColor: "#D0D8DE", backgroundColor: palette.paper },
  swapText: { color: palette.blue, fontSize: 21 },
  phraseInput: { minHeight: 118, marginTop: 10, padding: 0, color: palette.ink, fontSize: 17, lineHeight: 25 },
  characterCount: { alignSelf: "flex-end", marginTop: 3, color: palette.muted, fontSize: 10 },
  actionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 7, marginTop: 10 },
  voiceButton: { minHeight: 48, justifyContent: "center", paddingHorizontal: 7 },
  voiceButtonActive: { backgroundColor: "#FBE7E0" },
  voiceText: { color: palette.blue, fontSize: 12, fontWeight: "700" },
  voiceTextActive: { color: "#A13C2A" },
  primaryButton: { minHeight: 50, alignItems: "center", justifyContent: "center", paddingHorizontal: 17, backgroundColor: palette.blue },
  primaryButtonText: { color: palette.white, fontSize: 13, fontWeight: "800" },
  buttonDisabled: { opacity: 0.58 },
  emptyResult: { minHeight: 82, flexDirection: "row", alignItems: "center", gap: 15, marginTop: 15, paddingHorizontal: 13, backgroundColor: "#E7EDF5" },
  emptyArrow: { color: palette.coral, fontSize: 24, fontWeight: "700" },
  emptyText: { maxWidth: 220, color: "#647286", fontSize: 13, lineHeight: 19 },
  resultSurface: { marginTop: 15, padding: 14, backgroundColor: "#E7EDF5" },
  resultHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  listenButton: { minHeight: 48, justifyContent: "center", paddingHorizontal: 7 },
  listenText: { color: palette.blue, fontSize: 11, fontWeight: "700" },
  translationText: { marginTop: 8, color: palette.ink, fontSize: 23, fontWeight: "700", lineHeight: 29 },
  errorMessage: { marginTop: 12, color: "#A13C2A", fontSize: 12, lineHeight: 18 },
  noticeMessage: { marginTop: 12, color: "#316447", fontSize: 12, lineHeight: 18 },
  privacyNote: { marginTop: 12, color: "#657185", fontSize: 11, lineHeight: 16 },
  savedList: { gap: 1, marginTop: 6 },
  savedPhrase: { minHeight: 90, justifyContent: "center", paddingHorizontal: 13, paddingVertical: 13, borderBottomWidth: 1, borderColor: palette.rule, backgroundColor: palette.white },
  savedLanguages: { marginBottom: 6, color: "#617086", fontSize: 10, fontWeight: "700" },
  savedOriginal: { color: "#56657A", fontSize: 13, lineHeight: 19 },
  savedTranslation: { marginTop: 3, color: palette.ink, fontSize: 15, fontWeight: "700", lineHeight: 21 },
  clearButton: { minHeight: 48, alignSelf: "flex-start", justifyContent: "center", paddingHorizontal: 7 },
  clearText: { color: palette.blue, fontSize: 12, fontWeight: "700" },
  aboutPanel: { gap: 12, marginTop: 6, padding: 18, borderTopWidth: 4, borderTopColor: palette.coral, backgroundColor: palette.white },
  aboutHeading: { marginTop: 8, color: palette.ink, fontSize: 19, fontWeight: "800", letterSpacing: -0.4 },
  aboutText: { color: "#56657A", fontSize: 14, lineHeight: 22 },
  aboutContact: { marginTop: 7, color: palette.blue, fontSize: 13, fontWeight: "700" },
  bottomBar: { minHeight: 66, flexDirection: "row", justifyContent: "space-around", alignItems: "center", backgroundColor: palette.white, borderTopWidth: 1, borderColor: palette.rule },
  tabButton: { minWidth: 64, minHeight: 58, alignItems: "center", justifyContent: "center", gap: 2 },
  tabRailButton: { minWidth: 80, minHeight: 68, paddingHorizontal: 7 },
  tabGlyph: { color: "#69778B", fontSize: 20, lineHeight: 23 },
  tabLabel: { color: "#69778B", fontSize: 10, fontWeight: "600" },
  tabSelected: { color: palette.blue, fontWeight: "800" },
});
