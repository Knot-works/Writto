import { Link } from "react-router-dom";
import { useSEO } from "@/hooks/use-seo";
import { SitePage, primaryButton, secondaryButton, textLink } from "@/components/site/site-chrome";

const VALUES = [
  {
    title: "개인화",
    description: "개인의 목표와 관심사에 맞춘 학습 경험을 제공합니다.",
  },
  {
    title: "AI × 인간미",
    description: "최신 AI 기술을 활용하면서도 따뜻한 피드백을 중요시합니다.",
  },
  {
    title: "지속 가능성",
    description: "무리 없이 계속할 수 있는 시스템으로 꾸준한 실력 향상을 지원합니다.",
  },
];

const section = "mt-16 border-t border-border pt-8 first:mt-0";
const sectionTitle = "font-serif text-2xl sm:text-3xl";
const body = "text-[1.0625rem] leading-[1.9]";

export default function AboutPageKo() {
  useSEO({
    title: "Writto 소개",
    description: "Writto는 '쓸 수 있는' 자신이 되기 위한 AI 영어 라이팅 학습 서비스. 개인의 목표와 관심사에 맞춘 학습 경험을 제공합니다.",
    canonical: "/ko/about",
    hreflang: [
      { lang: "ja", url: "/about" },
      { lang: "ko", url: "/ko/about" },
      { lang: "x-default", url: "/about" },
    ],
  });

  return (
    <SitePage
      lang="ko"
      title="Writto 소개"
      lead="“쓸 수 있는” 자신이 되기 위한 AI 영어 라이팅 학습 서비스입니다."
    >
      <section className={section}>
        <h2 className={sectionTitle}>미션</h2>
        <div className={`mt-6 space-y-4 ${body}`}>
          <p>
            영어로 “쓰는” 능력은 글로벌 사회에서 활약하기 위한 중요한 스킬입니다.
            하지만 많은 사람들이 “무엇을 써야 할지 모르겠다”, “첨삭해 줄 사람이 없다”는 벽에 부딪히고 있습니다.
          </p>
          <p>
            Writto는 AI의 힘을 빌려 개인에게 최적화된 학습 경험을 제공함으로써,
            누구나 영어로 자신의 생각을 표현할 수 있게 되는 것을 목표로 합니다.
          </p>
        </div>
      </section>

      <section className={section}>
        <h2 className={sectionTitle}>Writto가 지향하는 것</h2>
        <div className="mt-6 space-y-8">
          <div>
            <h3 className="font-sans text-base font-semibold tracking-normal">학습의 허들을 낮추기</h3>
            <p className={`mt-2 ${body} text-muted-foreground`}>
              어학 학습에서 동기 부여 유지는 가장 중요한 과제 중 하나입니다.
              관심 없는 주제로 학습을 계속하기는 어렵고, 많은 사람들이 중간에 포기하게 됩니다.
            </p>
          </div>
          <div>
            <h3 className="font-sans text-base font-semibold tracking-normal">AI를 통한 개인화</h3>
            <p className={`mt-2 ${body} text-muted-foreground`}>
              Writto는 AI를 활용하여 개인의 취미·관심사·상황에 맞는 주제를 생성합니다.
              자신과 관련된 주제이기 때문에 “쓰고 싶다”는 마음이 생기고, 학습을 계속할 수 있습니다.
              그런 경험을 제공하고 싶습니다.
            </p>
          </div>
        </div>
      </section>

      <section className={section}>
        <h2 className={sectionTitle}>소중히 여기는 것</h2>
        <dl className="mt-6 border-b border-border">
          {VALUES.map((value) => (
            <div key={value.title} className="grid gap-1 border-t border-border py-4 sm:grid-cols-[12rem_1fr] sm:gap-6">
              <dt className="font-semibold">{value.title}</dt>
              <dd className="text-muted-foreground">{value.description}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={section}>
        <h2 className={sectionTitle}>이름의 유래</h2>
        <p className="mt-6 font-serif text-2xl">Writto (릿토)</p>
        <p className={`mt-2 ${body}`}>
          <span className="font-semibold">Write</span> + <span className="font-semibold">Jot down</span>
          (간단히 적어두다)의 조어입니다.
        </p>
        <p className={`mt-2 ${body} text-muted-foreground`}>
          틈새 시간에 “잠깐 써볼까”라고 생각할 수 있는 가벼움을 소중히 여기고 있습니다.
        </p>
      </section>

      <section className={section}>
        <h2 className={sectionTitle}>서비스 개요</h2>
        <dl className="mt-6 border-b border-border">
          <div className="grid gap-1 border-t border-border py-4 sm:grid-cols-[12rem_1fr] sm:gap-6">
            <dt className="text-muted-foreground">서비스명</dt>
            <dd>Writto (릿토)</dd>
          </div>
          <div className="grid gap-1 border-t border-border py-4 sm:grid-cols-[12rem_1fr] sm:gap-6">
            <dt className="text-muted-foreground">서비스 시작</dt>
            <dd>2026년 2월</dd>
          </div>
          <div className="grid gap-1 border-t border-border py-4 sm:grid-cols-[12rem_1fr] sm:gap-6">
            <dt className="text-muted-foreground">운영</dt>
            <dd>
              <a href="https://knotwith.com" target="_blank" rel="noopener noreferrer" className={textLink}>
                knot
              </a>
            </dd>
          </div>
          <div className="grid gap-1 border-t border-border py-4 sm:grid-cols-[12rem_1fr] sm:gap-6">
            <dt className="text-muted-foreground">문의</dt>
            <dd>
              <a href="mailto:support@knotwith.com" className={textLink}>
                support@knotwith.com
              </a>
            </dd>
          </div>
        </dl>
      </section>

      <section className={section}>
        <h2 className={sectionTitle}>Writto 시작하기</h2>
        <p className={`mt-4 ${body} text-muted-foreground`}>무료로 시작할 수 있습니다. 먼저 체험해 보세요.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link to="/login" className={`${primaryButton} h-12 px-6`}>
            무료로 시작하기
          </Link>
          <Link to="/ko/pricing" className={`${secondaryButton} h-12 px-6`}>
            요금 플랜 보기
          </Link>
        </div>
      </section>
    </SitePage>
  );
}
