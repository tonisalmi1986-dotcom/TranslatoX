import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  LANGUAGES,
  formatConversationTranscript,
  type ConversationTranscriptTurn,
  type LanguageCode,
} from "@translatox/shared";
import * as Speech from "expo-speech";
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from "expo-speech-recognition";
import { useEffect, useRef, useState } from "react";
import {
  AppState,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { Voice } from "expo-speech";

type SourceLanguage = LanguageCode | "other";
type TranscriptLine = ConversationTranscriptTurn & { error?: string };
type Settings = {
  speaker: string;
  voiceIdentifier: string;
  speakTranslations: boolean;
};
type AudioPanel = "input" | "output" | null;
type MicrophonePermission = "unchecked" | "granted" | "denied";

const SETTINGS_KEY = "translatox-listen-settings-v1";
const DEFAULT_SETTINGS: Settings = {
  speaker: "Speaker 1",
  voiceIdentifier: "",
  speakTranslations: false,
};

function language(code: LanguageCode) {
  return LANGUAGES.find((item) => item.code === code)!;
}

function id() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function ConversationWorkspace({ apiBaseUrl }: { apiBaseUrl?: string }) {
  const [sourceLanguage, setSourceLanguage] = useState<SourceLanguage>("en");
  const [targetLanguage, setTargetLanguage] = useState<LanguageCode>("no");
  const [speaker, setSpeaker] = useState(DEFAULT_SETTINGS.speaker);
  const [voiceIdentifier, setVoiceIdentifier] = useState("");
  const [speakTranslations, setSpeakTranslations] = useState(false);
  const [voices, setVoices] = useState<Voice[]>([]);
  const [turns, setTurns] = useState<TranscriptLine[]>([]);
  const [interim, setInterim] = useState("");
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [audioPanel, setAudioPanel] = useState<AudioPanel>(null);
  const [microphonePermission, setMicrophonePermission] = useState<MicrophonePermission>("unchecked");
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const pendingCount = useRef(0);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(SETTINGS_KEY)
      .then((saved) => {
        if (!active || !saved) return;
        const value = JSON.parse(saved) as Partial<Settings>;
        if (typeof value.speaker === "string" && value.speaker.trim()) setSpeaker(value.speaker.slice(0, 60));
        if (typeof value.voiceIdentifier === "string") setVoiceIdentifier(value.voiceIdentifier);
        if (typeof value.speakTranslations === "boolean") setSpeakTranslations(value.speakTranslations);
      })
      .catch(() => {
        if (active) setError("Listening settings couldn’t be loaded from this device.");
      })
      .finally(() => {
        if (active) setSettingsLoaded(true);
      });

    Speech.getAvailableVoicesAsync()
      .then((available) => {
        if (active) setVoices(available);
      })
      .catch(() => {
        if (active) setNotice("System voice list isn’t available. Playback will use the Android default voice.");
      });

    const appState = AppState.addEventListener("change", (state) => {
      if (state !== "active") {
        ExpoSpeechRecognitionModule.stop();
        setListening(false);
        setInterim("");
        setNotice("Listening stopped because TranslatoX left the foreground.");
      }
    });

    return () => {
      active = false;
      appState.remove();
      ExpoSpeechRecognitionModule.stop();
      Speech.stop();
    };
  }, []);

  useEffect(() => {
    if (!settingsLoaded) return;
    AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify({
      speaker,
      voiceIdentifier,
      speakTranslations,
    })).catch(() => setError("Settings changed but couldn’t be saved on this device."));
  }, [settingsLoaded, speaker, voiceIdentifier, speakTranslations]);

  useSpeechRecognitionEvent("start", () => setListening(true));
  useSpeechRecognitionEvent("end", () => {
    setListening(false);
    setInterim("");
  });
  useSpeechRecognitionEvent("error", (event) => {
    setListening(false);
    setInterim("");
    setError(event.error === "not-allowed"
      ? "Microphone permission is blocked. Allow it in Android Settings, then start listening again."
      : "Speech recognition stopped unexpectedly. Check the microphone and restart listening.");
  });
  useSpeechRecognitionEvent("result", (event) => {
    const transcript = event.results[0]?.transcript?.trim();
    if (!transcript) return;
    if (!event.isFinal) {
      setInterim(transcript);
      return;
    }
    setInterim("");
    void addUtterance(transcript);
  });

  function updateTurn(turnId: string, update: Partial<TranscriptLine>) {
    setTurns((current) => current.map((turn) => turn.id === turnId ? { ...turn, ...update } : turn));
  }

  async function addUtterance(original: string) {
    const text = original.trim();
    if (!text) return;
    const supported = sourceLanguage !== "other" && sourceLanguage !== targetLanguage;
    const turnId = id();
    const turn: TranscriptLine = {
      id: turnId,
      speaker: speaker.trim() || "Speaker",
      sourceLanguage,
      targetLanguage: sourceLanguage === "other" ? undefined : targetLanguage,
      original: text,
      pending: supported,
    };
    setTurns((current) => [...current, turn]);

    if (!supported) {
      setNotice(sourceLanguage === "other"
        ? "Original saved in this session only. No translation request was sent."
        : "Choose a different target language to translate this turn.");
      return;
    }
    if (!apiBaseUrl) {
      updateTurn(turnId, { pending: false, error: "Translation server isn’t configured. The original transcript is still available." });
      return;
    }

    pendingCount.current += 1;
    try {
      const response = await fetch(`${apiBaseUrl}/api/translate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, sourceLanguage, targetLanguage }),
      });
      const result = await response.json() as { translation?: string; error?: string };
      if (!response.ok || !result.translation) throw new Error(result.error ?? "Translation failed.");
      updateTurn(turnId, { translation: result.translation, pending: false });
      if (speakTranslations) {
        speakTranslation(result.translation, targetLanguage);
      }
    } catch (requestError) {
      updateTurn(turnId, {
        pending: false,
        error: requestError instanceof Error ? requestError.message : "Translation failed. The original transcript is still available.",
      });
    } finally {
      pendingCount.current -= 1;
    }
  }

  async function startListening() {
    setError("");
    setNotice("");
    try {
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        setMicrophonePermission("denied");
        setError("Microphone permission is required for live transcription. Allow it in Android Settings to continue.");
        return;
      }
      setMicrophonePermission("granted");
      await ExpoSpeechRecognitionModule.start({
        lang: sourceLanguage === "other" ? Intl.DateTimeFormat().resolvedOptions().locale || "en-US" : language(sourceLanguage).speechCode,
        interimResults: true,
        continuous: true,
      });
    } catch {
      setListening(false);
      setError("Listening couldn’t start. Check microphone permission and try again.");
    }
  }

  function stopListening() {
    ExpoSpeechRecognitionModule.stop();
    setListening(false);
    setInterim("");
  }

  async function shareTranscript() {
    if (!turns.length) return;
    const transcript = formatConversationTranscript(turns, (code) => LANGUAGES.find((item) => item.code === code)?.nativeName ?? code);
    try {
      await Share.share({ title: "TranslatoX conversation transcript", message: transcript });
    } catch (shareError) {
      setError(shareError instanceof Error ? `Transcript could not be shared: ${shareError.message}` : "Transcript could not be shared.");
    }
  }

  function speakTurn(turn: TranscriptLine) {
    const target = LANGUAGES.find((item) => item.code === turn.targetLanguage);
    if (!turn.translation || !target) return;
    speakTranslation(turn.translation, target.code);
  }

  function speakTranslation(text: string, languageCode: LanguageCode) {
    Speech.stop();
    setSpeaking(false);
    Speech.speak(text, {
      language: language(languageCode).speechCode,
      voice: voiceIdentifier || undefined,
      onStart: () => setSpeaking(true),
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => {
        setSpeaking(false);
        setError("The Android system voice couldn’t play this translation.");
      },
    });
  }

  const availableVoices = voices.filter((voice) =>
    voice.language.toLowerCase().startsWith(language(targetLanguage).speechCode.slice(0, 2).toLowerCase()),
  );

  return (
    <View style={styles.container}>
      <View style={styles.heading}>
        <View style={styles.headingCopy}>
          <Text style={styles.title}>Live conversation</Text>
          <Text style={styles.subtitle}>Only listen while this screen is open and the control is active.</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={listening ? "Stop listening" : "Start listening"}
          accessibilityState={{ selected: listening }}
          onPress={listening ? stopListening : startListening}
          style={[styles.listenToggle, listening && styles.listenToggleActive]}
        >
          <Text style={[styles.listenToggleText, listening && styles.listenToggleTextActive]}>
            {listening ? "■  Stop" : "●  Start"}
          </Text>
        </Pressable>
      </View>

      <Text style={styles.privacyNote}>Android’s speech-recognition service processes microphone input; TranslatoX does not save raw audio. Supported turns are sent to the translation server. The transcript stays on this screen and clears when you leave it.</Text>

      <View style={styles.languageRow}>
        <View style={styles.languageField}>
          <Text style={styles.fieldLabel}>SPOKEN LANGUAGE</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.languageChoices}>
            {LANGUAGES.map((item) => (
              <Pressable key={item.code} disabled={listening} onPress={() => {
                setSourceLanguage(item.code);
                if (targetLanguage === item.code) setTargetLanguage(LANGUAGES.find((languageItem) => languageItem.code !== item.code)!.code);
              }} style={[styles.languageChoice, sourceLanguage === item.code && styles.languageChoiceActive]}>
                <Text style={[styles.languageChoiceText, sourceLanguage === item.code && styles.languageChoiceTextActive]}>{item.nativeName}</Text>
              </Pressable>
            ))}
            <Pressable disabled={listening} onPress={() => setSourceLanguage("other")} style={[styles.languageChoice, sourceLanguage === "other" && styles.languageChoiceActive]}>
              <Text style={[styles.languageChoiceText, sourceLanguage === "other" && styles.languageChoiceTextActive]}>Other</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>

      {sourceLanguage !== "other" && (
        <View style={styles.targetField}>
          <Text style={styles.fieldLabel}>TRANSLATE INTO</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.languageChoices}>
            {LANGUAGES.map((item) => (
              <Pressable key={item.code} disabled={listening || item.code === sourceLanguage} onPress={() => setTargetLanguage(item.code)} style={[styles.languageChoice, targetLanguage === item.code && styles.languageChoiceActive, item.code === sourceLanguage && styles.languageChoiceDisabled]}>
                <Text style={[styles.languageChoiceText, targetLanguage === item.code && styles.languageChoiceTextActive]}>{item.nativeName}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      <Text style={styles.fieldLabel}>SPEAKER NAME — YOU ASSIGN IT</Text>
      <TextInput value={speaker} onChangeText={setSpeaker} editable={!listening} maxLength={60} placeholder="Speaker 1" style={styles.textInput} />
      {listening && <Text style={styles.listeningStatus} accessibilityLiveRegion="polite">Listening now. Press Stop to turn off the microphone.</Text>}
      {!!interim && <Text style={styles.interim}>Hearing: {interim}</Text>}
      {!!error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
      {!!notice && <Text style={styles.notice} accessibilityLiveRegion="polite">{notice}</Text>}

      <View style={styles.sectionDivider} />
      <Text style={styles.sectionTitle}>Listening and voice settings</Text>

      <Text style={styles.fieldLabel}>AUDIO ROUTES — SYSTEM CONTROLLED</Text>
      <View style={styles.audioRouteRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Microphone details${listening ? ", listening active" : ""}`}
          accessibilityState={{ selected: listening }}
          onPress={() => setAudioPanel("input")}
          style={[styles.audioRouteButton, listening && styles.audioRouteButtonActive]}
        >
          <Text style={[styles.audioRouteIcon, listening && styles.audioRouteTextActive]}>◉</Text>
          <Text style={[styles.audioRouteText, listening && styles.audioRouteTextActive]}>Microphone</Text>
          <Text style={[styles.audioRouteStatus, listening && styles.audioRouteTextActive]}>{listening ? "ACTIVE" : "DETAILS"}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Speaker output details${speaking ? ", playback active" : ""}`}
          accessibilityState={{ selected: speaking }}
          onPress={() => setAudioPanel("output")}
          style={[styles.audioRouteButton, speaking && styles.audioRouteButtonActive]}
        >
          <Text style={[styles.audioRouteIcon, speaking && styles.audioRouteTextActive]}>{")))"}</Text>
          <Text style={[styles.audioRouteText, speaking && styles.audioRouteTextActive]}>Speaker</Text>
          <Text style={[styles.audioRouteStatus, speaking && styles.audioRouteTextActive]}>{speaking ? "ACTIVE" : "DETAILS"}</Text>
        </Pressable>
      </View>
      <Text style={styles.settingsNote}>Bluetooth, wired/AUX, and built-in routes are managed by Android. The app does not boost output beyond system limits.</Text>

      <Text style={styles.fieldLabel}>SYSTEM VOICE FOR TRANSLATED SPEECH</Text>
      <View style={styles.optionRow}>
        <Pressable accessibilityRole="radio" accessibilityState={{ selected: !voiceIdentifier }} onPress={() => setVoiceIdentifier("")} style={[styles.option, !voiceIdentifier && styles.optionSelected]}>
          <Text style={[styles.optionText, !voiceIdentifier && styles.optionTextSelected]}>Device default</Text>
        </Pressable>
        {availableVoices.slice(0, 5).map((voice) => (
          <Pressable key={voice.identifier} accessibilityRole="radio" accessibilityState={{ selected: voiceIdentifier === voice.identifier }} onPress={() => setVoiceIdentifier(voice.identifier)} style={[styles.option, voiceIdentifier === voice.identifier && styles.optionSelected]}>
            <Text style={[styles.optionText, voiceIdentifier === voice.identifier && styles.optionTextSelected]}>{voice.name}</Text>
          </Pressable>
        ))}
      </View>
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: speakTranslations }} onPress={() => setSpeakTranslations((current) => !current)} style={styles.checkboxRow}>
        <View style={[styles.checkbox, speakTranslations && styles.checkboxChecked]} />
        <Text style={styles.checkboxText}>Speak each translated turn aloud</Text>
      </Pressable>
      <Text style={styles.settingsNote}>Playback uses this system voice and the device’s current audio route. Trained voices, donations, and voice training aren’t connected; no voice samples are collected.</Text>

      <Modal
        visible={audioPanel !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setAudioPanel(null)}
      >
        <View style={styles.audioModalBackdrop}>
          <View style={styles.audioModal} accessibilityViewIsModal accessibilityLabel="Audio device details">
            <View style={styles.audioModalHeader}>
              <Text style={styles.audioModalTitle} accessibilityRole="header">
                {audioPanel === "input" ? "Microphone input" : "Speaker output"}
              </Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Close audio details" onPress={() => setAudioPanel(null)} style={styles.audioModalClose}>
                <Text style={styles.audioModalCloseText}>×</Text>
              </Pressable>
            </View>
            {audioPanel === "input" ? (
              <>
                <Text style={styles.audioModalText}>Android speech recognition uses the system-selected microphone. TranslatoX cannot select a specific input or read its name using the current API.</Text>
                <Text style={styles.audioModalSpec}>Microphone permission: {microphonePermission === "unchecked" ? "not checked yet" : microphonePermission}</Text>
                <Text style={styles.audioModalSpec}>Active input device name: unavailable to the app</Text>
                <Text style={styles.audioModalSpec}>Input device specifications: unavailable to the app</Text>
              </>
            ) : (
              <>
                <Text style={styles.audioModalText}>Android controls the active route, including Bluetooth, wired/AUX, and built-in speakers or headphones. Select an output in Android’s system media controls.</Text>
                <Text style={styles.audioModalSpec}>Active output route: unavailable to the app</Text>
                <Text style={styles.audioModalSpec}>System output volume: controlled by Android</Text>
                <Text style={styles.audioModalSpec}>App amplification: unavailable; no boost is applied</Text>
                {voices.find((voice) => voice.identifier === voiceIdentifier) ? (
                  <Text style={styles.audioModalSpec}>
                    Selected system voice: {voices.find((voice) => voice.identifier === voiceIdentifier)!.name} · {voices.find((voice) => voice.identifier === voiceIdentifier)!.language} · {voices.find((voice) => voice.identifier === voiceIdentifier)!.quality}
                  </Text>
                ) : (
                  <Text style={styles.audioModalSpec}>Selected system voice: Android default; details unavailable</Text>
                )}
              </>
            )}
            {speaking && audioPanel === "output" && (
              <Pressable accessibilityRole="button" onPress={() => { Speech.stop(); setSpeaking(false); }} style={styles.audioStopButton}>
                <Text style={styles.audioStopText}>Stop playback</Text>
              </Pressable>
            )}
          </View>
        </View>
      </Modal>

      <View style={styles.sectionDivider} />
      <View style={styles.transcriptHeading}>
        <View>
          <Text style={styles.sectionTitle}>Session transcript</Text>
          <Text style={styles.settingsNote}>Speaker labels are manual; voices are not identified.</Text>
        </View>
        {turns.length > 0 && <View style={styles.transcriptActions}>
          <Pressable accessibilityRole="button" onPress={() => void shareTranscript()} style={styles.transcriptAction}><Text style={styles.clearText}>Share</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => setTurns([])} style={styles.transcriptAction}><Text style={styles.clearText}>Clear</Text></Pressable>
        </View>}
      </View>
      {turns.length === 0 ? (
        <Text style={styles.emptyTranscript}>Original spoken phrases and available translations will appear here.</Text>
      ) : turns.map((turn) => (
        <View key={turn.id} style={styles.turn}>
          <View style={styles.turnMeta}>
            <Text style={styles.speakerName}>{turn.speaker}</Text>
            <Text style={styles.turnLanguage}>{turn.sourceLanguage === "other" ? "UNSUPPORTED / NOT TRANSLATED" : LANGUAGES.find((item) => item.code === turn.sourceLanguage)?.nativeName.toUpperCase()}</Text>
          </View>
          <Text selectable style={styles.originalText}>{turn.original}</Text>
          {turn.pending && <Text style={styles.statusText}>Translating…</Text>}
          {turn.translation && (
            <View style={styles.translationBlock}>
              <View style={styles.translationHeading}>
                <Text style={styles.turnLanguage}>{LANGUAGES.find((item) => item.code === turn.targetLanguage)?.nativeName.toUpperCase() ?? "TRANSLATION"}</Text>
                <Pressable accessibilityRole="button" onPress={() => speakTurn(turn)} style={styles.translationListen}>
                  <Text style={styles.translationListenText}>))) Listen</Text>
                </Pressable>
              </View>
              <Text selectable style={styles.translationText}>{turn.translation}</Text>
            </View>
          )}
          {turn.error && <Text style={styles.error}>{turn.error}</Text>}
          {turn.sourceLanguage === "other" && <Text style={styles.statusText}>Original only. No translation request was sent.</Text>}
        </View>
      ))}
    </View>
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
  container: { gap: 12, paddingBottom: 20 },
  heading: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
  headingCopy: { flex: 1 },
  title: { color: palette.ink, fontSize: 24, fontWeight: "800", letterSpacing: -0.8 },
  subtitle: { marginTop: 6, color: "#56657A", fontSize: 12, lineHeight: 18 },
  listenToggle: { minHeight: 48, justifyContent: "center", paddingHorizontal: 13, backgroundColor: palette.blue },
  listenToggleActive: { backgroundColor: "#A13C2A" },
  listenToggleText: { color: palette.white, fontSize: 12, fontWeight: "800" },
  listenToggleTextActive: { color: palette.white },
  privacyNote: { color: "#657185", fontSize: 10, lineHeight: 16 },
  languageRow: { marginTop: 4 },
  languageField: { minWidth: 0 },
  targetField: { marginTop: -4 },
  fieldLabel: { color: "#627186", fontSize: 9, fontWeight: "800", letterSpacing: 1.05 },
  languageChoices: { flexDirection: "row", gap: 5, marginTop: 7 },
  languageChoice: { minHeight: 44, justifyContent: "center", paddingHorizontal: 11, borderWidth: 1, borderColor: "#D0D8DE", backgroundColor: palette.white },
  languageChoiceActive: { borderColor: palette.blue, backgroundColor: "#E5ECF5" },
  languageChoiceDisabled: { opacity: 0.5 },
  languageChoiceText: { color: "#596981", fontSize: 11, fontWeight: "600" },
  languageChoiceTextActive: { color: palette.ink, fontWeight: "800" },
  textInput: { minHeight: 46, paddingHorizontal: 11, borderWidth: 1, borderColor: "#C9D0D5", color: palette.ink, backgroundColor: palette.white, fontSize: 13 },
  listeningStatus: { color: "#8E3024", fontSize: 11, fontWeight: "800" },
  interim: { color: "#53637A", fontSize: 12, lineHeight: 18 },
  error: { color: "#A13C2A", fontSize: 11, lineHeight: 16 },
  notice: { color: "#316447", fontSize: 11, lineHeight: 16 },
  sectionDivider: { height: 1, marginTop: 7, backgroundColor: palette.rule },
  sectionTitle: { color: palette.ink, fontSize: 17, fontWeight: "800", letterSpacing: -0.3 },
  optionRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  option: { minHeight: 42, justifyContent: "center", paddingHorizontal: 10, borderWidth: 1, borderColor: "#D0D8DE", backgroundColor: palette.white },
  optionSelected: { borderColor: palette.blue, backgroundColor: "#E5ECF5" },
  optionText: { color: "#596981", fontSize: 10, fontWeight: "600" },
  optionTextSelected: { color: palette.ink, fontWeight: "800" },
  settingsNote: { color: "#657185", fontSize: 10, lineHeight: 15 },
  audioRouteRow: { flexDirection: "row", gap: 8 },
  audioRouteButton: { minHeight: 54, flex: 1, flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 7, paddingHorizontal: 10, borderWidth: 1, borderColor: "#D0D8DE", backgroundColor: palette.white },
  audioRouteButtonActive: { borderColor: "#B84232", backgroundColor: "#FFF0EB" },
  audioRouteIcon: { color: palette.blue, fontSize: 14, fontWeight: "800" },
  audioRouteText: { color: palette.ink, fontSize: 10, fontWeight: "700" },
  audioRouteTextActive: { color: "#A13C2A" },
  audioRouteStatus: { width: "100%", marginLeft: 21, marginTop: -7, color: "#657185", fontSize: 8, fontWeight: "800", letterSpacing: 0.6 },
  audioModalBackdrop: { flex: 1, justifyContent: "center", alignItems: "center", padding: 18, backgroundColor: "rgba(12, 27, 48, 0.68)" },
  audioModal: { width: "100%", maxWidth: 520, gap: 12, padding: 18, borderWidth: 1, borderColor: palette.rule, backgroundColor: palette.white },
  audioModalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingBottom: 10, borderBottomWidth: 1, borderColor: palette.rule },
  audioModalTitle: { flex: 1, color: palette.ink, fontSize: 17, fontWeight: "800" },
  audioModalClose: { width: 44, height: 44, justifyContent: "center", alignItems: "center", borderWidth: 1, borderColor: palette.rule },
  audioModalCloseText: { color: palette.ink, fontSize: 25 },
  audioModalText: { color: "#59697C", fontSize: 12, lineHeight: 19 },
  audioModalSpec: { paddingVertical: 8, borderTopWidth: 1, borderColor: palette.rule, color: palette.ink, fontSize: 11, lineHeight: 17 },
  audioStopButton: { minHeight: 44, alignSelf: "flex-start", justifyContent: "center", paddingHorizontal: 12, backgroundColor: "#A13C2A" },
  audioStopText: { color: palette.white, fontSize: 11, fontWeight: "800" },
  checkboxRow: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 9 },
  checkbox: { width: 18, height: 18, borderWidth: 1, borderColor: "#647286", backgroundColor: palette.white },
  checkboxChecked: { borderColor: palette.blue, backgroundColor: palette.blue },
  checkboxText: { color: palette.ink, fontSize: 12, fontWeight: "600" },
  transcriptHeading: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12 },
  transcriptActions: { flexDirection: "row", gap: 14 },
  transcriptAction: { minHeight: 40, justifyContent: "center" },
  clearText: { color: palette.blue, fontSize: 11, fontWeight: "800" },
  emptyTranscript: { paddingVertical: 15, color: "#617086", fontSize: 12, lineHeight: 18 },
  turn: { gap: 6, paddingVertical: 13, paddingHorizontal: 5, borderBottomWidth: 1, borderColor: palette.rule },
  turnMeta: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  speakerName: { color: palette.ink, fontSize: 12, fontWeight: "800" },
  turnLanguage: { color: "#617086", fontSize: 9, fontWeight: "800", letterSpacing: 0.8 },
  originalText: { color: palette.ink, fontSize: 14, lineHeight: 21 },
  statusText: { color: "#617086", fontSize: 10, lineHeight: 15 },
  translationBlock: { gap: 4, paddingTop: 3 },
  translationHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  translationListen: { minHeight: 40, justifyContent: "center", paddingHorizontal: 7 },
  translationListenText: { color: palette.blue, fontSize: 10, fontWeight: "800" },
  translationText: { color: "#264B82", fontSize: 14, fontWeight: "700", lineHeight: 20 },
});
