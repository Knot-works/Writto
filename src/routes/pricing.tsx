import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, Loader2, Minus } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { callCreateCheckoutSession } from "@/lib/functions";
import { Analytics } from "@/lib/firebase";
import { useSEO } from "@/hooks/use-seo";
import { SitePage, primaryButton, secondaryButton } from "@/components/site/site-chrome";

// 順番を揃えて対比しやすく
const FREE_FEATURES = [
  { text: "20,000トークン（お試し）", included: true },
  { text: "標準モデルで添削", included: true },
  { text: "学習履歴 7日間", included: true },
  { text: "単語帳 50件まで", included: true },
  { text: "手書き文字認識（OCR）", included: false },
];

const PRO_FEATURES = [
  { text: "月間2,000,000トークン", highlight: true },
  { text: "高精度モデルで添削", highlight: true },
  { text: "学習履歴 無制限" },
  { text: "単語帳 無制限" },
  { text: "手書き文字認識（OCR）", highlight: true },
];

const FAQ = [
  {
    q: "いつでも解約できますか？",
    a: "はい、いつでも解約可能です。解約後も期間終了まではご利用いただけます。",
  },
  {
    q: "トークンとは何ですか？",
    a: "AIが処理するテキストの単位です。添削1回で約2,500トークン、お題生成で約1,100トークンを消費します。",
  },
  {
    q: "無料プランでも添削の品質は同じですか？",
    a: "無料プランでは標準モデルを使用しています。Proプランでは高精度モデルによる、より精度の高いフィードバックを受けられます。",
  },
  {
    q: "支払い方法は？",
    a: "クレジットカード（Visa、Mastercard、American Express、JCB）に対応しています。",
  },
];

const planCard = "flex flex-col rounded-2xl border bg-card p-6 sm:p-8";

export default function PricingPage() {
  useSEO({
    title: "料金プラン",
    description: "Writtoの料金プラン。無料プランで始めて、Proプランでさらに充実した学習体験を。月額980円から。",
    canonical: "/pricing",
    hreflang: [
      { lang: "ja", url: "/pricing" },
      { lang: "ko", url: "/ko/pricing" },
      { lang: "x-default", url: "/pricing" },
    ],
  });

  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const currentPlan = profile?.plan || "free";
  const isFreePlan = currentPlan === "free";

  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("yearly");

  // ローンチ価格（〜2026年5月末）
  const isLaunchPeriod = new Date() < new Date("2026-06-01");
  const launchMonthlyPrice = 980;
  const launchYearlyPrice = 9400;
  // 通常価格（2026年6月〜）
  const regularMonthlyPrice = 1280;
  const regularYearlyPrice = 9800;

  const monthlyPrice = isLaunchPeriod ? launchMonthlyPrice : regularMonthlyPrice;
  const yearlyPrice = isLaunchPeriod ? launchYearlyPrice : regularYearlyPrice;
  const yearlyMonthlyEquivalent = Math.floor(yearlyPrice / 12);
  const yearlyDiscount = Math.round((1 - yearlyPrice / (monthlyPrice * 12)) * 100);

  const [loading, setLoading] = useState(false);

  const handleSelectPro = async () => {
    if (!user) {
      navigate("/login");
      return;
    }

    Analytics.upgradeClicked("pricing_page");
    setLoading(true);
    try {
      const { url } = await callCreateCheckoutSession(
        billingCycle,
        `${window.location.origin}/dashboard?checkout=success`,
        `${window.location.origin}/pricing?checkout=canceled`
      );
      if (url) {
        window.location.href = url;
      }
    } catch (error) {
      console.error("Checkout error:", error);
      alert("決済の開始に失敗しました。もう一度お試しください。");
    } finally {
      setLoading(false);
    }
  };

  const proPrice = billingCycle === "yearly" ? yearlyMonthlyEquivalent : monthlyPrice;
  const proRegularPrice =
    billingCycle === "yearly" ? Math.floor(regularYearlyPrice / 12) : regularMonthlyPrice;

  return (
    <SitePage lang="ja" title="料金プラン" lead="まずは無料でお試し。気に入ったらProへ。" wide>
      {isLaunchPeriod && (
        <div className="mb-10 max-w-4xl rounded-2xl border border-border bg-card px-6 py-5">
          <p className="font-medium">
            ローンチ記念価格
            <span className="ml-2 text-sm font-normal text-muted-foreground">〜2026年5月末</span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            期間中に購入されたサブスクリプションに適用されます。期間終了後は通常価格での更新となります。
          </p>
        </div>
      )}

      {/* Billing toggle */}
      <div className="inline-flex rounded-[10px] border border-border bg-muted p-1" role="group" aria-label="支払い周期">
        {(["monthly", "yearly"] as const).map((cycle) => {
          const active = billingCycle === cycle;
          return (
            <button
              key={cycle}
              type="button"
              aria-pressed={active}
              onClick={() => setBillingCycle(cycle)}
              className={`flex h-9 items-center gap-2 rounded-md px-4 text-sm font-medium transition-[background-color,color,box-shadow] duration-150 ease-out ${
                active
                  ? "bg-card text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.08)]"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {cycle === "monthly" ? "月ごと" : "年ごと"}
              {cycle === "yearly" && <span className="text-xs tabular-nums text-primary">-{yearlyDiscount}%</span>}
            </button>
          );
        })}
      </div>

      {/* Plans */}
      <div className="mt-8 grid max-w-4xl gap-6 md:grid-cols-2">
        {/* Free */}
        <section className={`${planCard} border-border`}>
          <h2 className="font-serif text-2xl">無料プラン</h2>
          <p className="mt-1 text-sm text-muted-foreground">まずは試してみたい方へ</p>

          <div className="mt-6 min-h-[5.5rem]">
            <p className="flex items-baseline gap-2">
              <span className="font-serif text-5xl tabular-nums">¥0</span>
              <span className="text-muted-foreground">/ 月</span>
            </p>
            <p className="mt-2 text-sm text-muted-foreground">クレジットカード不要</p>
          </div>

          <ul className="mt-6 flex-1 border-t border-border">
            {FREE_FEATURES.map((feature) => (
              <li
                key={feature.text}
                className={`flex items-center gap-3 border-b border-border py-3 text-sm ${
                  feature.included ? "" : "text-muted-foreground"
                }`}
              >
                {feature.included ? (
                  <Check className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-label="含まれる" />
                ) : (
                  <Minus className="h-4 w-4 shrink-0 text-muted-foreground/60" strokeWidth={1.75} aria-label="含まれない" />
                )}
                {feature.text}
              </li>
            ))}
          </ul>

          <div className="mt-8">
            {!user ? (
              <Link to="/login" className={`${secondaryButton} h-11 w-full px-6`}>
                無料で始める
              </Link>
            ) : isFreePlan ? (
              <button type="button" disabled className={`${secondaryButton} h-11 w-full px-6`}>
                現在のプラン
              </button>
            ) : (
              <Link to="/settings" className={`${secondaryButton} h-11 w-full px-6`}>
                設定でプランを管理
              </Link>
            )}
          </div>
        </section>

        {/* Pro */}
        <section className={`${planCard} border-primary`}>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-serif text-2xl">Pro</h2>
            <span className="text-sm font-medium text-primary">おすすめ</span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">本格的に英語力を伸ばしたい方へ</p>

          <div className="mt-6 min-h-[5.5rem]">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-serif text-5xl tabular-nums">¥{proPrice.toLocaleString()}</span>
              <span className="text-muted-foreground">/ 月</span>
              {isLaunchPeriod && (
                <span className="text-lg tabular-nums text-muted-foreground line-through">
                  ¥{proRegularPrice.toLocaleString()}
                </span>
              )}
            </p>
            <p className="mt-2 text-sm tabular-nums text-muted-foreground">
              {billingCycle === "yearly" ? (
                <>
                  ¥{yearlyPrice.toLocaleString()} / 年払い
                  {isLaunchPeriod && (
                    <span className="ml-2 line-through">¥{regularYearlyPrice.toLocaleString()}</span>
                  )}
                </>
              ) : (
                "毎月の請求"
              )}
            </p>
          </div>

          <ul className="mt-6 flex-1 border-t border-border">
            {PRO_FEATURES.map((feature) => (
              <li
                key={feature.text}
                className={`flex items-center gap-3 border-b border-border py-3 text-sm ${
                  feature.highlight ? "font-medium" : ""
                }`}
              >
                <Check className="h-4 w-4 shrink-0 text-primary" strokeWidth={1.75} aria-label="含まれる" />
                {feature.text}
              </li>
            ))}
          </ul>

          <div className="mt-8">
            <button
              type="button"
              onClick={handleSelectPro}
              disabled={currentPlan === "pro" || loading}
              className={`${primaryButton} h-11 w-full px-6`}
            >
              {currentPlan === "pro" ? (
                "現在のプラン"
              ) : loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                  処理中...
                </>
              ) : (
                "Proプランをはじめる"
              )}
            </button>
          </div>
        </section>
      </div>

      {/* FAQ */}
      <section className="mt-20 max-w-3xl lg:mt-28">
        <h2 className="font-serif text-2xl sm:text-3xl">よくある質問</h2>
        <dl className="mt-8 border-b border-border">
          {FAQ.map((item) => (
            <div key={item.q} className="border-t border-border py-5">
              <dt className="font-medium">{item.q}</dt>
              <dd className="mt-2 text-[15px] leading-[1.85] text-muted-foreground">{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      {!user && (
        <section className="mt-20 flex max-w-4xl flex-col gap-6 border-t border-border pt-10 sm:flex-row sm:items-end sm:justify-between lg:mt-28">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl">まずは無料で試す</h2>
            <p className="mt-2 text-muted-foreground">アカウント登録は30秒で完了します。</p>
          </div>
          <Link to="/login" className={`${primaryButton} h-12 px-7 text-base`}>
            無料で始める
          </Link>
        </section>
      )}
    </SitePage>
  );
}
