import { LandingView } from "@/components/landing/landing-view";
import { landingKo } from "@/components/landing/landing-copy";
import { useSEO } from "@/hooks/use-seo";

export default function LandingPageKo() {
  useSEO({
    title: "AI 영어 라이팅 학습",
    description:
      "AI가 당신에게 맞는 주제를 생성하고 영작문을 즉시 첨삭합니다. 비즈니스, 여행, 시험 대비 등 목표에 맞춰 실용적인 영어 라이팅 실력을 키우세요.",
    canonical: "/ko",
    hreflang: [
      { lang: "ko", url: "/ko" },
      { lang: "ja", url: "/" },
      { lang: "x-default", url: "/" },
    ],
  });

  return <LandingView copy={landingKo} />;
}
