import { useEffect, useState } from "react";
import {
  detectWebView,
  getAppDisplayName,
  getOpenInBrowserInstructions,
  type WebViewInfo,
} from "@/lib/webview-detect";
import { Button } from "@/components/ui/button";
import { ExternalLink, Copy, Check, MoreHorizontal, MoreVertical, Share2, Menu, Globe } from "lucide-react";
import { toast } from "sonner";

interface WebViewGuideModalProps {
  /** Called when user dismisses the modal */
  onDismiss?: () => void;
}

export function WebViewGuideModal({ onDismiss }: WebViewGuideModalProps) {
  const [webViewInfo, setWebViewInfo] = useState<WebViewInfo | null>(null);
  const [copied, setCopied] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const info = detectWebView();
    setWebViewInfo(info);

    // Check if user has already dismissed this session
    const hasDismissed = sessionStorage.getItem("webview-guide-dismissed");
    if (hasDismissed) {
      setDismissed(true);
    }
  }, []);

  // Don't show if not in WebView or already dismissed
  if (!webViewInfo?.isWebView || dismissed) {
    return null;
  }

  const appName = webViewInfo.app ? getAppDisplayName(webViewInfo.app) : "このアプリ";
  const instructions = webViewInfo.app
    ? getOpenInBrowserInstructions(webViewInfo.app)
    : getOpenInBrowserInstructions("unknown");

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast.success("URLをコピーしました");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("コピーに失敗しました");
    }
  };

  const handleDismiss = () => {
    sessionStorage.setItem("webview-guide-dismissed", "true");
    setDismissed(true);
    onDismiss?.();
  };

  const handleOpenInBrowser = () => {
    // LINE: Add openExternalBrowser param to redirect
    if (webViewInfo?.app === "line") {
      const url = new URL(window.location.href);
      if (!url.searchParams.has("openExternalBrowser")) {
        url.searchParams.set("openExternalBrowser", "1");
        window.location.href = url.toString();
        return;
      }
    }
    // For other apps, copy URL
    handleCopyUrl();
  };

  const isLine = webViewInfo?.app === "line";

  const IconComponent = {
    "dots-horizontal": MoreHorizontal,
    "dots-vertical": MoreVertical,
    "share": Share2,
    "menu": Menu,
    "globe": Globe,
  }[instructions.icon];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={handleDismiss}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="webview-guide-title"
        className="w-full max-w-sm overflow-hidden rounded-2xl border border-border bg-card shadow-[0_24px_64px_-16px_rgb(0_0_0/0.2)] motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-[0.97] motion-safe:duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 pb-2 pt-6">
          <h2 id="webview-guide-title" className="font-serif text-xl">
            {isLine ? "外部ブラウザで開きますか？" : "ブラウザで開いてください"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {appName}のアプリ内ブラウザでは、Googleログインが利用できません。
          </p>
        </div>

        {isLine ? (
          /* LINE: Single button to open in browser */
          <div className="px-6 pb-6 pt-4">
            <Button className="h-11 w-full" onClick={handleOpenInBrowser}>
              <ExternalLink className="size-4" strokeWidth={1.75} />
              ブラウザで開く
            </Button>
          </div>
        ) : (
          /* Other apps: Instructions */
          <>
            <div className="px-6 pb-6 pt-4">
              <p className="flex items-center gap-2 text-sm font-medium">
                <IconComponent className="size-4 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
                ブラウザで開く手順
              </p>

              <ol className="mt-3 space-y-2">
                {instructions.steps.map((step, index) => (
                  <li key={index} className="flex items-baseline gap-3 text-sm leading-relaxed">
                    <span className="w-4 shrink-0 text-right tabular-nums text-muted-foreground">{index + 1}</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>

              {/* Where the menu sits in the in-app browser */}
              <div className="mt-5 rounded-lg border border-border bg-muted/50 p-3" aria-hidden="true">
                <div className="relative h-10 w-full rounded-md border border-border bg-card">
                  <div
                    className={`absolute flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground ${
                      instructions.position === "top-right"
                        ? "right-1.5 top-1"
                        : instructions.position === "bottom-right"
                        ? "right-1.5 bottom-1"
                        : "left-1.5 top-1"
                    }`}
                  >
                    <IconComponent className="size-3.5" strokeWidth={2} />
                  </div>
                  <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-xs text-muted-foreground">
                    ここをタップ
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2 border-t border-border px-6 py-4">
              <Button variant="outline" className="h-11 w-full" onClick={handleCopyUrl}>
                {copied ? <Check className="size-4" strokeWidth={1.75} /> : <Copy className="size-4" strokeWidth={1.75} />}
                {copied ? "コピーしました" : "URLをコピーして開く"}
              </Button>
              <Button variant="ghost" className="w-full text-muted-foreground" onClick={handleDismiss}>
                閉じる
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
