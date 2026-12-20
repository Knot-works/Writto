import { useTranslation } from "react-i18next";
import { type WritingSkillScore, type SkillAxis, type Rank } from "@/types";
import { getRankColorClass } from "@/lib/score";
import { useTypeLabels } from "@/lib/translations";

interface ScoreCardProps {
  score: WritingSkillScore;
}

const AXES: SkillAxis[] = ["grammar", "vocabulary", "structure", "content"];

export function ScoreCard({ score }: ScoreCardProps) {
  const { t } = useTranslation("app");
  const { getSkillLabel } = useTypeLabels();

  if (score.totalWritings === 0) {
    return (
      <section className="rounded-2xl border border-border bg-card p-6">
        <h2 className="font-sans text-sm font-semibold tracking-normal">{t("dashboard.score.title")}</h2>
        <p className="mt-6 font-medium">{t("dashboard.score.emptyTitle")}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t("dashboard.score.emptyDescription")}</p>
      </section>
    );
  }

  const axisRanks: Record<SkillAxis, Rank> = {
    grammar: score.grammarRank,
    vocabulary: score.vocabularyRank,
    structure: score.structureRank,
    content: score.contentRank,
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-sans text-sm font-semibold tracking-normal">{t("dashboard.score.title")}</h2>
        <p className="text-sm text-muted-foreground">{t(`dashboard.score.trend.${score.trend}`)}</p>
      </div>

      <div className="mt-5">
        <p className="text-xs text-muted-foreground">{t("dashboard.score.overall")}</p>
        <p className={`mt-1 font-serif text-6xl leading-none ${getRankColorClass(score.overallRank)}`}>
          {score.overallRank}
        </p>
      </div>

      <dl className="mt-6 grid grid-cols-4 gap-2 border-t border-border pt-4">
        {AXES.map((axis) => (
          <div key={axis}>
            <dt className="text-xs text-muted-foreground">{getSkillLabel(axis)}</dt>
            <dd className={`mt-1 font-serif text-2xl leading-none ${getRankColorClass(axisRanks[axis])}`}>
              {axisRanks[axis]}
            </dd>
          </div>
        ))}
      </dl>

      <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-4">
        <div>
          <dt className="text-xs text-muted-foreground">{t("dashboard.score.streak")}</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums">
            {t("dashboard.score.streakValue", { count: score.currentStreak })}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">{t("dashboard.score.total")}</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums">
            {t("dashboard.score.totalValue", { count: score.totalWritings })}
          </dd>
        </div>
      </dl>
    </section>
  );
}
