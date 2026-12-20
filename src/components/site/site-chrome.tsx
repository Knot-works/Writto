import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/auth-context";
import { LanguageSwitcher } from "@/components/language-switcher";

export type SiteLang = "ja" | "ko";

export const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-[10px] bg-primary font-medium text-primary-foreground transition-[background-color,transform] duration-150 ease-out hover:bg-primary/90 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-[10px] border border-border bg-card font-medium text-foreground transition-[background-color,transform] duration-150 ease-out hover:bg-muted active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export const textLink = "text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:decoration-primary";

const SITE_COPY = {
  ja: {
    home: "/",
    beta: "Beta",
    start: "はじめる",
    dashboard: "ダッシュボード",
    tagline: "AIを活用した英語ライティング学習サービス",
    share: {
      label: "Xでシェア",
      href: "https://twitter.com/intent/tweet?text=%0A%0A%23Writto%20%23英語学習%0Ahttps://writto.knotwith.com",
    },
    groups: [
      {
        title: "サービス",
        links: [
          { label: "料金プラン", to: "/pricing" },
          { label: "Writtoについて", to: "/about" },
        ],
      },
      {
        title: "サポート",
        links: [
          { label: "よくある質問", to: "/faq" },
          { label: "お問い合わせ", to: "/contact" },
        ],
      },
      {
        title: "法的情報",
        links: [
          { label: "利用規約", to: "/terms" },
          { label: "プライバシーポリシー", to: "/privacy" },
          { label: "特定商取引法に基づく表記", to: "/legal/commercial" },
        ],
      },
    ],
  },
  ko: {
    home: "/ko",
    beta: "Beta",
    start: "시작하기",
    dashboard: "대시보드",
    tagline: "AI를 활용한 영어 라이팅 학습 서비스",
    share: undefined,
    groups: [
      {
        title: "서비스",
        links: [
          { label: "요금 플랜", to: "/ko/pricing" },
          { label: "Writto 소개", to: "/ko/about" },
        ],
      },
      {
        title: "지원",
        links: [
          { label: "자주 묻는 질문", to: "/ko/faq" },
          { label: "문의하기", to: "/ko/contact" },
        ],
      },
      {
        title: "법적 정보",
        links: [
          { label: "이용약관", to: "/ko/terms" },
          { label: "개인정보처리방침", to: "/ko/privacy" },
        ],
      },
    ],
  },
} as const;

export function SiteHeader({ lang }: { lang: SiteLang }) {
  const copy = SITE_COPY[lang];
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to={copy.home} className="flex items-center gap-2 rounded-md">
          <img src="/logo.png" alt="Writto" width={92} height={24} className="h-6 w-auto" />
          <span className="hidden text-xs text-muted-foreground min-[360px]:inline">{copy.beta}</span>
        </Link>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          {user ? (
            <Link to="/dashboard" className={`${primaryButton} h-9 whitespace-nowrap px-4 text-sm`}>
              {copy.dashboard}
            </Link>
          ) : (
            <Link to="/login" className={`${primaryButton} h-9 whitespace-nowrap px-4 text-sm`}>
              {copy.start}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({ lang, note }: { lang: SiteLang; note?: ReactNode }) {
  const copy = SITE_COPY[lang];

  return (
    <footer className="border-t border-border">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-[minmax(0,1fr)_auto_auto_auto] lg:gap-x-20">
          <div className="col-span-2 sm:col-span-3 lg:col-span-1">
            <img src="/logo.png" alt="Writto" width={92} height={24} className="h-6 w-auto" />
            <p className="mt-3 text-sm text-muted-foreground">{copy.tagline}</p>
          </div>
          {copy.groups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h3 className="font-sans text-sm font-medium tracking-normal">{group.title}</h3>
              <ul className="mt-3 space-y-1 text-sm">
                {group.links.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      className="inline-block py-1 text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {note && <div className="mt-12 text-xs leading-relaxed text-muted-foreground">{note}</div>}

        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; 2026 Writto</p>
          {copy.share && (
            <a
              href={copy.share.href}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-foreground"
            >
              {copy.share.label}
            </a>
          )}
        </div>
      </div>
    </footer>
  );
}

/**
 * Shell for public text pages: header, a left-aligned title block, a reading column, footer.
 */
export function SitePage({
  lang,
  title,
  lead,
  meta,
  wide = false,
  footerNote,
  children,
}: {
  lang: SiteLang;
  title: ReactNode;
  lead?: ReactNode;
  meta?: ReactNode;
  wide?: boolean;
  footerNote?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div lang={lang} className="site min-h-screen bg-background">
      <SiteHeader lang={lang} />
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-12 sm:px-6 sm:pt-16 lg:pb-32 lg:pt-20">
        <div className="max-w-3xl">
          <h1 className="font-serif text-[2rem] leading-[1.3] sm:text-[2.5rem]">{title}</h1>
          {lead && <p className="mt-4 text-[1.0625rem] leading-[1.85] text-muted-foreground">{lead}</p>}
          {meta && <p className="mt-3 text-sm text-muted-foreground">{meta}</p>}
        </div>
        <div className={`mt-12 lg:mt-16 ${wide ? "" : "max-w-3xl"}`}>{children}</div>
      </main>
      <SiteFooter lang={lang} note={footerNote} />
    </div>
  );
}
