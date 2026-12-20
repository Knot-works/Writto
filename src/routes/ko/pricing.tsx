import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, Loader2, Minus } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { callCreateCheckoutSession } from "@/lib/functions";
import { Analytics } from "@/lib/firebase";
import { useSEO } from "@/hooks/use-seo";
import { SitePage, primaryButton, secondaryButton } from "@/components/site/site-chrome";

const FREE_FEATURES = [
  { text: "20,000토큰 (체험용)", included: true },
  { text: "표준 모델로 첨삭", included: true },
  { text: "학습 기록 7일간", included: true },
  { text: "단어장 50개까지", included: true },
  { text: "손글씨 인식(OCR)", included: false },
];

const PRO_FEATURES = [
  { text: "월 2,000,000토큰", highlight: true },
  { text: "고정밀 모델로 첨삭", highlight: true },
  { text: "학습 기록 무제한" },
  { text: "단어장 무제한" },
  { text: "손글씨 인식(OCR)", highlight: true },
];

const FAQ = [
  {
    q: "언제든지 해지할 수 있나요?",
    a: "네, 언제든지 해지 가능합니다. 해지 후에도 기간 종료까지 이용하실 수 있습니다.",
  },
  {
    q: "토큰이란 무엇인가요?",
    a: "AI가 처리하는 텍스트의 단위입니다. 첨삭 1회에 약 2,500토큰, 주제 생성에 약 1,100토큰이 소비됩니다.",
  },
  {
    q: "무료 플랜에서도 첨삭 품질은 같나요?",
    a: "무료 플랜에서는 표준 모델을 사용합니다. Pro 플랜에서는 고정밀 모델로 더 정확한 피드백을 받을 수 있습니다.",
  },
  {
    q: "결제 방법은?",
    a: "신용카드(Visa, Mastercard, American Express, JCB)를 지원합니다.",
  },
];

const planCard = "flex flex-col rounded-2xl border bg-card p-6 sm:p-8";

export default function PricingPageKo() {
  useSEO({
    title: "요금 플랜",
    description: "Writto 요금 플랜. 무료 플랜으로 시작하고, Pro 플랜으로 더 풍부한 학습 경험을. 월 980엔부터.",
    canonical: "/ko/pricing",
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

  // 런칭 가격 (~2026년 5월 말)
  const isLaunchPeriod = new Date() < new Date("2026-06-01");
  const launchMonthlyPrice = 980;
  const launchYearlyPrice = 9400;
  // 정가 (2026년 6월~)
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
        `${window.location.origin}/ko/pricing?checkout=canceled`
      );
      if (url) {
        window.location.href = url;
      }
    } catch (error) {
      console.error("Checkout error:", error);
      alert("결제를 시작하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setLoading(false);
    }
  };

  const proPrice = billingCycle === "yearly" ? yearlyMonthlyEquivalent : monthlyPrice;
  const proRegularPrice =
    billingCycle === "yearly" ? Math.floor(regularYearlyPrice / 12) : regularMonthlyPrice;

  return (
    <SitePage lang="ko" title="요금 플랜" lead="먼저 무료로 체험해 보세요. 마음에 드시면 Pro로." wide>
      {isLaunchPeriod && (
        <div className="mb-10 max-w-4xl rounded-2xl border border-border bg-card px-6 py-5">
          <p className="font-medium">
            런칭 기념 가격
            <span className="ml-2 text-sm font-normal text-muted-foreground">~2026년 5월 말</span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            기간 중 구매한 구독에 적용됩니다. 기간 종료 후에는 정가로 갱신됩니다.
          </p>
        </div>
      )}

      {/* Billing toggle */}
      <div className="inline-flex rounded-[10px] border border-border bg-muted p-1" role="group" aria-label="결제 주기">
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
              {cycle === "monthly" ? "월간" : "연간"}
              {cycle === "yearly" && <span className="text-xs tabular-nums text-primary">-{yearlyDiscount}%</span>}
            </button>
          );
        })}
      </div>

      {/* Plans */}
      <div className="mt-8 grid max-w-4xl gap-6 md:grid-cols-2">
        {/* Free */}
        <section className={`${planCard} border-border`}>
          <h2 className="font-serif text-2xl">무료 플랜</h2>
          <p className="mt-1 text-sm text-muted-foreground">먼저 체험해 보고 싶은 분께</p>

          <div className="mt-6 min-h-[5.5rem]">
            <p className="flex items-baseline gap-2">
              <span className="font-serif text-5xl tabular-nums">¥0</span>
              <span className="text-muted-foreground">/ 월</span>
            </p>
            <p className="mt-2 text-sm text-muted-foreground">신용카드 불필요</p>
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
                  <Check className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-label="포함" />
                ) : (
                  <Minus className="h-4 w-4 shrink-0 text-muted-foreground/60" strokeWidth={1.75} aria-label="미포함" />
                )}
                {feature.text}
              </li>
            ))}
          </ul>

          <div className="mt-8">
            {!user ? (
              <Link to="/login" className={`${secondaryButton} h-11 w-full px-6`}>
                무료로 시작하기
              </Link>
            ) : isFreePlan ? (
              <button type="button" disabled className={`${secondaryButton} h-11 w-full px-6`}>
                현재 플랜
              </button>
            ) : (
              <Link to="/settings" className={`${secondaryButton} h-11 w-full px-6`}>
                설정에서 플랜 관리
              </Link>
            )}
          </div>
        </section>

        {/* Pro */}
        <section className={`${planCard} border-primary`}>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-serif text-2xl">Pro</h2>
            <span className="text-sm font-medium text-primary">추천</span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">본격적으로 영어 실력을 키우고 싶은 분께</p>

          <div className="mt-6 min-h-[5.5rem]">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-serif text-5xl tabular-nums">¥{proPrice.toLocaleString()}</span>
              <span className="text-muted-foreground">/ 월</span>
              {isLaunchPeriod && (
                <span className="text-lg tabular-nums text-muted-foreground line-through">
                  ¥{proRegularPrice.toLocaleString()}
                </span>
              )}
            </p>
            <p className="mt-2 text-sm tabular-nums text-muted-foreground">
              {billingCycle === "yearly" ? (
                <>
                  ¥{yearlyPrice.toLocaleString()} / 연간 결제
                  {isLaunchPeriod && (
                    <span className="ml-2 line-through">¥{regularYearlyPrice.toLocaleString()}</span>
                  )}
                </>
              ) : (
                "매월 청구"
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
                <Check className="h-4 w-4 shrink-0 text-primary" strokeWidth={1.75} aria-label="포함" />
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
                "현재 플랜"
              ) : loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                  처리 중...
                </>
              ) : (
                "Pro 플랜 시작하기"
              )}
            </button>
          </div>
        </section>
      </div>

      {/* FAQ */}
      <section className="mt-20 max-w-3xl lg:mt-28">
        <h2 className="font-serif text-2xl sm:text-3xl">자주 묻는 질문</h2>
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
            <h2 className="font-serif text-2xl sm:text-3xl">먼저 무료로 체험하기</h2>
            <p className="mt-2 text-muted-foreground">계정 등록은 30초면 완료됩니다.</p>
          </div>
          <Link to="/login" className={`${primaryButton} h-12 px-7 text-base`}>
            무료로 시작하기
          </Link>
        </section>
      )}
    </SitePage>
  );
}
