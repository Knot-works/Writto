import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { callSubmitFeedback, type FeedbackCategory } from "@/lib/functions";
import { Analytics } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogPortal } from "@/components/ui/dialog";
import { Dialog as DialogPrimitive } from "radix-ui";
import { Check, Loader2 } from "lucide-react";

const MODAL_OVERLAY_CLASS =
  "fixed inset-0 z-50 bg-black/40 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0";
const MODAL_CONTENT_CLASS =
  "fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-border bg-card shadow-[0_24px_64px_-16px_rgb(0_0_0/0.2)] outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-[0.97] data-[state=open]:zoom-in-[0.97]";

const MAX_CONTENT_LENGTH = 500;
const CATEGORIES: FeedbackCategory[] = ["bug", "feature", "other"];

interface FeedbackModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FeedbackModal({ open, onOpenChange }: FeedbackModalProps) {
  const { t } = useTranslation("app");
  const [category, setCategory] = useState<FeedbackCategory>("feature");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = async () => {
    if (!content.trim()) return;

    setSubmitting(true);
    setError(null);
    try {
      await callSubmitFeedback({ category, content: content.trim() });
      Analytics.feedbackSent(category);
      setSubmitted(true);
      setTimeout(() => {
        onOpenChange(false);
        // Reset state after modal closes
        setTimeout(() => {
          setCategory("feature");
          setContent("");
          setSubmitted(false);
          setError(null);
        }, 300);
      }, 1500);
    } catch (err: unknown) {
      console.error("Failed to submit feedback:", err);
      // Check if rate limit error
      if (
        err != null &&
        typeof err === "object" &&
        "code" in err &&
        (err as { code: string }).code === "functions/resource-exhausted"
      ) {
        setError(t("feedback.rateLimit"));
      } else {
        setError(t("feedback.error.message"));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetry = () => {
    setError(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogPrimitive.Overlay className={MODAL_OVERLAY_CLASS} />
        <DialogPrimitive.Content
          className={MODAL_CONTENT_CLASS}
          aria-describedby="feedback-description"
          onOpenAutoFocus={(e) => {
            // Start in the text field rather than on the first category
            e.preventDefault();
            textareaRef.current?.focus();
          }}
        >
          {submitted ? (
            /* Success State */
            <div className="p-6 sm:p-8" role="status">
              <DialogPrimitive.Title className="flex items-center gap-2 font-serif text-2xl">
                <Check className="size-5 text-primary" strokeWidth={2} aria-hidden="true" />
                {t("feedback.success.title")}
              </DialogPrimitive.Title>
              <p id="feedback-description" className="mt-1 text-sm text-muted-foreground">
                {t("feedback.success.message")}
              </p>
            </div>
          ) : error ? (
            /* Error State */
            <div className="p-6 sm:p-8" role="alert">
              <DialogPrimitive.Title className="font-serif text-2xl">{t("feedback.error.title")}</DialogPrimitive.Title>
              <p id="feedback-description" className="mt-1 text-sm text-muted-foreground">
                {error}
              </p>
              <Button variant="outline" onClick={handleRetry} className="mt-6">
                {t("feedback.error.backToEdit")}
              </Button>
            </div>
          ) : (
            /* Form State */
            <div className="p-6 sm:p-8">
              <DialogPrimitive.Title className="font-serif text-2xl">{t("feedback.title")}</DialogPrimitive.Title>
              <p id="feedback-description" className="mt-1 text-sm text-muted-foreground">
                {t("feedback.subtitle")}
              </p>

              {/* Category */}
              <div role="group" className="mt-6 flex gap-1 rounded-lg bg-muted p-1">
                {CATEGORIES.map((key) => {
                  const selected = category === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setCategory(key)}
                      className={`h-9 flex-auto whitespace-nowrap rounded-md px-2 text-[13px] font-medium transition-[color,background-color,box-shadow] duration-150 sm:text-sm ${
                        selected
                          ? "bg-card text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.08)]"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {t(`feedback.categories.${key}`)}
                    </button>
                  );
                })}
              </div>

              {/* Content */}
              <Textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => setContent(e.target.value.slice(0, MAX_CONTENT_LENGTH))}
                placeholder={t(`feedback.placeholders.${category}`)}
                aria-label={t("feedback.title")}
                className="mt-4 min-h-[160px] resize-none"
              />
              <p className="mt-2 text-right text-xs tabular-nums text-muted-foreground">
                {content.length}/{MAX_CONTENT_LENGTH}
              </p>

              <Button onClick={handleSubmit} disabled={!content.trim() || submitting} className="mt-4 h-11 w-full">
                {submitting && <Loader2 className="size-4 animate-spin" />}
                {submitting ? t("feedback.submitting") : t("feedback.submit")}
              </Button>
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
