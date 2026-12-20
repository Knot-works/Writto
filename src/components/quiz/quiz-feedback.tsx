import { useEffect, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Check, X, Volume2 } from "lucide-react";
import { speakEnglish, isSpeechAvailable, stopSpeech } from "@/lib/speech";
import { getNextReviewPreview } from "@/lib/srs";
import type { QuizQuestion } from "@/types/quiz";
import type { SRSRating } from "@/types";
import { SRS_RATING_LABELS } from "@/types";

interface QuizFeedbackProps {
  question: QuizQuestion;
  selectedIndex: number;
  isCorrect: boolean;
  isRecallMode?: boolean;
  onRate: (rating: SRSRating) => void;
}

export function QuizFeedback({
  question,
  selectedIndex,
  isCorrect,
  isRecallMode = false,
  onRate,
}: QuizFeedbackProps) {
  const { t } = useTranslation("app");
  const [speechAvailable, setSpeechAvailable] = useState(false);

  useEffect(() => {
    setSpeechAvailable(isSpeechAvailable());
    return () => stopSpeech();
  }, []);

  // Get next review interval previews
  const intervalPreviews = getNextReviewPreview(question.vocabEntry);

  const selectedAnswer = question.choices[selectedIndex];
  const isEnToJa = question.mode === "en-to-ja";

  const handleSpeak = useCallback(() => {
    speakEnglish(question.vocabEntry.term);
  }, [question.vocabEntry.term]);

  const questionText = isEnToJa ? question.vocabEntry.meaning : question.vocabEntry.term;
  const promptText = isEnToJa ? question.vocabEntry.term : question.vocabEntry.meaning;

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      switch (e.key) {
        case "1":
          onRate("again");
          break;
        case "2":
          onRate("hard");
          break;
        case "3":
        case "Enter":
        case " ":
          e.preventDefault();
          onRate("good");
          break;
        case "4":
          onRate("easy");
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onRate]);

  const ratings: SRSRating[] = ["again", "hard", "good", "easy"];

  const speakerButton = speechAvailable && (
    <Button
      variant="ghost"
      size="icon-sm"
      className="shrink-0 text-muted-foreground"
      onClick={handleSpeak}
      aria-label={t("quiz.question.listenPronunciation")}
    >
      <Volume2 className="h-4 w-4" strokeWidth={1.75} />
    </Button>
  );

  return (
    <div className="w-full">
      {/* Result (choice mode only) */}
      {!isRecallMode && (
        <p
          role="status"
          className={`flex items-center gap-2 font-serif text-2xl animate-in fade-in-0 slide-in-from-bottom-1 duration-200 motion-reduce:animate-none ${
            isCorrect ? "text-primary" : "text-destructive"
          }`}
        >
          {isCorrect ? (
            <Check className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          ) : (
            <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          )}
          {isCorrect ? t("quiz.feedback.correct") : t("quiz.feedback.incorrect")}
        </p>
      )}

      <dl className={`divide-y divide-border rounded-2xl border border-border bg-card ${isRecallMode ? "" : "mt-4"}`}>
        <div className="px-6 py-5">
          <dt className="text-xs text-muted-foreground">{t("quiz.feedback.questionLabel")}</dt>
          <dd className="mt-1 flex items-center gap-2">
            <span lang={isEnToJa ? "en" : undefined} className="font-serif text-2xl">
              {promptText}
            </span>
            {isEnToJa && speakerButton}
          </dd>
        </div>

        <div className="px-6 py-5">
          <dt className="text-xs text-muted-foreground">{t("quiz.feedback.answerLabel")}</dt>
          <dd className="mt-1 flex items-center gap-2">
            <span lang={isEnToJa ? undefined : "en"} className="text-xl font-semibold">
              {questionText}
            </span>
            {!isEnToJa && speakerButton}
          </dd>
        </div>

        {/* The wrong choice, struck through in correction ink */}
        {!isRecallMode && !isCorrect && (
          <div className="px-6 py-5">
            <dt className="text-xs text-muted-foreground">{t("quiz.feedback.yourAnswer")}</dt>
            <dd
              lang={isEnToJa ? undefined : "en"}
              className="mt-1 text-base text-muted-foreground line-through decoration-pen decoration-[1.5px]"
            >
              {selectedAnswer}
            </dd>
          </div>
        )}

        {question.vocabEntry.example && (
          <div className="px-6 py-5">
            <dt className="text-xs text-muted-foreground">{t("quiz.feedback.example")}</dt>
            <dd lang="en" className="mt-1 text-[15px] text-muted-foreground">
              {question.vocabEntry.example}
            </dd>
          </div>
        )}
      </dl>

      {/* SRS rating. "Good" is the default for Enter and Space, so it carries the accent. */}
      <div className="mt-4 grid grid-cols-4 gap-2">
        {ratings.map((rating, index) => {
          const isDefault = rating === "good";
          return (
            <button
              key={rating}
              type="button"
              onClick={() => onRate(rating)}
              className={`flex h-20 flex-col items-center justify-center rounded-xl border px-1 transition-[background-color,border-color,transform] duration-150 ease-out active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                isDefault
                  ? "border-primary bg-primary text-primary-foreground hover:bg-primary/90"
                  : "border-border bg-card hover:bg-muted"
              }`}
            >
              <span className="text-sm font-semibold">{SRS_RATING_LABELS[rating]}</span>
              <span
                className={`mt-0.5 text-xs tabular-nums ${
                  isDefault ? "text-primary-foreground/80" : "text-muted-foreground"
                }`}
              >
                {intervalPreviews[rating]}
              </span>
              <kbd
                className={`mt-1 hidden font-sans text-[11px] tabular-nums sm:block ${
                  isDefault ? "text-primary-foreground/60" : "text-muted-foreground"
                }`}
              >
                {index + 1}
              </kbd>
            </button>
          );
        })}
      </div>
    </div>
  );
}
