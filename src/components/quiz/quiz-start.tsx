import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { SegmentedControl } from "@/components/vocabulary/segmented-control";
import type { QuizMode, QuizInputMode } from "@/types/quiz";

interface QuizStartProps {
  vocabCount: number;
  questionCount: number;
  mode: QuizMode;
  inputMode: QuizInputMode;
  onModeChange: (mode: QuizMode) => void;
  onInputModeChange: (mode: QuizInputMode) => void;
  onQuestionCountChange: (count: number) => void;
  onStart: () => void;
}

const QUESTION_COUNT_OPTIONS = [5, 10, 15, 20] as const;

export function QuizStart({
  vocabCount,
  questionCount,
  mode,
  inputMode,
  onModeChange,
  onInputModeChange,
  onQuestionCountChange,
  onStart,
}: QuizStartProps) {
  const { t } = useTranslation("app");
  const canStart = inputMode === "recall" ? vocabCount >= 1 : vocabCount >= 4;

  return (
    <div className="w-full">
      <Link
        to="/vocabulary"
        className="-ml-1 inline-flex h-9 items-center gap-1.5 rounded-md px-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
        {t("quiz.backToVocabulary")}
      </Link>

      <h1 className="mt-4 font-serif text-3xl">{t("quiz.start.title")}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{t("quiz.start.description")}</p>

      <dl className="mt-6 grid grid-cols-2 divide-x divide-border rounded-xl border border-border bg-card">
        <div className="px-4 py-3">
          <dt className="text-xs text-muted-foreground">{t("quiz.start.registeredWords")}</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">{vocabCount}</dd>
        </div>
        <div className="px-4 py-3">
          <dt className="text-xs text-muted-foreground">{t("quiz.start.questionCount")}</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">{questionCount}</dd>
        </div>
      </dl>

      <div className="mt-8 space-y-6">
        <div>
          <p className="mb-2 text-sm font-semibold">{t("quiz.start.inputMode")}</p>
          <SegmentedControl
            fullWidth
            label={t("quiz.start.inputMode")}
            value={inputMode}
            onChange={onInputModeChange}
            options={[
              { value: "choice", label: t("quiz.inputModes.choice") },
              { value: "recall", label: t("quiz.inputModes.recall") },
            ]}
          />
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold">{t("quiz.start.quizMode")}</p>
          <SegmentedControl
            fullWidth
            label={t("quiz.start.quizMode")}
            value={mode}
            onChange={onModeChange}
            options={[
              { value: "en-to-ja", label: t("quiz.modes.enToJa") },
              { value: "ja-to-en", label: t("quiz.modes.jaToEn") },
            ]}
          />
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold">{t("quiz.start.questionCount")}</p>
          <SegmentedControl
            fullWidth
            label={t("quiz.start.questionCount")}
            value={questionCount}
            onChange={onQuestionCountChange}
            options={QUESTION_COUNT_OPTIONS.map((count) => ({
              value: count,
              label: count,
              disabled: count > vocabCount,
            }))}
          />
        </div>
      </div>

      <div className="mt-8">
        {canStart ? (
          <>
            <Button onClick={onStart} className="h-12 w-full text-base">
              {t("quiz.start.startButton")}
            </Button>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              {t("quiz.badges.reviewPriority")}
            </p>
          </>
        ) : (
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-sm font-medium">{t("quiz.start.minWordsRequired")}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("quiz.start.wordsNeeded", { count: 4 - vocabCount })}
            </p>
            <Button asChild variant="outline" className="mt-4 w-full gap-2">
              <Link to="/vocabulary">
                <Plus className="h-4 w-4" strokeWidth={1.75} />
                {t("quiz.start.addWords")}
              </Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
