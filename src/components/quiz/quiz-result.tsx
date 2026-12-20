import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { RotateCcw } from "lucide-react";
import { Link } from "react-router-dom";
import type { QuizResult as QuizResultType } from "@/types/quiz";

interface QuizResultProps {
  result: QuizResultType;
  onRetry: () => void;
}

export function QuizResult({ result, onRetry }: QuizResultProps) {
  const { t } = useTranslation("app");

  const formatDuration = (seconds: number) => {
    if (seconds < 60) return t("quiz.result.seconds", { seconds });
    return t("quiz.result.minutes", { mins: Math.floor(seconds / 60), secs: seconds % 60 });
  };

  const message =
    result.accuracy === 100
      ? t("quiz.result.perfect")
      : result.accuracy >= 80
      ? t("quiz.result.great")
      : result.accuracy >= 60
      ? t("quiz.result.good")
      : t("quiz.result.tryAgain");

  return (
    <div className="w-full">
      <p className="text-sm text-muted-foreground">{t("quiz.result.title")}</p>
      <h1 className="mt-1 text-balance font-serif text-2xl [word-break:auto-phrase] sm:text-3xl">{message}</h1>

      <div className="mt-6 rounded-2xl border border-border bg-card">
        <div className="px-6 py-6">
          <p className="text-xs text-muted-foreground">{t("quiz.result.accuracy")}</p>
          <p className="mt-1 font-serif text-6xl leading-none tabular-nums">
            {result.accuracy}
            <span className="ml-1 text-2xl">%</span>
          </p>
        </div>
        <dl className="grid grid-cols-3 divide-x divide-border border-t border-border">
          <div className="px-4 py-4 sm:px-6">
            <dt className="text-xs text-muted-foreground">{t("quiz.result.correctCount")}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums">{result.correctCount}</dd>
          </div>
          <div className="px-4 py-4 sm:px-6">
            <dt className="text-xs text-muted-foreground">{t("quiz.result.incorrectCount")}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums">{result.incorrectCount}</dd>
          </div>
          <div className="px-4 py-4 sm:px-6">
            <dt className="text-xs text-muted-foreground">{t("quiz.result.timeSpent")}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums">{formatDuration(result.duration)}</dd>
          </div>
        </dl>
      </div>

      {result.mistakes.length > 0 && (
        <section className="mt-8">
          <h2 className="flex items-baseline justify-between font-sans text-sm font-semibold tracking-normal">
            {t("quiz.result.mistakeWords")}
            <span className="text-xs font-normal tabular-nums text-muted-foreground">
              {t("quiz.result.mistakeCount", { count: result.mistakes.length })}
            </span>
          </h2>
          <ul className="mt-3 divide-y divide-border rounded-xl border border-border bg-card">
            {result.mistakes.map((mistake, index) => (
              <li key={index} className="flex items-baseline justify-between gap-4 px-4 py-3">
                <span lang="en" className="min-w-0 truncate font-medium">
                  {mistake.question.vocabEntry.term}
                </span>
                <span className="min-w-0 truncate text-right text-sm text-muted-foreground">
                  {mistake.question.vocabEntry.meaning}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-8 flex flex-col gap-2 sm:flex-row">
        <Button onClick={onRetry} className="h-12 flex-1 gap-2 text-base">
          <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
          {t("quiz.result.retry")}
        </Button>
        <Button asChild variant="outline" className="h-12 flex-1 text-base">
          <Link to="/vocabulary">{t("quiz.result.finish")}</Link>
        </Button>
      </div>
    </div>
  );
}
