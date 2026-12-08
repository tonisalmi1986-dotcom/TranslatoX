"use client";

import { formatConversationTranscript, LANGUAGES, type ConversationTranscriptTurn, type LanguageCode } from "@translatox/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import AudioRouteDialog from "@/components/AudioRouteDialog";

type SpeechResult = ArrayLike<{ transcript: string }> & { isFinal?: boolean };
type SpeechResultEvent = { resultIndex: number; results: ArrayLike<SpeechResult> };
type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
};
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;
type TranscriptLine = ConversationTranscriptTurn & { error?: string };
type SourceLanguage = LanguageCode | "other";

type ListenSettings = {
  speaker: string;
  voiceURI: string;
  speakTranslations: boolean;
};

const SETTINGS_KEY = "translatox-listen-settings-v1";
const DEFAULT_SETTINGS: ListenSettings = {
  speaker: "Speaker 1",
  voiceURI: "",
  speakTranslations: false,
};

function getLanguage(code: LanguageCode) {
  return LANGUAGES.find((item) => item.code === code)!;
}

function speak(text: string, languageCode: LanguageCode, voiceURI: string, onSpeaking: (speaking: boolean) => void) {
  if (!("speechSynthesis" in window)) return false;
  const utterance = new SpeechSynthesisUtterance(text);
  const voice = window.speechSynthesis.getVoices().find((item) => item.voiceURI === voiceURI);
  utterance.lang = getLanguage(languageCode).speechCode;
  if (voice) utterance.voice = voice;
  utterance.onstart = () => onSpeaking(true);
  utterance.onend = () => onSpeaking(false);
  utterance.onerror = () => onSpeaking(false);
  window.speechSynthesis.cancel();
  onSpeaking(false);
  window.speechSynthesis.speak(utterance);
  return true;
}

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function ConversationWorkspace() {
  const [sourceLanguage, setSourceLanguage] = useState<SourceLanguage>("en");
  const [targetLanguage, setTargetLanguage] = useState<LanguageCode>("no");
  const [speaker, setSpeaker] = useState(DEFAULT_SETTINGS.speaker);
  const [voiceURI, setVoiceURI] = useState("");
  const [speakTranslations, setSpeakTranslations] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [turns, setTurns] = useState<TranscriptLine[]>([]);
  const [interim, setInterim] = useState("");
  const [recording, setRecording] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const pendingCount = useRef(0);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SETTINGS_KEY);
      if (saved) {
        const value = JSON.parse(saved) as Partial<ListenSettings>;
        if (typeof value.speaker === "string" && value.speaker.trim()) setSpeaker(value.speaker.slice(0, 60));
        if (typeof value.voiceURI === "string") setVoiceURI(value.voiceURI);
        if (typeof value.speakTranslations === "boolean") setSpeakTranslations(value.speakTranslations);
      }
    } catch {
      setFeedback("Saved listening settings couldn’t be read from this browser.");
    }

    const updateVoices = () => setVoices(window.speechSynthesis?.getVoices() ?? []);
    updateVoices();
    window.speechSynthesis?.addEventListener("voiceschanged", updateVoices);
    const stopWhenHidden = () => {
      if (document.hidden && recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
        setRecording(false);
        setInterim("");
        setFeedback("Listening stopped because this page left the foreground.");
      }
    };
    document.addEventListener("visibilitychange", stopWhenHidden);
    setSettingsLoaded(true);
    return () => {
      window.speechSynthesis?.removeEventListener("voiceschanged", updateVoices);
      document.removeEventListener("visibilitychange", stopWhenHidden);
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
    };
  }, []);

  useEffect(() => {
    if (!settingsLoaded) return;
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({
        speaker,
        voiceURI,
        speakTranslations,
      }));
    } catch {
      setFeedback("Listening settings are active for this visit but couldn’t be saved in this browser.");
    }
  }, [settingsLoaded, speaker, voiceURI, speakTranslations]);

  function updateTurn(id: string, update: Partial<TranscriptLine>) {
    setTurns((current) => current.map((turn) => turn.id === id ? { ...turn, ...update } : turn));
  }

  async function addUtterance(original: string) {
    const normalized = original.trim();
    if (!normalized) return;
    const supported = sourceLanguage !== "other" && sourceLanguage !== targetLanguage;
    const id = newId();
    const turn: TranscriptLine = {
      id,
      speaker: speaker.trim() || "Speaker",
      sourceLanguage,
      targetLanguage: sourceLanguage === "other" ? undefined : targetLanguage,
      original: normalized,
      pending: supported,
    };
    setTurns((current) => [...current, turn]);

    if (!supported) {
      setFeedback(sourceLanguage === "other"
        ? "Saved as original speech only. This language isn’t supported for translation yet."
        : "Choose a different target language to translate this turn.");
      return;
    }

    pendingCount.current += 1;
    setBusy(true);
    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: normalized, sourceLanguage, targetLanguage }),
      });
      const result = await response.json() as { translation?: string; error?: string };
      if (!response.ok || !result.translation) throw new Error(result.error ?? "Translation failed.");
      updateTurn(id, { translation: result.translation, pending: false });
      if (speakTranslations) {
        setFeedback(speak(result.translation, targetLanguage, voiceURI, setSpeaking)
          ? "Translation added to this session transcript and spoken aloud."
          : "Translation added, but spoken playback isn’t available in this browser.");
      } else {
        setFeedback("Original speech and translation added to this session transcript.");
      }
    } catch (requestError) {
      updateTurn(id, {
        pending: false,
        error: requestError instanceof Error ? requestError.message : "Translation failed. The original transcript is still available.",
      });
    } finally {
      pendingCount.current -= 1;
      setBusy(pendingCount.current > 0);
    }
  }

  function startListening() {
    setError("");
    setFeedback("");
    const speechWindow = window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setError("Live speech recognition isn’t available in this browser. Use a supported browser or type into the phrase translator.");
      return;
    }

    const recognition = new Recognition();
    recognition.lang = sourceLanguage === "other" ? navigator.language || "en-US" : getLanguage(sourceLanguage).speechCode;
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.onresult = (event) => {
      let nextInterim = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result[0]?.transcript?.trim();
        if (result.isFinal && transcript) void addUtterance(transcript);
        else if (transcript) nextInterim = transcript;
      }
      setInterim(nextInterim);
    };
    recognition.onerror = (event) => {
      recognitionRef.current = null;
      setRecording(false);
      setInterim("");
      setError(event.error === "not-allowed"
        ? "Microphone permission is blocked. Allow it in your browser settings, then press Start listening again."
        : "Speech recognition stopped unexpectedly. Check the microphone and restart listening.");
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setRecording(false);
      setInterim("");
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setRecording(true);
    } catch {
      recognitionRef.current = null;
      setError("Listening couldn’t start. Check microphone permission and try again.");
    }
  }

  function stopListening() {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setRecording(false);
    setInterim("");
  }

  function speakTurn(turn: TranscriptLine) {
    const target = LANGUAGES.find((item) => item.code === turn.targetLanguage);
    if (!turn.translation || !target) return;
    setFeedback(speak(turn.translation, target.code, voiceURI, setSpeaking)
      ? "Playing the translated turn using your device voice."
      : "Spoken playback isn’t available in this browser.");
  }

  const shareTranscript = useCallback(async () => {
    if (!turns.length) return;
    const transcript = formatConversationTranscript(turns, (code) => LANGUAGES.find((item) => item.code === code)?.nativeName ?? code);
    try {
      if (typeof Reflect.get(navigator, "share") === "function") {
        await navigator.share({ title: "TranslatoX conversation transcript", text: transcript });
        setFeedback("Transcript shared using your device’s share sheet.");
      } else if (typeof Reflect.get(navigator.clipboard ?? {}, "writeText") === "function") {
        await navigator.clipboard.writeText(transcript);
        setFeedback("Transcript copied. Share it from your clipboard when you’re ready.");
      } else {
        setError("Sharing and clipboard access are unavailable in this browser.");
      }
    } catch (shareError) {
      if (shareError instanceof DOMException && shareError.name === "AbortError") return;
      setError(shareError instanceof Error ? `Transcript could not be shared: ${shareError.message}` : "Transcript could not be shared.");
    }
  }, [turns]);

  const availableVoices = voices.filter((voice) =>
    voice.lang.toLowerCase().startsWith(getLanguage(targetLanguage).speechCode.slice(0, 2).toLowerCase()),
  );

  return (
    <section className="conversation-workspace" aria-labelledby="conversation-title">
      <div className="conversation-heading">
        <div>
          <h2 id="conversation-title">Live conversation</h2>
          <p>Start listening when you’re ready. The microphone stops when you stop or leave this page.</p>
        </div>
        <button type="button" className={`button ${recording ? "button-stop" : "button-blue"}`} onClick={recording ? stopListening : startListening} aria-pressed={recording}>
          {recording ? "Stop listening" : "Start listening"}
        </button>
      </div>

      <p className="conversation-privacy">Audio is handled by your browser’s speech-recognition service and is not recorded by TranslatoX. Only supported phrases are sent to the translation service. Transcripts stay in this session and clear when you leave.</p>

      <div className="conversation-controls">
        <label>
          <span>Spoken language</span>
          <select value={sourceLanguage} disabled={recording} onChange={(event) => {
            const next = event.target.value as SourceLanguage;
            setSourceLanguage(next);
            if (next !== "other" && next === targetLanguage) {
              setTargetLanguage(LANGUAGES.find((item) => item.code !== next)!.code);
            }
          }}>
            {LANGUAGES.map((item) => <option key={item.code} value={item.code}>{item.nativeName}</option>)}
            <option value="other">Other — don’t translate</option>
          </select>
        </label>
        <label>
          <span>Translate into</span>
          <select value={targetLanguage} disabled={recording || sourceLanguage === "other"} onChange={(event) => setTargetLanguage(event.target.value as LanguageCode)}>
            {LANGUAGES.map((item) => <option key={item.code} value={item.code} disabled={item.code === sourceLanguage}>{item.nativeName}</option>)}
          </select>
        </label>
        <label>
          <span>Speaker name (you assign)</span>
          <input value={speaker} disabled={recording} maxLength={60} onChange={(event) => setSpeaker(event.target.value)} />
        </label>
      </div>

      {recording && <p className="conversation-live-state" role="status"><span aria-hidden="true">●</span> Listening now — press Stop listening to turn the microphone off.</p>}
      {!!interim && <p className="conversation-interim"><strong>Hearing:</strong> {interim}</p>}
      {!!error && <p className="conversation-error" role="alert">{error}</p>}
      {!!feedback && !error && <p className="conversation-feedback" role="status">{feedback}</p>}

      <div className="conversation-tools">
        <details className="conversation-settings">
          <summary>Listening and voice settings</summary>
          <div className="conversation-settings-body">
            <label>
              <span>System voice for translated playback</span>
              <select value={voiceURI} onChange={(event) => setVoiceURI(event.target.value)}>
                <option value="">Device default</option>
                {availableVoices.map((voice) => <option key={voice.voiceURI} value={voice.voiceURI}>{voice.name} ({voice.lang})</option>)}
              </select>
            </label>
            <label className="conversation-check">
              <input type="checkbox" checked={speakTranslations} onChange={(event) => setSpeakTranslations(event.target.checked)} />
              <span>Speak each translated turn aloud</span>
            </label>
            <p className="conversation-settings-note">Playback uses the selected system voice and your device’s current audio route. Trained voices and voice-sample collection are not configured.</p>
          </div>
        </details>

        <AudioRouteDialog recording={recording} speaking={speaking} />
      </div>

      <div className="conversation-transcript-heading">
        <div><h3>Session transcript</h3><p>Names are labels you enter; speakers are not identified by voice.</p></div>
        {turns.length > 0 && <div className="transcript-actions">
          <button type="button" className="clear-history" onClick={() => void shareTranscript()}>Share transcript</button>
          <button type="button" className="clear-history" onClick={() => setTurns([])}>Clear transcript</button>
        </div>}
      </div>
      {turns.length === 0 ? (
        <p className="conversation-empty">Your original spoken phrases and available translations will appear here.</p>
      ) : (
        <ol className="conversation-turns" aria-live="polite">
          {turns.map((turn) => (
            <li className="conversation-turn" key={turn.id}>
              <div className="conversation-turn-meta">
                <strong>{turn.speaker}</strong>
                <span>{turn.sourceLanguage === "other" ? "UNSUPPORTED / NOT TRANSLATED" : LANGUAGES.find((item) => item.code === turn.sourceLanguage)?.nativeName.toUpperCase() ?? "UNSUPPORTED / NOT TRANSLATED"}</span>
              </div>
              <p className="conversation-original">{turn.original}</p>
              {turn.pending && <p className="conversation-turn-status">Translating…</p>}
              {turn.translation && (
                <div className="conversation-translation-block">
                  <p className="conversation-translation"><span>{LANGUAGES.find((item) => item.code === turn.targetLanguage)?.nativeName ?? "Translation"}</span>{turn.translation}</p>
                  <button type="button" className="conversation-listen" onClick={() => speakTurn(turn)}>))) Listen</button>
                </div>
              )}
              {turn.error && <p className="conversation-turn-error">{turn.error}</p>}
              {turn.sourceLanguage === "other" && <p className="conversation-turn-status">Original saved only; no translation request was sent.</p>}
            </li>
          ))}
        </ol>
      )}
      {busy && <p className="visually-hidden" role="status">Translating a conversation turn.</p>}
    </section>
  );
}
