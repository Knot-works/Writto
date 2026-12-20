import { useState, useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth-context";
import { getWritings, getUserStats, getDailyPromptsFromCache } from "@/lib/firestore";
import { callGetDailyPrompts, type DailyPrompts } from "@/lib/functions";
import { calculateWritingSkillScore } from "@/lib/score";
import { useTypeLabels } from "@/lib/translations";
import { Button } from "@/components/ui/button";
import { ScoreCard } from "@/components/score-card";
import { FeedbackModal } from "@/components/feedback-modal";
import { PenLine, RefreshCw, Loader2, MessageSquare } from "lucide-react";
import { getRankColor, type Writing, type UserStats, type WritingMode } from "@/types";

const DAILY_MODE_KEYS: { key: keyof DailyPrompts; mode: WritingMode }[] = [
  { key: "goal", mode: "goal" },
  { key: "hobby", mode: "hobby" },
];

export default function DashboardPage() {
  const { t } = useTranslation("app");
  const { getModeLabel } = useTypeLabels();
  const { user, profile } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [writings, setWritings] = useState<Writing[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [dailyPrompts, setDailyPrompts] = useState<DailyPrompts | null>(null);
  const [promptLoading, setPromptLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<keyof DailyPrompts>("goal");
  const [allWritings, setAllWritings] = useState<Writing[]>([]);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [showFirstWritingTooltip, setShowFirstWritingTooltip] = useState(false);
  const [pendingTooltip, setPendingTooltip] = useState(false);

  // Check if coming from onboarding with first writing
  useEffect(() => {
    if (searchParams.get("firstWriting") === "true") {
      setPendingTooltip(true);
      // Remove param from URL without navigation
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Show tooltip after writings are loaded
  useEffect(() => {
    if (pendingTooltip && !loading && writings.length > 0) {
      setPendingTooltip(false);
      // Small delay for smooth animation after render
      const showTimer = setTimeout(() => {
        setShowFirstWritingTooltip(true);
      }, 300);
      // Auto-hide after 4 seconds
      const hideTimer = setTimeout(() => {
        setShowFirstWritingTooltip(false);
      }, 4300);
      return () => {
        clearTimeout(showTimer);
        clearTimeout(hideTimer);
      };
    }
  }, [pendingTooltip, loading, writings.length]);

  useEffect(() => {
    if (user) {
      Promise.all([
        getWritings(user.uid, 5),
        getWritings(user.uid, 50), // Get more writings for score calculation
        getUserStats(user.uid),
      ]).then(([recent, all, s]) => {
        setWritings(recent);
        setAllWritings(all);
        setStats(s);
        setLoading(false);
      });
    }
  }, [user]);

  // Calculate skill score from all writings
  const skillScore = useMemo(() => {
    return calculateWritingSkillScore(allWritings, stats?.currentStreak || 0);
  }, [allWritings, stats?.currentStreak]);

  useEffect(() => {
    if (user && profile && !dailyPrompts && !promptLoading) {
      setPromptLoading(true);
      const lang = profile.uiLanguage ?? "ja";
      // Try Firestore cache first (free), then Cloud Function (generates if needed)
      getDailyPromptsFromCache(lang)
        .then((cached) => {
          if (cached) {
            setDailyPrompts(cached);
            setPromptLoading(false);
          } else {
            return callGetDailyPrompts(lang).then((result) => {
              setDailyPrompts(result);
              setPromptLoading(false);
            });
          }
        })
        .catch((err) => {
          console.error("Failed to get daily prompts:", err);
          setPromptLoading(false);
        });
    }
  }, [user, profile, dailyPrompts, promptLoading]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  const locale = profile?.uiLanguage === "ko" ? "ko-KR" : "ja-JP";
  const today = new Date().toLocaleDateString(locale, {
    month: "long",
    day: "numeric",
    weekday: "long",
  });
  const activeMode = DAILY_MODE_KEYS.find((m) => m.key === activeTab)!.mode;

  return (
    <div className="space-y-8">
      <h1 className="font-serif text-3xl">{today}</h1>

      {/* Profile completion */}
      {!profile?.userType && (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium">{t("dashboard.profileBanner.title")}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {t("dashboard.profileBanner.description")}
            </p>
          </div>
          <Button size="sm" variant="outline" asChild className="self-start sm:self-auto">
            <Link to="/settings">{t("navigation.settings")}</Link>
          </Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        {/* Today's prompt: the primary action */}
        <section className="flex flex-col rounded-2xl border border-border bg-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-sans text-sm font-semibold tracking-normal">{t("dashboard.dailyPrompt.title")}</h2>
            <div className="inline-flex rounded-lg bg-muted p-0.5" role="group">
              {DAILY_MODE_KEYS.map(({ key, mode }) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={activeTab === key}
                  onClick={() => setActiveTab(key)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-[background-color,color,box-shadow] duration-150 ${
                    activeTab === key
                      ? "bg-card text-foreground shadow-[0_0_0_1px_var(--border)]"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {getModeLabel(mode)}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 flex-1">
            {promptLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                <span>{t("dashboard.dailyPrompt.loading")}</span>
              </div>
            ) : dailyPrompts ? (
              <>
                <p lang="en" className="font-serif text-xl leading-snug break-words sm:text-2xl">
                  {dailyPrompts[activeTab].prompt}
                </p>
                <p className="mt-3 text-sm text-muted-foreground">
                  <span className="tabular-nums">
                    {t("dashboard.dailyPrompt.recommendedWords", {
                      count: dailyPrompts[activeTab].recommendedWords,
                    })}
                  </span>
                  {dailyPrompts[activeTab].hint && (
                    <span className="mt-1 block">{dailyPrompts[activeTab].hint}</span>
                  )}
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">{t("dashboard.dailyPrompt.error")}</p>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <Button asChild size="lg">
              <Link
                to={`/write/${activeMode}`}
                state={dailyPrompts ? { dailyPrompt: dailyPrompts[activeTab] } : undefined}
              >
                <PenLine className="h-4 w-4" strokeWidth={1.75} />
                {t("dashboard.actions.startSameMode")}
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/write">{t("dashboard.modes.selectAnother")}</Link>
            </Button>
          </div>
        </section>

        <ScoreCard score={skillScore} />
      </div>

      {/* Recent writings */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-sans text-base font-semibold tracking-normal">{t("dashboard.recentLearning.title")}</h2>
          <Link
            to="/history"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            {t("dashboard.recentLearning.viewAll")}
          </Link>
        </div>

        {writings.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-border bg-card px-6 py-10">
            <p className="font-medium">{t("dashboard.recentLearning.empty")}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("dashboard.recentLearning.emptyDescription")}
            </p>
            <Button asChild className="mt-5">
              <Link to="/write">{t("dashboard.recentLearning.startWriting")}</Link>
            </Button>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card">
            {writings.map((w, index) => (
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
                    <span className="tabular-nums">{w.createdAt.toLocaleDateString(locale)}</span>
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  asChild
                  className="relative z-10 shrink-0 text-muted-foreground"
                >
                  <Link to={`/write/${w.mode}`} aria-label={`${t("dashboard.actions.retry")}: ${w.prompt}`}>
                    <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
                    <span className="hidden sm:inline">{t("dashboard.actions.retry")}</span>
                  </Link>
                </Button>

                {/* First writing hint */}
                {index === 0 && (
                  <div
                    role="status"
                    className={`pointer-events-none absolute -top-11 left-14 z-20 whitespace-nowrap rounded-lg bg-foreground px-3 py-2 text-sm text-background transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
                      showFirstWritingTooltip ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"
                    }`}
                  >
                    {showFirstWritingTooltip && t("dashboard.firstWritingTooltip")}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Feedback: inline on phones, a quiet floating button from sm up */}
      <div className="sm:hidden">
        <Button variant="outline" className="w-full" onClick={() => setFeedbackModalOpen(true)}>
          <MessageSquare className="h-4 w-4" strokeWidth={1.75} />
          {t("dashboard.feedbackButton")}
        </Button>
      </div>
      <button
        type="button"
        aria-label={t("dashboard.feedbackButton")}
        onClick={() => setFeedbackModalOpen(true)}
        className="fixed bottom-6 right-6 z-40 hidden h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-[0_4px_16px_rgb(0_0_0/0.08)] transition-[color,transform] duration-150 hover:text-foreground active:scale-[0.95] sm:flex"
      >
        <MessageSquare className="h-5 w-5" strokeWidth={1.75} />
      </button>

      <FeedbackModal open={feedbackModalOpen} onOpenChange={setFeedbackModalOpen} />
    </div>
  );
}
