import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { isSpeechAvailable, stopSpeech } from "@/lib/speech";
import { QuizProgress, QuizPrompt } from "./quiz-question";
import type { QuizQuestion as QuizQuestionType } from "@/types/quiz";

interface QuizRecallProps {
  question: QuizQuestionType;
  progress: number;
  total: number;
  onReveal: () => void;
}

export function QuizRecall({
  question,
  progress,
  total,
  onReveal,
}: QuizRecallProps) {
  const { t } = useTranslation("app");
  const [speechAvailable, setSpeechAvailable] = useState(false);

  useEffect(() => {
    setSpeechAvailable(isSpeechAvailable());
    return () => stopSpeech();
  }, []);

  // Keyboard shortcuts (Space or Enter to reveal)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        onReveal();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onReveal]);

  return (
    <div className="w-full">
      <QuizProgress progress={progress} total={total} mode={question.mode} />

      <div className="mt-6">
        <QuizPrompt question={question} speechAvailable={speechAvailable} />
      </div>

      <Button onClick={onReveal} variant="outline" className="mt-4 h-12 w-full gap-3 text-base">
        {t("quiz.question.showAnswer")}
        <kbd className="rounded-md border border-border px-1.5 py-0.5 font-sans text-xs text-muted-foreground">
          Space
        </kbd>
      </Button>
    </div>
  );
}
