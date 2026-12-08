"use client";

import { useEffect, useRef, useState } from "react";
import { LANGUAGES, isLanguageCode, type LanguageCode } from "@translatox/shared";
import ConversationWorkspace from "@/components/ConversationWorkspace";
import NavigationDrawer from "@/components/NavigationDrawer";

type SavedPhrase = {
  id: string;
  original: string;
  translation: string;
  sourceLanguage: LanguageCode;
  targetLanguage: LanguageCode;
};

type SpeechResultEvent = {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
};

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

const HISTORY_KEY = "translatox-phrases-v1";

function language(code: string) {
  return LANGUAGES.find((item) => item.code === code);
}

function speak(text: string, languageCode: LanguageCode) {
  if (!("speechSynthesis" in window)) {
    return false;
  }
  const voice = new SpeechSynthesisUtterance(text);
  const speechLanguage = language(languageCode);
  voice.lang = speechLanguage?.speechCode ?? languageCode;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(voice);
  return true;
}

export default function Translator({ initialMode = "phrase" }: { initialMode?: "phrase" | "listen" }) {
  const [mode, setMode] = useState(initialMode);
  const [sourceLanguage, setSourceLanguage] = useState<LanguageCode>("en");
  const [targetLanguage, setTargetLanguage] = useState<LanguageCode>("no");
  const [text, setText] = useState("");
  const [translation, setTranslation] = useState("");
  const [history, setHistory] = useState<SavedPhrase[]>([]);
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(HISTORY_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setHistory(parsed.filter((phrase): phrase is SavedPhrase =>
            typeof phrase?.id === "string"
            && typeof phrase?.original === "string"
            && typeof phrase?.translation === "string"
            && isLanguageCode(phrase?.sourceLanguage)
            && isLanguageCode(phrase?.targetLanguage),
          ));
        }
      }
    } catch {
      setMessage("Saved phrases aren’t available in this browser.");
    }
  }, []);

  function stopVoiceInput() {
    recognitionRef.current?.stop();
    setRecording(false);
  }

  function startVoiceInput() {
    setError("");
    setMessage("");
    const speechWindow = window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setError("Voice input isn’t available in this browser. Type your phrase instead.");
      return;
    }

    const recognition = new Recognition();
    recognitionRef.current = recognition;
    recognition.lang = language(sourceLanguage)?.speechCode ?? sourceLanguage;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const spoken = event.results[0]?.[0]?.transcript;
      if (spoken) {
        setText((current) => current ? `${current} ${spoken}` : spoken);
      }
    };
    recognition.onerror = (event) => {
      recognitionRef.current = null;
      setRecording(false);
      setError(event.error === "not-allowed"
        ? "Microphone access is blocked. Allow microphone access in your browser settings, then try again."
        : "Couldn’t hear that phrase. Check your microphone and try again.");
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setRecording(false);
    };

    try {
      setRecording(true);
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setRecording(false);
      setError("Voice input couldn’t start. Try typing your phrase instead.");
    }
  }

  async function translate() {
    if (!text.trim()) {
      setError("Write or say a phrase to get started.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/translate", {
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
        window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
        setMessage("Translation added to your phrase list on this device.");
      } catch {
        setMessage("Translation ready, but this browser couldn’t save your phrase list.");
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
    setMessage("");
  }

  function loadPhrase(phrase: SavedPhrase) {
    setText(phrase.original);
    setTranslation(phrase.translation);
    setSourceLanguage(phrase.sourceLanguage);
    setTargetLanguage(phrase.targetLanguage);
    setError("");
    setMessage("Phrase loaded from your list.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function clearHistory() {
    setHistory([]);
    try {
      window.localStorage.removeItem(HISTORY_KEY);
      setMessage("Your phrase list was cleared from this device.");
    } catch {
      setMessage("The phrase list couldn’t be cleared from this browser.");
    }
  }

  return (
    <div className="translator-page">
      <header className="translator-header">
        <a className="brand-lockup" href="/" aria-label="TranslatoX home">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <span>TranslatoX</span>
        </a>
        <nav className="translator-links" aria-label="Translator tools">
          <a href="/">Project <span aria-hidden="true">↗</span></a>
          <a href="/listen">Live listen <span aria-hidden="true">↗</span></a>
        </nav>
        <NavigationDrawer />
      </header>

      <main className="translator-main">
        <section className="translator-intro">
          <h1>Find the words.</h1>
          <p>Write or speak a phrase. Hear it in another language. Keep it close.</p>
        </section>

        <div className="translator-modes" aria-label="Translation mode">
          <button type="button" className={mode === "phrase" ? "mode-selected" : ""} aria-pressed={mode === "phrase"} onClick={() => setMode("phrase")}>Phrase</button>
          <button type="button" className={mode === "listen" ? "mode-selected" : ""} aria-pressed={mode === "listen"} onClick={() => setMode("listen")}>Live conversation</button>
        </div>

        {mode === "listen" ? <ConversationWorkspace /> : (
          <>
        <section className="translator-workspace" aria-label="Phrase translator">
          <div className="language-bar">
            <label>
              <span>FROM</span>
              <select aria-label="Translate from" value={sourceLanguage} onChange={(event) => setSourceLanguage(event.target.value as LanguageCode)}>
                {LANGUAGES.map((item) => <option value={item.code} key={item.code}>{item.nativeName}</option>)}
              </select>
            </label>
            <button type="button" className="swap-button" aria-label="Swap source and target languages" onClick={swapLanguages} disabled={!translation}>⇄</button>
            <label>
              <span>TO</span>
              <select aria-label="Translate to" value={targetLanguage} onChange={(event) => setTargetLanguage(event.target.value as LanguageCode)}>
                {LANGUAGES.map((item) => <option value={item.code} key={item.code}>{item.nativeName}</option>)}
              </select>
            </label>
          </div>

          <div className="phrase-panels">
            <div className="phrase-input-panel">
              <div className="panel-caption"><span>{language(sourceLanguage)?.name}</span><span>{text.length} / 1500</span></div>
              <label className="visually-hidden" htmlFor="source-phrase">Phrase to translate</label>
              <textarea
                id="source-phrase"
                maxLength={1500}
                placeholder="Write the words you’re looking for…"
                value={text}
                onChange={(event) => setText(event.target.value)}
              />
              <div className="input-actions">
                <button type="button" className={`voice-button ${recording ? "is-recording" : ""}`} onClick={recording ? stopVoiceInput : startVoiceInput} aria-pressed={recording}>
                  <span className="mic-symbol" aria-hidden="true">●</span>
                  {recording ? "Listening…" : "Speak a phrase"}
                </button>
                <button type="button" className="button button-blue translate-button" onClick={translate} disabled={busy || !text.trim()}>
                  {busy ? "Finding the words…" : "Translate"} <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>

            <div className={`phrase-result-panel ${translation ? "has-translation" : ""}`} aria-live="polite">
              <div className="panel-caption"><span>{language(targetLanguage)?.name}</span><span>TRANSLATION</span></div>
              {translation ? (
                <>
                  <p className="translated-phrase">{translation}</p>
                  <button
                    className="voice-button result-audio"
                    type="button"
                    onClick={() => setMessage(speak(translation, targetLanguage)
                      ? "Playing the translated phrase."
                      : "Spoken playback isn’t available in this browser.")}
                  >
                    <span className="sound-mark" aria-hidden="true">)))</span> Listen
                  </button>
                </>
              ) : (
                <div className="result-empty"><span aria-hidden="true">↙</span><p>Your translation<br />will arrive here.</p></div>
              )}
            </div>
          </div>
          <p className={`translation-feedback ${error ? "feedback-error" : ""}`} role="status" aria-live="polite">{error || message}</p>
          <p className="privacy-note">Translations are sent securely to the project’s AI service. Your phrase list stays in this browser.</p>
        </section>

        <section className="phrase-list" aria-labelledby="phrase-list-title">
          <div className="phrase-list-heading">
            <div>
              <h2 id="phrase-list-title">Your phrase list <span>{history.length}</span></h2>
              <p>Translations stay saved on this device.</p>
            </div>
            {history.length > 0 && <button className="clear-history" type="button" onClick={clearHistory}>Clear list</button>}
          </div>
          {history.length ? (
            <ul className="phrase-list-items">
              {history.map((phrase) => (
                <li key={phrase.id}>
                  <button type="button" className="phrase-row" onClick={() => loadPhrase(phrase)}>
                    <span className="phrase-row-languages">{language(phrase.sourceLanguage)?.nativeName}<i aria-hidden="true">→</i>{language(phrase.targetLanguage)?.nativeName}</span>
                    <span className="phrase-row-pair"><span>{phrase.original}</span><b>{phrase.translation}</b></span>
                    <span className="phrase-row-open" aria-hidden="true">↗</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="phrase-list-empty">
              <span className="empty-path" aria-hidden="true">EN <i>→</i> NO <i>→</i> FI</span>
              <p>Your translations will collect here as you go.</p>
            </div>
          )}
        </section>
          </>
        )}
      </main>
      <footer className="translator-footer"><a href="/">TranslatoX</a><span>Words for wherever you’re going.</span></footer>
    </div>
  );
}
