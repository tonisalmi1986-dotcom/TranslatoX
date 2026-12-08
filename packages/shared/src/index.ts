export {
  formatConversationTranscript,
  type ConversationTranscriptTurn,
} from "./conversation";

export const LANGUAGES = [
  { code: "en", name: "English", nativeName: "English", speechCode: "en-US" },
  { code: "no", name: "Norwegian", nativeName: "Norsk", speechCode: "nb-NO" },
  { code: "fi", name: "Finnish", nativeName: "Suomi", speechCode: "fi-FI" },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];

export type TranslationRequest = {
  text: string;
  sourceLanguage: LanguageCode;
  targetLanguage: LanguageCode;
};

export type TranslationResponse = {
  translation: string;
  sourceLanguage: LanguageCode;
  targetLanguage: LanguageCode;
};

export function getLanguage(code: string) {
  return LANGUAGES.find((language) => language.code === code);
}

export function isLanguageCode(code: string): code is LanguageCode {
  return LANGUAGES.some((language) => language.code === code);
}
