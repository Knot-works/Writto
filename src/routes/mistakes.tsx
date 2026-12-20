import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth-context";
import { getMistakes, deleteMistake } from "@/lib/firestore";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Check, PenLine } from "lucide-react";
import type { MistakeEntry, AnalysisPeriod } from "@/types";

const PERIOD_KEYS: AnalysisPeriod[] = ["7d", "30d", "3m", "all"];

const TYPES = ["grammar", "vocabulary", "structure", "content"] as const;

export default function MistakesPage() {
  const { t, i18n } = useTranslation("app");
  const { user } = useAuth();
  const [mistakes, setMistakes] = useState<MistakeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<AnalysisPeriod>("30d");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const locale = i18n.language === "ko" ? "ko-KR" : "ja-JP";

  useEffect(() => {
    if (!user) return;

    const load = async () => {
      setLoading(true);
      try {
        const data = await getMistakes(user.uid, { period });
        setMistakes(data);
      } catch (err) {
        console.error("Failed to load mistakes:", err);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [user, period]);

  const handleDelete = async (mistakeId: string) => {
    if (!user) return;
    try {
      await deleteMistake(user.uid, mistakeId);
      setMistakes((prev) => prev.filter((m) => m.id !== mistakeId));
      toast.success(t("mistakes.toast.overcomeSuccess"));
    } catch (err) {
      console.error("Failed to delete mistake:", err);
      toast.error(t("mistakes.toast.deleteFailed"));
    }
  };

  // Filter by type
  const filtered = useMemo(() => {
    if (typeFilter === "all") return mistakes;
    return mistakes.filter((m) => m.type === typeFilter);
  }, [mistakes, typeFilter]);

  // Stats by type
  const stats = useMemo(() => {
    return {
      grammar: mistakes.filter((m) => m.type === "grammar").length,
      vocabulary: mistakes.filter((m) => m.type === "vocabulary").length,
      structure: mistakes.filter((m) => m.type === "structure").length,
      content: mistakes.filter((m) => m.type === "content").length,
      total: mistakes.length,
    };
  }, [mistakes]);

  const summaryText =
    stats.grammar > stats.vocabulary &&
    stats.grammar > stats.structure &&
    stats.grammar > stats.content
      ? t("mistakes.summary.grammarFocus")
      : stats.vocabulary > stats.structure && stats.vocabulary > stats.content
      ? t("mistakes.summary.vocabularyFocus")
      : stats.structure > stats.content
      ? t("mistakes.summary.structureFocus")
      : stats.content > 0
      ? t("mistakes.summary.contentFocus")
      : t("mistakes.summary.goodProgress");

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl">{t("mistakes.title")}</h1>
          <p className="mt-1 text-muted-foreground">{t("mistakes.subtitle")}</p>
        </div>
        <Button asChild className="self-start">
          <Link to="/write">
            <PenLine className="h-4 w-4" strokeWidth={1.75} />
            {t("mistakes.actions.practice")}
          </Link>
        </Button>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted-foreground">{t("mistakes.periodFilter.label")}</span>
          <div className="inline-flex rounded-lg bg-muted p-0.5" role="group">
            {PERIOD_KEYS.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={period === p}
                onClick={() => setPeriod(p)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-[background-color,color,box-shadow] duration-150 ${
                  period === p
                    ? "bg-card text-foreground shadow-[0_0_0_1px_var(--border)]"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t(`mistakes.periodFilter.${p}`)}
              </button>
            ))}
          </div>
        </div>

        <Tabs value={typeFilter} onValueChange={setTypeFilter} className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <TabsList className="tabular-nums">
            <TabsTrigger value="all">{t("mistakes.tabs.all", { count: stats.total })}</TabsTrigger>
            {TYPES.map((type) => (
              <TabsTrigger key={type} value={type}>
                {t(`mistakes.tabs.${type}`, { count: stats[type] })}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {stats.total > 0 && (
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">
              {t("mistakes.summary.title", { period: t(`mistakes.periodFilter.${period}`) })}
            </span>
            <span className="mx-2">·</span>
            {summaryText}
          </p>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card px-6 py-10">
          <p className="font-medium">
            {mistakes.length === 0 ? t("mistakes.empty.title") : t("mistakes.emptyFiltered")}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {mistakes.length === 0
              ? t("mistakes.empty.description")
              : t("mistakes.emptyFilteredDescription")}
          </p>
          {mistakes.length === 0 && (
            <Button asChild className="mt-5">
              <Link to="/write">{t("mistakes.startPractice")}</Link>
            </Button>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {filtered.map((mistake) => (
            <li key={mistake.id} className="px-5 py-5 sm:px-6">
              <div className="flex items-start justify-between gap-4">
                <p className="pt-1.5 text-xs text-muted-foreground">
                  {t(`mistakes.types.${mistake.type}`)}
                  {mistake.subType && (
                    <>
                      <span className="mx-1.5">·</span>
                      {t(`types.subtypes.${mistake.subType}`, { defaultValue: mistake.subType })}
                    </>
                  )}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="-mr-2 shrink-0 text-muted-foreground"
                  onClick={() => handleDelete(mistake.id)}
                >
                  <Check className="h-4 w-4" strokeWidth={1.75} />
                  {t("mistakes.actions.overcome")}
                </Button>
              </div>

              <div lang="en" className="mt-2 space-y-1 text-[15px] leading-relaxed">
                <p>
                  <del className="text-muted-foreground decoration-pen decoration-[1.5px]">
                    {mistake.original}
                  </del>
                </p>
                <p>
                  <ins className="font-medium text-pen no-underline">{mistake.suggested}</ins>
                </p>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{mistake.explanation}</p>

              <p className="mt-4 flex items-baseline gap-3 text-xs text-muted-foreground">
                <span lang="en" className="line-clamp-1 flex-1">
                  {mistake.sourcePrompt}
                </span>
                <span className="shrink-0 tabular-nums">{mistake.createdAt.toLocaleDateString(locale)}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
