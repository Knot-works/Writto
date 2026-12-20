import { useState, useEffect, useCallback, useRef, Suspense, lazy } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth-context";
import { useToken } from "@/contexts/token-context";
import { useUpgradeModal } from "@/contexts/upgrade-modal-context";
import { useGrading } from "@/contexts/grading-context";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { useTypeLabels } from "@/lib/translations";
import { callGeneratePrompt, isRateLimitError } from "@/lib/functions";
import { Analytics } from "@/lib/firebase";
import { getEstimatedRemaining } from "@/lib/rate-limits";
import { toast } from "sonner";
import { DictionaryPanel } from "@/components/writing/dictionary-panel";

// Lazy load OcrInput to avoid loading pdfjs-dist (~1.3MB) until needed
const OcrInput = lazy(() => import("@/components/writing/ocr-input").then(m => ({ default: m.OcrInput })));
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Send,
  RefreshCw,
  ArrowLeft,
  Loader2,
  BookOpen,
  ChevronDown,
  Keyboard,
  Camera,
} from "lucide-react";
import type { WritingMode } from "@/types";

function NoticeToast({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="w-[360px] rounded-xl border border-border bg-popover p-4 shadow-[0_8px_24px_rgb(0_0_0/0.08)]">
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      {action && (
        <Button size="sm" className="mt-3 w-full" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
}

function prefersSidePanel() {
  return typeof window === "undefined" || window.matchMedia("(min-width: 1024px)").matches;
}

export default function WritingPage() {
  const { t } = useTranslation("app");
  const { getModeLabel } = useTypeLabels();
  const { user, profile } = useAuth();
  const { tokenUsage } = useToken();
  const { open: openUpgradeModal } = useUpgradeModal();
  const { startGrading } = useGrading();
  const navigate = useNavigate();
  const location = useLocation();
  const { mode: modeParam } = useParams<{ mode: string }>();
  const mode = modeParam as WritingMode;

  // Accept daily prompt from dashboard navigation state
  const dailyPrompt = (location.state as { dailyPrompt?: { prompt: string; hint: string; recommendedWords: number; exampleJa?: string } })?.dailyPrompt;

  const [prompt, setPrompt] = useState(dailyPrompt?.prompt || "");
  const [hint, setHint] = useState(dailyPrompt?.hint || "");
  const [recommendedWords, setRecommendedWords] = useState(dailyPrompt?.recommendedWords || 80);
  const [exampleJa, setExampleJa] = useState(dailyPrompt?.exampleJa || "");
  const [keywords, setKeywords] = useState<string[]>([]);
  const [showExample, setShowExample] = useState(false);
  const [userAnswer, setUserAnswer] = useState("");
  const [customInput, setCustomInput] = useState("");
  const [hobbyTopic, setHobbyTopic] = useState("");
  const [generating, setGenerating] = useState(false);
  const [dictOpen, setDictOpen] = useState(prefersSidePanel);
  const [inputMode, setInputMode] = useState<"typing" | "ocr">("typing");
  const [dictSearchTrigger, setDictSearchTrigger] = useState<{ word: string; timestamp: number } | undefined>();

  // Ref-based guards to prevent race conditions on rapid clicks
  const isGeneratingRef = useRef(false);
  const rateLimitHitRef = useRef(false);

  // State for submitting to trigger re-render and disable unsaved changes warning
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Calculate remaining gradings based on token budget
  const tokensRemaining = tokenUsage ? tokenUsage.tokenLimit - tokenUsage.tokensUsed : 0;
  const gradingRemaining = tokenUsage ? getEstimatedRemaining(tokensRemaining, "gradeWriting") : 999;
  const gradingLimitReached = gradingRemaining <= 0;

  const wordCount = userAnswer.trim()
    ? userAnswer.trim().split(/\s+/).length
    : 0;

  // Warn user when navigating away with unsaved content
  const hasUnsavedContent = userAnswer.trim().length > 0 && !isSubmitting;
  const { UnsavedChangesDialog } = useUnsavedChanges({
    hasUnsavedChanges: hasUnsavedContent,
    message: t("writing.mode.unsavedWarning"),
  });

  const generatePrompt = useCallback(async (topicOverride?: string) => {
    if (!profile || isGeneratingRef.current || rateLimitHitRef.current) return;
    isGeneratingRef.current = true;
    setGenerating(true);
    setShowExample(false);
    try {
      // For expression mode, always pass the customInput (expression to practice)
      // For hobby mode with topic override, pass the topicOverride
      // For other modes, pass topicOverride if provided
      const inputToPass = mode === "expression" ? customInput : topicOverride;
      const result = await callGeneratePrompt(profile, mode, inputToPass, profile.uiLanguage);
      setPrompt(result.prompt);
      setHint(result.hint);
      setRecommendedWords(result.recommendedWords);
      setExampleJa(result.exampleJa || "");
      setKeywords(result.keywords || []);
      Analytics.promptGenerated(mode);
    } catch (error) {
      console.error("Failed to generate prompt:", error);
      Analytics.errorOccurred({ type: "prompt_generation", message: String(error), location: "generatePrompt" });
      if (isRateLimitError(error)) {
        rateLimitHitRef.current = true;
        toast.custom(
          () => (
            <NoticeToast
              title={t("writing.mode.rateLimitReached")}
              description={t("writing.mode.upgradePrompt")}
            />
          ),
          { duration: 4000 }
        );
        openUpgradeModal();
      } else {
        toast.error(t("writing.mode.promptGenerationFailed"));
      }
    } finally {
      isGeneratingRef.current = false;
      setGenerating(false);
    }
  }, [profile, mode, customInput, openUpgradeModal]);

  useEffect(() => {
    if (profile && mode !== "custom" && mode !== "expression" && !dailyPrompt) {
      generatePrompt();
    }
  }, [profile, mode, generatePrompt, dailyPrompt]);

  const handleCustomSubmit = async () => {
    if (!customInput.trim() || !profile || isGeneratingRef.current || rateLimitHitRef.current) return;
    isGeneratingRef.current = true;
    setGenerating(true);
    setShowExample(false);
    try {
      const result = await callGeneratePrompt(profile, mode, customInput, profile.uiLanguage);
      setPrompt(result.prompt);
      setHint(result.hint);
      setRecommendedWords(result.recommendedWords);
      setExampleJa(result.exampleJa || "");
      setKeywords(result.keywords || []);
    } catch (error) {
      console.error("Failed to generate prompt:", error);
      if (isRateLimitError(error)) {
        rateLimitHitRef.current = true;
        toast.custom(
          () => (
            <NoticeToast
              title={t("writing.mode.rateLimitReached")}
              description={t("writing.mode.upgradePrompt")}
            />
          ),
          { duration: 4000 }
        );
        openUpgradeModal();
      } else {
        toast.error(t("writing.mode.promptGenerationFailed"));
      }
    } finally {
      isGeneratingRef.current = false;
      setGenerating(false);
    }
  };

  const handleSubmit = () => {
    if (!user || !profile || !userAnswer.trim() || !prompt || isSubmitting || rateLimitHitRef.current) return;

    // Start grading in background (non-blocking)
    startGrading({
      userId: user.uid,
      profile,
      mode,
      prompt,
      promptHint: hint,
      recommendedWords,
      userAnswer,
      wordCount,
    });

    // Set submitting state to disable unsaved changes warning, then navigate
    setIsSubmitting(true);
  };

  // Navigate after isSubmitting state change to ensure warning is disabled
  useEffect(() => {
    if (isSubmitting) {
      navigate("/write/result/pending");
    }
  }, [isSubmitting, navigate]);

  return (
    <div className="flex gap-8">
      {/* Main Writing Area */}
      <div className="min-w-0 flex-1 space-y-8">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="-ml-2 gap-1.5">
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            {t("common.back")}
          </Button>
          <h1 className="min-w-0 flex-1 truncate font-serif text-2xl">{getModeLabel(mode)}</h1>
          {!dictOpen && (
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setDictOpen(true)}>
              <BookOpen className="h-4 w-4" strokeWidth={1.75} />
              <span className="hidden sm:inline">{t("writing.mode.dictionary")}</span>
            </Button>
          )}
        </div>

        {/* Custom/Expression Input */}
        {(mode === "custom" || mode === "expression") && !prompt && (
          <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <label htmlFor="custom-input" className="text-sm font-medium">
              {mode === "expression"
                ? t("writing.mode.expressionInputLabel")
                : t("writing.mode.customInputLabel")}
            </label>
            <div className="mt-3 flex gap-2">
              <Input
                id="custom-input"
                placeholder={
                  mode === "expression"
                    ? t("writing.mode.expressionPlaceholder")
                    : t("writing.mode.customPlaceholder")
                }
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && handleCustomSubmit()}
                maxLength={500}
                className="h-10"
              />
              <Button
                onClick={handleCustomSubmit}
                disabled={!customInput.trim() || generating}
                className="h-10 min-w-20"
              >
                {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : t("common.submit")}
              </Button>
            </div>
          </section>
        )}

        {/* Prompt */}
        {(prompt || generating) && (
          <section aria-busy={generating} className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">{t("writing.mode.prompt")}</p>
              {mode !== "custom" && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => generatePrompt()}
                  disabled={generating}
                  className="-mr-2 gap-1.5 text-muted-foreground"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${generating ? "animate-spin" : ""}`} strokeWidth={1.75} />
                  {t("writing.mode.differentPrompt")}
                </Button>
              )}
            </div>

            {generating ? (
              <div className="mt-3 space-y-2" role="status">
                <span className="sr-only">{t("writing.mode.generatingPrompt")}</span>
                <div className="skeleton h-6 w-11/12" />
                <div className="skeleton h-6 w-2/3" />
                <div className="skeleton mt-4 h-4 w-32" />
              </div>
            ) : (
              <>
                <p className="mt-2 font-serif text-xl leading-relaxed sm:text-[1.375rem]">{prompt}</p>

                <p className="mt-4 text-sm tabular-nums text-muted-foreground">
                  {t("writing.mode.recommendedWords", { count: recommendedWords })}
                </p>
                {hint && <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{hint}</p>}

                {/* Keywords */}
                {keywords.length > 0 && (
                  <div className="mt-4 border-t border-border pt-4">
                    <p className="text-sm text-muted-foreground">{t("writing.mode.usefulExpressions")}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {keywords.map((keyword, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setDictOpen(true);
                            setDictSearchTrigger({ word: keyword, timestamp: Date.now() });
                          }}
                          className="rounded-lg border border-border bg-background px-2.5 py-1 text-sm transition-colors duration-150 hover:border-foreground/20 hover:bg-muted"
                          title={t("writing.mode.clickToSearch")}
                        >
                          {keyword}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Japanese Example Toggle */}
                {exampleJa && (
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => setShowExample(!showExample)}
                      aria-expanded={showExample}
                      className="-ml-2 flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
                    >
                      {showExample ? t("writing.mode.hideExample") : t("writing.mode.showExample")}
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform duration-200 ${showExample ? "rotate-180" : ""}`}
                        strokeWidth={1.75}
                      />
                    </button>
                    {showExample && (
                      <div className="mt-2 rounded-xl bg-muted/70 p-4">
                        <p className="text-xs text-muted-foreground">{t("writing.mode.referenceExample")}</p>
                        <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed">{exampleJa}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Hobby Topic Customization */}
                {mode === "hobby" && (
                  <div className="mt-4 border-t border-border pt-4">
                    <label htmlFor="hobby-topic" className="text-sm text-muted-foreground">
                      {t("writing.mode.hobbyTopicLabel")}
                    </label>
                    <div className="mt-2 flex gap-2">
                      <Input
                        id="hobby-topic"
                        placeholder={t("writing.mode.hobbyTopicPlaceholder")}
                        value={hobbyTopic}
                        onChange={(e) => setHobbyTopic(e.target.value)}
                        onKeyDown={(e) =>
                          e.key === "Enter" &&
                          !e.nativeEvent.isComposing &&
                          hobbyTopic.trim() &&
                          generatePrompt(hobbyTopic)
                        }
                        maxLength={500}
                        className="h-9 text-sm"
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-9 shrink-0"
                        onClick={() => generatePrompt(hobbyTopic)}
                        disabled={generating || !hobbyTopic.trim()}
                      >
                        {t("common.generate")}
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* Answer */}
        {prompt && (
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <h2 className="font-sans text-sm font-semibold tracking-normal">{t("writing.mode.yourAnswer")}</h2>
                <div className="flex rounded-lg border border-border bg-muted/60 p-0.5" role="group">
                  <button
                    type="button"
                    aria-pressed={inputMode === "typing"}
                    onClick={() => setInputMode("typing")}
                    className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-150 ${
                      inputMode === "typing"
                        ? "bg-card text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.06)]"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Keyboard className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {t("writing.mode.inputTyping")}
                  </button>
                  <button
                    type="button"
                    aria-pressed={inputMode === "ocr"}
                    onClick={() => {
                      if (tokenUsage?.plan === "pro") {
                        setInputMode("ocr");
                      } else {
                        toast.custom(
                          (toastId) => (
                            <NoticeToast
                              title={t("writing.mode.ocrProOnly")}
                              description={t("writing.mode.ocrUpgradeDescription")}
                              action={{
                                label: t("common.learnMore"),
                                onClick: () => {
                                  toast.dismiss(toastId);
                                  openUpgradeModal();
                                },
                              }}
                            />
                          ),
                          { duration: 5000 }
                        );
                      }
                    }}
                    className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-150 ${
                      inputMode === "ocr"
                        ? "bg-card text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.06)]"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Camera className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {t("writing.mode.inputOcr")}
                    {tokenUsage?.plan !== "pro" && (
                      <span className="rounded border border-border px-1 text-[10px] leading-4 text-muted-foreground">
                        Pro
                      </span>
                    )}
                  </button>
                </div>
              </div>
              {inputMode === "typing" && (
                <span
                  aria-live="polite"
                  className={`text-sm tabular-nums ${
                    wordCount >= recommendedWords ? "font-medium text-primary" : "text-muted-foreground"
                  }`}
                >
                  {t("writing.mode.wordCount", { count: wordCount, recommended: recommendedWords })}
                </span>
              )}
            </div>

            {inputMode === "ocr" ? (
              <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
                <Suspense
                  fallback={
                    <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {t("writing.mode.ocrLoading")}
                    </div>
                  }
                >
                  <OcrInput
                    onComplete={(text) => {
                      setUserAnswer(text);
                      setInputMode("typing");
                      toast.success(t("writing.mode.ocrSuccess"));
                    }}
                    onCancel={() => setInputMode("typing")}
                  />
                </Suspense>
              </div>
            ) : (
              <>
                <Textarea
                  aria-label={t("writing.mode.yourAnswer")}
                  placeholder={t("writing.mode.answerPlaceholder")}
                  value={userAnswer}
                  onChange={(e) => setUserAnswer(e.target.value)}
                  rows={12}
                  maxLength={5000}
                  lang="en"
                  className="min-h-[320px] resize-none rounded-2xl border-border bg-card px-5 py-4 text-[17px] leading-[1.9] shadow-none focus-visible:border-primary/50 focus-visible:ring-primary/15 md:text-[17px]"
                />
                <div className="flex justify-end">
                  <Button
                    onClick={gradingLimitReached ? openUpgradeModal : handleSubmit}
                    disabled={wordCount < 5}
                    className="gap-2"
                    size="lg"
                  >
                    <Send className="h-4 w-4" strokeWidth={1.75} />
                    {t("writing.mode.submitForGrading")}
                  </Button>
                </div>
              </>
            )}
          </section>
        )}
      </div>

      {/* Dictionary Side Panel — desktop: sticky side column, mobile: slide-over */}
      {dictOpen && (
        <>
          {/* Mobile overlay backdrop */}
          <div
            className="fixed inset-0 z-40 bg-black/20 lg:hidden"
            onClick={() => setDictOpen(false)}
          />

          {/* Panel */}
          <aside
            className={[
              "z-50 flex flex-col overflow-hidden border border-border bg-card shadow-[0_16px_48px_-12px_rgb(0_0_0/0.18)]",
              // Mobile: fixed slide-in from right
              "fixed inset-y-0 right-0 w-[min(340px,90vw)] rounded-l-2xl lg:rounded-2xl",
              // Desktop: sticky side column
              "lg:relative lg:inset-auto lg:w-[360px] lg:shrink-0 lg:shadow-none",
              "lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)]",
            ].join(" ")}
          >
            <DictionaryPanel
              onClose={() => setDictOpen(false)}
              searchTrigger={dictSearchTrigger}
            />
          </aside>
        </>
      )}

      {/* Unsaved changes confirmation dialog */}
      <UnsavedChangesDialog />
    </div>
  );
}
