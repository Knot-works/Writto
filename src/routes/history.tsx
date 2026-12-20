import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth-context";
import { useUpgradeModal } from "@/contexts/upgrade-modal-context";
import { useTypeLabels } from "@/lib/translations";
import { getWritings } from "@/lib/firestore";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RefreshCw } from "lucide-react";
import { getRankColor, type Writing, type WritingMode } from "@/types";

// 無料プランの履歴保持日数
const FREE_PLAN_HISTORY_DAYS = 7;

export default function HistoryPage() {
  const { t, i18n } = useTranslation("app");
  const { getModeLabel } = useTypeLabels();
  const { user, profile } = useAuth();
  const { open: openUpgradeModal } = useUpgradeModal();
  const [writings, setWritings] = useState<Writing[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterMode, setFilterMode] = useState<"all" | WritingMode>("all");

  const isFreePlan = profile?.plan !== "pro";
  const locale = i18n.language === "ko" ? "ko-KR" : "ja-JP";

  useEffect(() => {
    if (!user) return;
    getWritings(user.uid, 50)
      .then((w) => {
        setWritings(w);
        setLoading(false);
      })
      .catch(() => {
        // Fallback: check localStorage
        const localWritings: Writing[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key?.startsWith("writing-local-")) {
            try {
              const parsed = JSON.parse(localStorage.getItem(key) || "");
              localWritings.push({
                ...parsed,
                createdAt: new Date(parsed.createdAt),
              });
            } catch {
              // skip invalid entries
            }
          }
        }
        localWritings.sort(
          (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
        );
        setWritings(localWritings);
        setLoading(false);
      });
  }, [user]);

  // 無料プランは7日間のみ表示
  const visibleWritings = useMemo(() => {
    if (!isFreePlan) return writings;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - FREE_PLAN_HISTORY_DAYS);
    return writings.filter((w) => w.createdAt >= cutoffDate);
  }, [writings, isFreePlan]);

  // 非表示になった履歴の数
  const hiddenCount = writings.length - visibleWritings.length;

  const filtered =
    filterMode === "all"
      ? visibleWritings
      : visibleWritings.filter((w) => w.mode === filterMode);

  // Group by month
  const grouped = filtered.reduce<Record<string, Writing[]>>((acc, w) => {
    const year = w.createdAt.getFullYear();
    const month = w.createdAt.getMonth() + 1;
    const key = t("history.group.monthYear", { year, month });
    if (!acc[key]) acc[key] = [];
    acc[key].push(w);
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl">{t("history.title")}</h1>
        <p className="mt-1 text-muted-foreground">{t("history.subtitle")}</p>
      </div>

      {/* Free plan limit: one quiet line */}
      {isFreePlan && (
        <p className="text-sm text-muted-foreground">
          {t("history.freePlanBanner.limit", { days: FREE_PLAN_HISTORY_DAYS })}
          {hiddenCount > 0 && t("history.freePlanBanner.hiddenCount", { count: hiddenCount })}
          <button
            type="button"
            onClick={openUpgradeModal}
            className="ml-2 font-medium text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:decoration-primary"
          >
            {t("history.freePlanBanner.upgradeLink")}
          </button>
        </p>
      )}

      <Tabs
        value={filterMode}
        onValueChange={(v) => setFilterMode(v as "all" | WritingMode)}
        className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0"
      >
        <TabsList>
          <TabsTrigger value="all">{t("history.filters.all")}</TabsTrigger>
          <TabsTrigger value="goal">{t("history.filters.goal")}</TabsTrigger>
          <TabsTrigger value="hobby">{t("history.filters.hobby")}</TabsTrigger>
          <TabsTrigger value="expression">{t("history.filters.expression")}</TabsTrigger>
          <TabsTrigger value="custom">{t("history.filters.custom")}</TabsTrigger>
        </TabsList>
      </Tabs>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card px-6 py-10">
          <p className="font-medium">
            {filterMode === "all"
              ? t("history.empty.title")
              : t("history.emptyFiltered", { mode: getModeLabel(filterMode as WritingMode) })}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{t("history.empty.description")}</p>
          <Button asChild className="mt-5">
            <Link to="/write">{t("history.empty.startWriting")}</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(grouped).map(([month, items]) => (
            <section key={month}>
              <h2 className="flex items-baseline gap-2 font-sans text-sm font-semibold tracking-normal">
                {month}
                <span className="font-normal text-muted-foreground tabular-nums">
                  {t("history.group.count", { count: items.length })}
                </span>
              </h2>
              <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card">
                {items.map((w) => (
                  <li
                    key={w.id}
                    className="relative flex items-center gap-4 px-4 py-3.5 transition-colors first:rounded-t-2xl last:rounded-b-2xl hover:bg-muted/60 sm:px-5"
                  >
                    <span
                      className={`w-9 shrink-0 text-center font-serif text-xl leading-none ${getRankColor(w.feedback.overallRank)}`}
                    >
                      {w.feedback.overallRank}
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/write/result/${w.id}`}
                        lang="en"
                        className="line-clamp-2 font-medium after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-[-2px] focus-visible:after:outline-ring sm:line-clamp-1"
                      >
                        {w.prompt}
                      </Link>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {getModeLabel(w.mode)}
                        <span className="mx-1.5">·</span>
                        <span className="tabular-nums">{t("history.wordCount", { count: w.wordCount })}</span>
                        <span className="mx-1.5">·</span>
                        <span className="tabular-nums">
                          {w.createdAt.toLocaleDateString(locale, { month: "short", day: "numeric" })}
                        </span>
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      asChild
                      className="relative z-10 shrink-0 text-muted-foreground"
                    >
                      <Link to={`/write/${w.mode}`} aria-label={`${t("history.actions.retry")}: ${w.prompt}`}>
                        <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
                        <span className="hidden sm:inline">{t("history.actions.retry")}</span>
                      </Link>
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
