import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Mail, Copy, Check } from "lucide-react";
import { SitePage, primaryButton, secondaryButton, textLink } from "@/components/site/site-chrome";
import { useAuth } from "@/contexts/auth-context";
import { useSEO } from "@/hooks/use-seo";

function getBrowserInfo(): string {
  const ua = navigator.userAgent;
  let browser = "Unknown";
  let os = "Unknown";

  // Detect browser
  if (ua.includes("Firefox/")) {
    browser = "Firefox";
  } else if (ua.includes("Edg/")) {
    browser = "Edge";
  } else if (ua.includes("Chrome/")) {
    browser = "Chrome";
  } else if (ua.includes("Safari/") && !ua.includes("Chrome")) {
    browser = "Safari";
  }

  // Detect OS
  if (ua.includes("Windows")) {
    os = "Windows";
  } else if (ua.includes("Mac OS X")) {
    os = "macOS";
  } else if (ua.includes("Linux")) {
    os = "Linux";
  } else if (ua.includes("Android")) {
    os = "Android";
  } else if (ua.includes("iPhone") || ua.includes("iPad")) {
    os = "iOS";
  }

  return `${browser} / ${os}`;
}

const DEFAULT_SUBJECT = "Writtoに関するお問い合わせ";

export default function ContactPage() {
  useSEO({
    title: "お問い合わせ",
    description: "Writtoへのお問い合わせ。ご質問、ご要望、不具合報告などお気軽にご連絡ください。",
    canonical: "/contact",
    hreflang: [
      { lang: "ja", url: "/contact" },
      { lang: "ko", url: "/ko/contact" },
      { lang: "x-default", url: "/contact" },
    ],
  });

  const { user } = useAuth();
  const [copied, setCopied] = useState(false);

  const browserInfo = useMemo(() => getBrowserInfo(), []);
  const uid = user?.uid ?? "未ログイン";

  const template = useMemo(() => {
    const lines = [
      "## Description of the issue",
      "(問題の詳細を記載してください)",
      "",
      "## Steps to reproduce the issue",
      "1. ",
      "2. ",
      "3. ",
      "",
      "## Detailed data (Do not edit)",
      `WebApp: ${browserInfo}`,
      `UID: ${uid}`,
    ];
    return lines.join("\n");
  }, [browserInfo, uid]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(template);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback for older browsers
      const textarea = document.createElement("textarea");
      textarea.value = template;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const mailtoLink = useMemo(() => {
    return `mailto:support@knotwith.com?subject=${encodeURIComponent(DEFAULT_SUBJECT)}&body=${encodeURIComponent(template)}`;
  }, [template]);

  return (
    <SitePage lang="ja" title="お問い合わせ" lead="ご質問やご意見がございましたら、お気軽にご連絡ください。">
      <section aria-labelledby="contact-email">
        <h2 id="contact-email" className="font-sans text-sm font-medium tracking-normal text-muted-foreground">
          メール
        </h2>
        <a
          href="mailto:support@knotwith.com"
          className={`${textLink} mt-2 inline-block text-2xl font-medium sm:text-[1.75rem]`}
        >
          support@knotwith.com
        </a>
        <p className="mt-3 text-sm text-muted-foreground">通常、2〜3営業日以内にご返信いたします。</p>
      </section>

      <section aria-labelledby="contact-template" className="mt-16">
        <h2 id="contact-template" className="font-serif text-2xl leading-tight">
          お問い合わせテンプレート
        </h2>
        <p className="mt-3 text-[15px] leading-[1.85] text-muted-foreground">以下のテンプレートをコピーして、メールに貼り付けてください。</p>

        <div className="mt-6 overflow-hidden rounded-xl border border-border bg-card">
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2">
            <span className="text-xs text-muted-foreground">テンプレート</span>
            <button type="button" onClick={handleCopy} className={`${secondaryButton} h-9 px-3 text-sm`}>
              {copied ? (
                <Check className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span aria-live="polite">{copied ? "コピーしました" : "コピー"}</span>
            </button>
          </div>
          <pre className="overflow-x-auto whitespace-pre-wrap bg-muted/50 p-4 font-mono text-[13px] leading-relaxed">
            {template}
          </pre>
        </div>

        <a href={mailtoLink} className={`${primaryButton} mt-6 h-11 px-5 text-sm`}>
          <Mail className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          メールアプリで開く
        </a>
      </section>

      <section aria-labelledby="contact-notes" className="mt-16">
        <h2 id="contact-notes" className="font-serif text-2xl leading-tight">
          お問い合わせの際のお願い
        </h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-[15px] leading-[1.85] text-muted-foreground marker:text-border">
          <li>できるだけ具体的な状況をお知らせください。エラーが発生した場合は、エラーメッセージも含めてください。</li>
          <li>テンプレートの「Detailed data」はサポートに役立つ情報です。削除せずにお送りください。</li>
          <li>再現手順がある場合は、できるだけ詳しくお書きください。</li>
        </ul>
      </section>

      <p className="mt-16 text-muted-foreground">
        お問い合わせの前に、
        <Link to="/faq" className={textLink}>
          よくある質問
        </Link>
        もご確認ください。
      </p>
    </SitePage>
  );
}
