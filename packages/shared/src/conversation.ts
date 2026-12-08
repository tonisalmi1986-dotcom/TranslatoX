export type ConversationTranscriptTurn = {
  id: string;
  speaker: string;
  sourceLanguage: string;
  targetLanguage?: string;
  original: string;
  translation?: string;
  pending?: boolean;
};

export function formatConversationTranscript(
  turns: readonly ConversationTranscriptTurn[],
  languageName: (code: string) => string,
) {
  return turns.map((turn) => [
    `${turn.speaker} · ${turn.sourceLanguage === "other" ? "Unsupported / original only" : languageName(turn.sourceLanguage)}`,
    turn.original,
    turn.translation && turn.targetLanguage
      ? `${languageName(turn.targetLanguage)}: ${turn.translation}`
      : "",
  ].filter(Boolean).join("\n")).join("\n\n");
}
