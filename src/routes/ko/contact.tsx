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

const DEFAULT_SUBJECT = "Writto 문의";

export default function ContactPageKo() {
  useSEO({
    title: "문의하기",
    description: "Writto 문의. 질문, 요청, 버그 신고 등 편하게 연락해 주세요.",
    canonical: "/ko/contact",
    hreflang: [
      { lang: "ja", url: "/contact" },
      { lang: "ko", url: "/ko/contact" },
      { lang: "x-default", url: "/contact" },
    ],
  });

  const { user } = useAuth();
  const [copied, setCopied] = useState(false);

  const browserInfo = useMemo(() => getBrowserInfo(), []);
  const uid = user?.uid ?? "로그인하지 않음";

  const template = useMemo(() => {
    const lines = [
      "## 문제 설명",
      "(문제의 상세 내용을 작성해 주세요)",
      "",
      "## 재현 절차",
      "1. ",
      "2. ",
      "3. ",
      "",
      "## 상세 정보 (수정하지 마세요)",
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
    <SitePage lang="ko" title="문의하기" lead="질문이나 의견이 있으시면 편하게 연락해 주세요.">
      <section aria-labelledby="contact-email">
        <h2 id="contact-email" className="font-sans text-sm font-medium tracking-normal text-muted-foreground">
          이메일
        </h2>
        <a
          href="mailto:support@knotwith.com"
          className={`${textLink} mt-2 inline-block text-2xl font-medium sm:text-[1.75rem]`}
        >
          support@knotwith.com
        </a>
        <p className="mt-3 text-sm text-muted-foreground">보통 2~3영업일 이내에 답변드립니다.</p>
      </section>

      <section aria-labelledby="contact-template" className="mt-16">
        <h2 id="contact-template" className="font-serif text-2xl leading-tight">
          문의 템플릿
        </h2>
        <p className="mt-3 text-[15px] leading-[1.85] text-muted-foreground">아래 템플릿을 복사하여 이메일에 붙여넣어 주세요.</p>

        <div className="mt-6 overflow-hidden rounded-xl border border-border bg-card">
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2">
            <span className="text-xs text-muted-foreground">템플릿</span>
            <button type="button" onClick={handleCopy} className={`${secondaryButton} h-9 px-3 text-sm`}>
              {copied ? (
                <Check className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span aria-live="polite">{copied ? "복사됨" : "복사"}</span>
            </button>
          </div>
          <pre className="overflow-x-auto whitespace-pre-wrap bg-muted/50 p-4 font-mono text-[13px] leading-relaxed">
            {template}
          </pre>
        </div>

        <a href={mailtoLink} className={`${primaryButton} mt-6 h-11 px-5 text-sm`}>
          <Mail className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          이메일 앱으로 열기
        </a>
      </section>

      <section aria-labelledby="contact-notes" className="mt-16">
        <h2 id="contact-notes" className="font-serif text-2xl leading-tight">
          문의 시 부탁드리는 사항
        </h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-[15px] leading-[1.85] text-muted-foreground marker:text-border">
          <li>가능한 한 구체적인 상황을 알려 주세요. 오류가 발생한 경우 오류 메시지도 포함해 주세요.</li>
          <li>템플릿의 “상세 정보”는 지원에 도움이 되는 정보입니다. 삭제하지 말고 보내 주세요.</li>
          <li>재현 절차가 있는 경우 가능한 한 자세히 작성해 주세요.</li>
        </ul>
      </section>

      <p className="mt-16 text-muted-foreground">
        문의하기 전에 
        <Link to="/ko/faq" className={textLink}>
          자주 묻는 질문
        </Link>
        도 확인해 주세요.
      </p>
    </SitePage>
  );
}
