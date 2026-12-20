import { useEffect, type CSSProperties } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/auth-context";
import { secondaryButton } from "@/components/site/site-chrome";
import { useSEO } from "@/hooks/use-seo";
import { WebViewGuideModal } from "@/components/webview-guide-modal";

export default function LoginPage() {
  useSEO({
    title: "ログイン",
    description: "Writtoにログインして英語ライティング学習を始めましょう。Googleアカウントで簡単登録。",
    canonical: "/login",
  });

  const { user, profile, loading, profileLoaded, signInWithGoogle } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user && profileLoaded) {
      if (profile) {
        navigate("/dashboard");
      } else {
        navigate("/onboarding");
      }
    }
  }, [user, profile, loading, profileLoaded, navigate]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div lang="ja" className="site flex min-h-screen bg-background">
      <WebViewGuideModal />

      {/* Left: brand line (desktop) */}
      <div className="hidden flex-1 flex-col justify-between border-r border-border bg-card p-12 lg:flex">
        <Link to="/" className="self-start rounded-md">
          <img src="/logo.png" alt="Writto" width={92} height={24} className="h-6 w-auto" />
        </Link>

        <div className="max-w-md">
          <p className="font-serif text-[2.75rem] font-semibold leading-[1.25] tracking-[-0.02em]">
            <span className="block">英語で「書ける」</span>
            <span className="block">自分になる。</span>
          </p>
          <p className="mt-6 text-[1.0625rem] leading-[1.85] text-muted-foreground">
            あなたの目標・興味に合わせたお題で、実践的なライティング力を身につけましょう。
          </p>
          <p lang="en" className="mt-10 text-lg leading-[2.4]">
            Writing every day{" "}
            <span className="pen-fix" style={{ "--pen-delay": "500ms" } as CSSProperties}>
              <del>make</del>
              <ins>makes</ins>
            </span>{" "}
            a difference.
          </p>
        </div>

        <p className="text-sm text-muted-foreground">&copy; 2026 Writto</p>
      </div>

      {/* Right: sign in */}
      <div className="flex flex-1 items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <Link to="/" className="mb-12 inline-block rounded-md lg:hidden">
            <img src="/logo.png" alt="Writto" width={92} height={24} className="h-6 w-auto" />
          </Link>

          <h1 className="font-serif text-[2rem] leading-tight">はじめましょう</h1>
          <p className="mt-3 text-[15px] leading-[1.85] text-muted-foreground">
            Googleアカウントでログインして、学習を始めましょう。
          </p>

          <button
            type="button"
            onClick={signInWithGoogle}
            className={`${secondaryButton} mt-8 h-12 w-full gap-3 text-base`}
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            Googleでログイン
          </button>

          <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
            ログインすることで、
            <Link to="/terms" className="underline underline-offset-2 hover:text-foreground">
              利用規約
            </Link>
            と
            <Link to="/privacy" className="underline underline-offset-2 hover:text-foreground">
              プライバシーポリシー
            </Link>
            に同意したことになります。
          </p>
        </div>
      </div>
    </div>
  );
}
