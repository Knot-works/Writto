import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Check, Loader2 } from "lucide-react";

// Progress stage IDs (labels come from translations)
const STAGE_IDS = ["grammar", "vocabulary", "structure", "feedback"] as const;

interface GradingInProgressProps {
  compact?: boolean;
}

export function GradingInProgress({ compact = false }: GradingInProgressProps) {
  const { t } = useTranslation("app");
  const [currentStage, setCurrentStage] = useState(0);

  // Progress through stages
  useEffect(() => {
    const stageInterval = setInterval(() => {
      setCurrentStage((prev) => {
        if (prev < STAGE_IDS.length - 1) return prev + 1;
        return prev; // Stay on last stage
      });
    }, 2200);

    return () => clearInterval(stageInterval);
  }, []);

  return (
    <div className={`flex justify-center ${compact ? "py-8" : "min-h-[calc(100vh-12rem)] items-center px-4"}`}>
      <div className="w-full max-w-sm" role="status" aria-live="polite">
        {!compact && (
          <>
            <p className="font-serif text-2xl">{t("grading.inProgress.title")}</p>
            <p className="mt-2 text-sm text-muted-foreground">{t("grading.inProgress.subtitle")}</p>
          </>
        )}

        <ol className={`${compact ? "" : "mt-8"} space-y-4`}>
          {STAGE_IDS.map((stageId, index) => {
            const isComplete = index < currentStage;
            const isCurrent = index === currentStage;

            return (
              <li key={stageId} className="flex items-center gap-3 text-[15px]">
                <span className="flex size-5 shrink-0 items-center justify-center" aria-hidden="true">
                  {isComplete ? (
                    <Check className="size-4 text-primary" strokeWidth={2} />
                  ) : isCurrent ? (
                    <Loader2 className="size-4 text-foreground motion-safe:animate-spin" strokeWidth={1.75} />
                  ) : (
                    <span className="size-1.5 rounded-full bg-border" />
                  )}
                </span>
                <span
                  className={`transition-colors duration-200 ${
                    isCurrent ? "font-medium text-foreground" : isComplete ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {t(`grading.stages.${stageId}`)}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
