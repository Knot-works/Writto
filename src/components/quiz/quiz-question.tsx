import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Volume2 } from "lucide-react";
import { speakEnglish, isSpeechAvailable, stopSpeech } from "@/lib/speech";
import type { QuizQuestion as QuizQuestionType } from "@/types/quiz";

interface QuizQuestionProps {
  question: QuizQuestionType;
  progress: number;
  total: number;
  onAnswer: (selectedIndex: number) => void;
}

/** Progress as text plus a thin bar. Shared by the choice and recall screens. */
export function QuizProgress({
  progress,
  total,
  mode,
}: {
  progress: number;
  total: number;
  mode: QuizQuestionType["mode"];
}) {
  const { t } = useTranslation("app");
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm text-muted-foreground">
        <span className="tabular-nums">
          {t("quiz.question.progress", { current: progress, total })}
        </span>
        <span>{mode === "en-to-ja" ? t("quiz.question.enToJaBadge") : t("quiz.question.jaToEnBadge")}</span>
      </div>
      <div
        className="mt-2 h-1 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={progress}
      >
        <div
          className="h-full origin-left rounded-full bg-primary transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
          style={{ transform: `scaleX(${progress / total})` }}
        />
      </div>
    </div>
  );
}

/** The word being asked about, with a speaker button for English. */
export function QuizPrompt({
  question,
  speechAvailable,
}: {
  question: QuizQuestionType;
  speechAvailable: boolean;
}) {
  const { t } = useTranslation("app");
  const isEnglish = question.mode === "en-to-ja";
  const questionText = isEnglish ? question.vocabEntry.term : question.vocabEntry.meaning;

  return (
    <div className="rounded-2xl border border-border bg-card px-6 py-10 text-center">
      <p className="text-sm text-muted-foreground">
        {isEnglish ? t("quiz.question.enToJaPrompt") : t("quiz.question.jaToEnPrompt")}
      </p>
      <div className="mt-4 flex items-center justify-center gap-2">
        <p lang={isEnglish ? "en" : undefined} className="break-words font-serif text-4xl leading-tight">
          {questionText}
        </p>
        {isEnglish && speechAvailable && (
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 text-muted-foreground"
            onClick={() => speakEnglish(question.vocabEntry.term)}
            aria-label={t("quiz.question.listenPronunciation")}
          >
            <Volume2 className="h-4 w-4" strokeWidth={1.75} />
          </Button>
        )}
      </div>
      {isEnglish && question.vocabEntry.example && (
        <p lang="en" className="mt-5 text-[15px] text-muted-foreground">
          {question.vocabEntry.example}
        </p>
      )}
    </div>
  );
}

export function QuizQuestion({
  question,
  progress,
  total,
  onAnswer,
}: QuizQuestionProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [speechAvailable, setSpeechAvailable] = useState(false);

  useEffect(() => {
    setSpeechAvailable(isSpeechAvailable());
    return () => stopSpeech();
  }, []);

  const handleSelect = (index: number) => {
    if (selectedIndex !== null) return; // Already answered
    if (index >= question.choices.length) return; // Invalid index
    setSelectedIndex(index);

    // Small delay so the pressed choice registers before moving to feedback
    setTimeout(() => {
      onAnswer(index);
      setSelectedIndex(null);
    }, 150);
  };

  // Keyboard shortcuts (1, 2, 3, 4)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedIndex !== null) return; // Already answered
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      const keyMap: Record<string, number> = { "1": 0, "2": 1, "3": 2, "4": 3 };
      const index = keyMap[e.key];
      if (index !== undefined && index < question.choices.length) {
        handleSelect(index);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedIndex, question.choices.length]);

  return (
    <div className="w-full">
      <QuizProgress progress={progress} total={total} mode={question.mode} />

      <div className="mt-6">
        <QuizPrompt question={question} speechAvailable={speechAvailable} />
      </div>

      <div className="mt-4 grid gap-2">
        {question.choices.map((choice, index) => {
          const isSelected = selectedIndex === index;
          return (
            <button
              key={index}
              type="button"
              onClick={() => handleSelect(index)}
              disabled={selectedIndex !== null}
              className={`flex min-h-14 w-full items-center gap-4 rounded-xl border px-4 py-3 text-left transition-[background-color,border-color,transform] duration-150 ease-out active:scale-[0.99] disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                isSelected
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card hover:bg-muted"
              }`}
            >
              <kbd
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-sans text-xs tabular-nums ${
                  isSelected ? "border-primary text-primary" : "border-border text-muted-foreground"
                }`}
              >
                {index + 1}
              </kbd>
              <span lang={question.mode === "ja-to-en" ? "en" : undefined} className="flex-1 text-base">
                {choice}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
