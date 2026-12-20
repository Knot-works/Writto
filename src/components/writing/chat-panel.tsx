import { useState, useCallback, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { callAskFollowUp, isRateLimitError } from "@/lib/functions";
import { useUpgradeModal } from "@/contexts/upgrade-modal-context";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Send, Loader2, X } from "lucide-react";
import type { WritingFeedback, Improvement, ChatMessage } from "@/types";

interface ChatPanelProps {
  writingContext: {
    prompt: string;
    userAnswer: string;
    feedback: WritingFeedback;
  };
  onClose?: () => void;
  lang?: "ja" | "en" | "ko";
}

export function ChatPanel({ writingContext, onClose, lang = "ja" }: ChatPanelProps) {
  const { t } = useTranslation("app");
  const { open: openUpgradeModal } = useUpgradeModal();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [pendingContext, setPendingContext] = useState<{
    index: number;
    improvement: Improvement;
  } | null>(null);
  const [selectedTextContext, setSelectedTextContext] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isSendingRef = useRef(false);

  // Scroll to bottom when new messages arrive (within the messages container only)
  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [messages]);

  // Handle sending a message
  const handleSend = useCallback(async () => {
    const trimmedInput = input.trim();
    if (!trimmedInput || sending || isSendingRef.current) return;
    isSendingRef.current = true;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmedInput,
      timestamp: new Date(),
      context: pendingContext
        ? {
            type: "improvement",
            improvementIndex: pendingContext.index,
            original: pendingContext.improvement.original,
            suggested: pendingContext.improvement.suggested,
          }
        : selectedTextContext
        ? {
            type: "selection",
            original: selectedTextContext,
            suggested: "",
            improvementIndex: -1,
          }
        : undefined,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setPendingContext(null);
    setSelectedTextContext(null);
    setSending(true);

    try {
      const conversationHistory = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      // Build the question with selection context if present
      const questionWithContext = selectedTextContext
        ? `${t("chat.questionAboutSelection", { text: selectedTextContext })}\n\n${trimmedInput}`
        : trimmedInput;

      const response = await callAskFollowUp({
        writingContext: {
          prompt: writingContext.prompt,
          userAnswer: writingContext.userAnswer,
          modelAnswer: writingContext.feedback.modelAnswer,
          improvements: writingContext.feedback.improvements,
        },
        question: questionWithContext,
        conversationHistory,
        improvementContext: pendingContext
          ? {
              index: pendingContext.index,
              original: pendingContext.improvement.original,
              suggested: pendingContext.improvement.suggested,
              explanation: pendingContext.improvement.explanation,
            }
          : undefined,
        lang,
      });

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: response.answer,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      if (isRateLimitError(err)) {
        toast.custom(
          () => (
            <div className="w-[360px] max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-popover p-4 shadow-[0_8px_24px_rgb(0_0_0/0.08)]">
              <p className="text-sm font-medium">{t("chat.rateLimitReached")}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t("chat.rateLimitUpgrade")}</p>
            </div>
          ),
          { duration: 4000 }
        );
        openUpgradeModal();
      } else {
        toast.error(t("chat.sendError"));
      }
      // Remove the user message on error
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      isSendingRef.current = false;
      setSending(false);
    }
  }, [input, sending, messages, writingContext, pendingContext, lang, openUpgradeModal]);

  // Set context for asking about a specific improvement
  const askAboutImprovement = useCallback(
    (index: number, improvement: Improvement) => {
      setPendingContext({ index, improvement });
      setInput(`「${improvement.original}」→「${improvement.suggested}」について、`);
      textareaRef.current?.focus();
    },
    []
  );

  // Ask about selected text (free-form)
  const askAboutSelection = useCallback(
    (selectedText: string) => {
      setSelectedTextContext(selectedText);
      setPendingContext(null); // Clear any pending improvement context
      setInput("");
      textareaRef.current?.focus();
    },
    []
  );

  // Expose methods via a custom attribute
  // This allows the parent component to trigger them
  useEffect(() => {
    const panel = document.getElementById("chat-panel");
    if (panel) {
      const extendedPanel = panel as HTMLElement & {
        askAboutImprovement?: typeof askAboutImprovement;
        askAboutSelection?: typeof askAboutSelection;
      };
      extendedPanel.askAboutImprovement = askAboutImprovement;
      extendedPanel.askAboutSelection = askAboutSelection;
    }
  }, [askAboutImprovement, askAboutSelection]);

  return (
    <div id="chat-panel" className="flex h-full flex-col">
      {/* Panel Header */}
      <div className="flex h-12 items-center justify-between border-b border-border pl-4 pr-2">
        <span className="text-sm font-semibold">{t("chat.title")}</span>
        {onClose && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground"
            aria-label={t("common.close")}
            onClick={onClose}
          >
            <X className="size-4" strokeWidth={1.75} />
          </Button>
        )}
      </div>

      {/* Messages Area */}
      <div ref={messagesContainerRef} className="flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="space-y-2 px-4 py-6">
            <p className="text-sm font-medium">{t("chat.emptyTitle")}</p>
            <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {t("chat.emptyDescription")}
            </p>
          </div>
        ) : (
          <div className="space-y-4 p-4">
            {messages.map((message) =>
              message.role === "user" ? (
                <div key={message.id} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-muted px-4 py-2.5">
                  {message.context && (
                    <p className="mb-1 text-xs text-muted-foreground">
                      {message.context.type === "selection"
                        ? `「${message.context.original}」`
                        : `${message.context.original} → ${message.context.suggested}`}
                    </p>
                  )}
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.content}</p>
                </div>
              ) : (
                <p key={message.id} className="whitespace-pre-wrap text-sm leading-relaxed">
                  {message.content}
                </p>
              )
            )}
            {sending && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 motion-safe:animate-spin" strokeWidth={1.75} />
                {t("chat.thinking")}
              </p>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Context indicator - Improvement */}
      {pendingContext && (
        <div className="border-t border-border bg-muted/60 px-4 py-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              {t("chat.askingAbout", { text: pendingContext.improvement.original })}
            </p>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              aria-label={t("common.close")}
              onClick={() => {
                setPendingContext(null);
                setInput("");
              }}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>
      )}

      {/* Context indicator - Selected text */}
      {selectedTextContext && !pendingContext && (
        <div className="border-t border-border bg-muted/60 px-4 py-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <p className="mb-1 text-xs text-muted-foreground">{t("chat.selectedText")}</p>
              <p className="text-xs text-foreground/80 line-clamp-2 break-all">
                {selectedTextContext}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 shrink-0"
              aria-label={t("common.close")}
              onClick={() => {
                setSelectedTextContext(null);
              }}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="border-t border-border p-3">
        <div className="flex gap-2">
          <Textarea
            ref={textareaRef}
            placeholder={t("chat.placeholder")}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                handleSend();
              }
            }}
            maxLength={500}
            rows={2}
            className="min-h-[60px] resize-none text-sm"
          />
          <Button
            size="icon"
            className="h-[60px] w-10 shrink-0"
            onClick={handleSend}
            disabled={sending || !input.trim()}
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="size-4" strokeWidth={1.75} />
            )}
          </Button>
        </div>
        <p className="mt-1.5 text-right text-xs tabular-nums text-muted-foreground">
          {input.length}/500
        </p>
      </div>
    </div>
  );
}

// Export a method to allow parent to trigger asking about an improvement
export type ChatPanelRef = {
  askAboutImprovement: (index: number, improvement: Improvement) => void;
};
