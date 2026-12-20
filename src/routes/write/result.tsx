import { useState, useEffect, useCallback } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth-context";
import { useGrading } from "@/contexts/grading-context";
import { useToken } from "@/contexts/token-context";
import { useUpgradeModal } from "@/contexts/upgrade-modal-context";
import { useTypeLabels } from "@/lib/translations";
import { getWriting } from "@/lib/firestore";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { RankBadge } from "@/components/writing/rank-badge";
import { ChatPanel } from "@/components/writing/chat-panel";
import { SentenceFeedback } from "@/components/writing/sentence-feedback";
import { StructureAnalysis } from "@/components/writing/structure-analysis";
import { LearningPoints } from "@/components/writing/learning-points";
import { SelectionPopover } from "@/components/ui/selection-popover";
import { GradingInProgress } from "@/components/writing/grading-in-progress";
import { ArrowLeft, PenLine, Copy, Check, MessageCircle, Volume2, Square } from "lucide-react";
import type { Writing, Improvement } from "@/types";

export default function ResultPage() {
  const { t } = useTranslation("app");
  const { getModeLabel } = useTypeLabels();
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  // Grading context for pre-fetch flow
  const { status: gradingStatus, result: gradingResult, isRateLimit, reset: resetGrading } = useGrading();
  const { refresh: refreshTokenUsage } = useToken();
  const { open: openUpgradeModal } = useUpgradeModal();

  const [writing, setWriting] = useState<Writing | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [chatOpen, setChatOpen] = useState(false); // Start closed on mobile
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Handle grading context for "pending" route
  const isPending = id === "pending";

  // When grading completes, update URL and set writing
  useEffect(() => {
    if (!isPending) return;

    if (gradingStatus === "success" && gradingResult) {
      // Grading completed - update URL without navigation (replace history)
      window.history.replaceState(null, "", `/write/result/${gradingResult.writingId}`);
      // Set the writing data from context
      setWriting({
        id: gradingResult.writingId,
        mode: gradingResult.mode,
        prompt: gradingResult.prompt,
        promptHint: gradingResult.promptHint,
        recommendedWords: gradingResult.recommendedWords,
        userAnswer: gradingResult.userAnswer,
        feedback: gradingResult.feedback,
        wordCount: gradingResult.wordCount,
        createdAt: new Date(),
      });
      setLoading(false);
      // Reset grading context for next use
      resetGrading();
    } else if (gradingStatus === "error") {
      // Grading failed - show error and redirect back
      if (isRateLimit) {
        refreshTokenUsage();
        toast.custom(
          () => (
            <div className="w-[360px] max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-popover p-4 shadow-[0_8px_24px_rgb(0_0_0/0.08)]">
              <p className="text-sm font-medium">{t("writing.mode.rateLimitReached")}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t("writing.mode.upgradePrompt")}</p>
            </div>
          ),
          { duration: 4000 }
        );
        openUpgradeModal();
      } else {
        toast.error(t("writing.result.gradingFailed"));
      }
      resetGrading();
      navigate("/write", { replace: true });
    }
  }, [isPending, gradingStatus, gradingResult, isRateLimit, resetGrading, refreshTokenUsage, openUpgradeModal, navigate]);

  // Load writing from Firestore for direct URL access
  useEffect(() => {
    if (!user || !id || isPending) return;

    // Check localStorage fallback first (for MVP without Firebase)
    if (id.startsWith("local-")) {
      const stored = localStorage.getItem(`writing-${id}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        setWriting({
          ...parsed,
          createdAt: new Date(parsed.createdAt),
        });
      }
      setLoading(false);
      return;
    }

    getWriting(user.uid, id)
      .then((w) => {
        setWriting(w);
        setLoading(false);
      })
      .catch(() => {
        // Fallback to localStorage
        const stored = localStorage.getItem(`writing-${id}`);
        if (stored) {
          const parsed = JSON.parse(stored);
          setWriting({
            ...parsed,
            createdAt: new Date(parsed.createdAt),
          });
        }
        setLoading(false);
      });
  }, [user, id, isPending]);

  const handleCopyModelAnswer = () => {
    if (!writing?.feedback.modelAnswer) return;
    navigator.clipboard.writeText(writing.feedback.modelAnswer);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSpeak = () => {
    if (!writing?.feedback.modelAnswer) return;

    if (isSpeaking) {
      speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(writing.feedback.modelAnswer);
    utterance.lang = "en-US";
    utterance.rate = 0.9; // Slightly slower for learning

    // Try to find a good English voice
    const voices = speechSynthesis.getVoices();
    const englishVoice = voices.find(
      (v) => v.lang.startsWith("en") && v.name.includes("Female")
    ) || voices.find((v) => v.lang.startsWith("en-US"));
    if (englishVoice) {
      utterance.voice = englishVoice;
    }

    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    speechSynthesis.speak(utterance);
  };

  // Handle asking about a specific improvement
  const handleAskAboutImprovement = useCallback(
    (index: number, improvement: Improvement) => {
      // Open chat panel if closed
      setChatOpen(true);
      // Trigger the chat panel to ask about this improvement
      setTimeout(() => {
        const panel = document.getElementById("chat-panel") as HTMLElement & {
          askAboutImprovement?: (index: number, improvement: Improvement) => void;
        };
        panel?.askAboutImprovement?.(index, improvement);
      }, 100);
    },
    []
  );

  // Handle asking about selected text
  const handleAskAboutSelection = useCallback(
    (selectedText: string) => {
      // Open chat panel if closed
      setChatOpen(true);
      // Trigger the chat panel to ask about this selection
      setTimeout(() => {
        const panel = document.getElementById("chat-panel") as HTMLElement & {
          askAboutSelection?: (text: string) => void;
        };
        panel?.askAboutSelection?.(selectedText);
      }, 100);
    },
    []
  );

  // Show grading-in-progress UI for pending state
  if (isPending && gradingStatus === "loading") {
    return <GradingInProgress />;
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-8" aria-busy="true">
        <div className="flex items-center justify-between">
          <div className="skeleton h-8 w-24" />
          <div className="skeleton h-4 w-28" />
        </div>
        <div className="rounded-2xl border border-border bg-card">
          <div className="space-y-2 border-b border-border px-6 py-4">
            <div className="skeleton h-3 w-10" />
            <div className="skeleton h-4 w-3/4" />
          </div>
          <div className="flex items-end gap-10 px-6 py-5">
            <div className="skeleton h-11 w-14" />
            <div className="grid flex-1 grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="skeleton h-10 w-10" />
              ))}
            </div>
          </div>
        </div>
        <div className="space-y-3">
          <div className="skeleton h-5 w-32" />
          <div className="space-y-3 rounded-2xl border border-border bg-card p-6">
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-11/12" />
            <div className="skeleton h-4 w-4/5" />
          </div>
        </div>
      </div>
    );
  }

  if (!writing) {
    return (
      <div className="mx-auto max-w-3xl">
        <Button variant="ghost" size="sm" className="-ml-2 text-muted-foreground" onClick={() => navigate(-1)}>
          <ArrowLeft className="size-4" strokeWidth={1.75} />
          {t("common.back")}
        </Button>
        <div className="mt-8">
          <p className="font-medium">{t("writing.result.notFound")}</p>
          <Button asChild className="mt-4">
            <Link to="/write">{t("writing.result.tryNewPrompt")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  const { feedback } = writing;
  const axes = [
    { key: "grammar", rank: feedback.grammarRank },
    { key: "vocabulary", rank: feedback.vocabularyRank },
    { key: "structure", rank: feedback.structureRank },
    { key: "content", rank: feedback.contentRank },
  ] as const;

  return (
    <div className="flex justify-center gap-6">
      {/* Main column */}
      <div className="w-full min-w-0 max-w-3xl flex-1 space-y-10 pb-10">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" className="-ml-2 text-muted-foreground" onClick={() => navigate("/dashboard")}>
            <ArrowLeft className="size-4" strokeWidth={1.75} />
            {t("writing.result.toHome")}
          </Button>
          <p className="ml-auto truncate text-sm tabular-nums text-muted-foreground">
            {getModeLabel(writing.mode)}・{t("common.wordCount", { count: writing.wordCount })}
          </p>
          {!chatOpen && (
            <Button
              variant="outline"
              size="sm"
              aria-label={t("writing.result.askQuestion")}
              onClick={() => setChatOpen(true)}
            >
              <MessageCircle className="size-4" strokeWidth={1.75} />
              <span className="hidden sm:inline">{t("writing.result.askQuestion")}</span>
            </Button>
          )}
        </div>

        {/* Prompt and ranks */}
        <section className="rounded-2xl border border-border bg-card">
          <div className="border-b border-border px-5 py-4 sm:px-6">
            <p className="text-xs text-muted-foreground">{t("writing.result.prompt")}</p>
            <p lang="en" className="mt-1 text-[15px] font-medium leading-snug">
              {writing.prompt}
            </p>
          </div>

          <div className="flex items-end gap-6 px-5 py-5 sm:gap-10 sm:px-6">
            <RankBadge rank={feedback.overallRank} size="lg" label={t("writing.result.overall")} />
            <dl className="grid flex-1 grid-cols-4 gap-2 sm:flex sm:flex-none sm:gap-10">
              {axes.map(({ key, rank }) => (
                <div key={key} className="flex flex-col gap-1.5">
                  <dt className="text-xs text-muted-foreground">{t(`types.skills.${key}`)}</dt>
                  <dd>
                    <RankBadge rank={rank} size="md" />
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {feedback.summary && (
            <p className="border-t border-border px-5 py-4 text-[15px] leading-relaxed sm:px-6">
              {feedback.summary}
            </p>
          )}
        </section>

        {/* Your answer with corrections */}
        <SentenceFeedback
          userAnswer={writing.userAnswer}
          improvements={feedback.improvements}
          onAskAbout={handleAskAboutImprovement}
          onAskAboutSelection={handleAskAboutSelection}
        />

        {/* Structure */}
        {feedback.structureAnalysis && (
          <StructureAnalysis
            userAnswer={writing.userAnswer}
            structureAnalysis={feedback.structureAnalysis}
            onAskAboutSelection={handleAskAboutSelection}
          />
        )}

        {/* Words and expressions to save */}
        <LearningPoints vocabularyItems={feedback.vocabularyItems} sourcePrompt={writing.prompt} />

        {/* Model answer */}
        <section>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-sans text-base font-semibold tracking-normal">{t("writing.result.modelAnswer")}</h2>
            <div className="-mr-2 flex gap-1">
              <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={handleSpeak}>
                {isSpeaking ? (
                  <>
                    <Square className="size-4" strokeWidth={1.75} />
                    {t("writing.result.stop")}
                  </>
                ) : (
                  <>
                    <Volume2 className="size-4" strokeWidth={1.75} />
                    {t("writing.result.play")}
                  </>
                )}
              </Button>
              <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={handleCopyModelAnswer}>
                {copied ? (
                  <>
                    <Check className="size-4" strokeWidth={1.75} />
                    {t("writing.result.copied")}
                  </>
                ) : (
                  <>
                    <Copy className="size-4" strokeWidth={1.75} />
                    {t("writing.result.copy")}
                  </>
                )}
              </Button>
            </div>
          </div>
          <div className="mt-3 rounded-2xl border border-border bg-card px-5 py-4 sm:px-6 sm:py-5">
            <SelectionPopover onAsk={handleAskAboutSelection}>
              <p lang="en" className="select-text whitespace-pre-wrap text-base leading-[1.9] sm:text-[17px]">
                {feedback.modelAnswer}
              </p>
            </SelectionPopover>
          </div>
        </section>

        {/* Next step */}
        <div className="flex flex-col-reverse gap-2 border-t border-border pt-8 sm:flex-row sm:justify-end">
          <Button variant="outline" size="lg" onClick={() => navigate(`/write/${writing.mode}`)}>
            <PenLine className="size-4" strokeWidth={1.75} />
            {t("writing.result.practicesSameMode")}
          </Button>
          <Button size="lg" onClick={() => navigate("/write")}>
            {t("writing.result.nextChallenge")}
          </Button>
        </div>
      </div>

      {/* Chat side panel */}
      {chatOpen && (
        <>
          {/* Mobile backdrop */}
          <div
            className="fixed inset-0 z-40 bg-black/30 lg:hidden"
            onClick={() => setChatOpen(false)}
          />

          <aside
            className={[
              "z-50 flex flex-col overflow-hidden border border-border bg-card",
              // Mobile: fixed sheet from the right
              "fixed inset-y-0 right-0 w-[min(360px,calc(100vw-2.5rem))] rounded-l-2xl shadow-[0_24px_64px_-16px_rgb(0_0_0/0.25)]",
              // Desktop: sticky side column
              "lg:sticky lg:top-24 lg:inset-auto lg:w-[360px] lg:max-h-[calc(100vh-7rem)] lg:shrink-0 lg:self-start lg:rounded-2xl lg:shadow-none",
            ].join(" ")}
          >
            <ChatPanel
              writingContext={{
                prompt: writing.prompt,
                userAnswer: writing.userAnswer,
                feedback: writing.feedback,
              }}
              onClose={() => setChatOpen(false)}
              lang={profile?.uiLanguage === "ko" ? "ko" : profile?.explanationLang}
            />
          </aside>
        </>
      )}
    </div>
  );
}
