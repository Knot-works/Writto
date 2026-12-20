import { Link, useParams, Navigate } from "react-router-dom";
import { useSEO } from "@/hooks/use-seo";
import { SiteFooter, SiteHeader, primaryButton } from "@/components/site/site-chrome";
import { getTopicKoBySlug } from "@/data/topics-ko";
import { getTopicBySlug } from "@/data/topics";

const SPLIT = "lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16";
const SECTION_TITLE = "font-serif text-3xl leading-tight lg:sticky lg:top-24 lg:self-start";

export default function TopicPageKo() {
  const { slug } = useParams<{ slug: string }>();
  const topic = slug ? getTopicKoBySlug(slug) : undefined;

  // Redirect to 404 if topic not found
  if (!topic) {
    return <Navigate to="/404" replace />;
  }

  // Get Japanese equivalent for hreflang
  const jaTopic = topic.jaSlug ? getTopicBySlug(topic.jaSlug) : undefined;

  useSEO({
    title: topic.metaTitle.replace(" | Writto", ""),
    description: topic.metaDescription,
    canonical: `/ko/topics/${topic.slug}`,
    structuredData: {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: topic.metaTitle,
      description: topic.metaDescription,
      url: `https://writto.knotwith.com/ko/topics/${topic.slug}`,
      inLanguage: "ko",
      provider: {
        "@type": "Organization",
        name: "Writto",
        url: "https://writto.knotwith.com",
      },
    },
    hreflang: jaTopic
      ? [
          { lang: "ko", url: `/ko/topics/${topic.slug}` },
          { lang: "ja", url: `/topics/${jaTopic.slug}` },
          { lang: "x-default", url: `/topics/${jaTopic.slug}` },
        ]
      : [{ lang: "ko", url: `/ko/topics/${topic.slug}` }],
  });

  return (
    <div lang="ko" className="site min-h-screen bg-background">
      <SiteHeader lang="ko" />

      <main>
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:pb-24 lg:pt-20">
          <div className="max-w-3xl">
            <h1 className="font-serif text-[1.75rem] leading-[1.35] sm:text-[2.75rem] sm:leading-[1.25]">
              {topic.content.heading}
            </h1>
            <p className="mt-6 text-[1.0625rem] leading-[1.85] text-muted-foreground">
              {topic.content.intro}
            </p>
            <Link to="/login" className={`${primaryButton} mt-8 h-12 px-7 text-base`}>
              Writto로 연습 시작하기
            </Link>
          </div>
        </section>

        <section className="border-t border-border">
          <div className={`mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:py-24 ${SPLIT}`}>
            <h2 className={SECTION_TITLE}>Writto로 할 수 있는 것</h2>
            <ul className="grid gap-x-10 sm:grid-cols-2">
              {topic.content.features.map((feature) => (
                <li key={feature} className="border-t border-border py-5 text-[15px] leading-[1.85]">
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border-t border-border">
          <div className={`mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:py-24 ${SPLIT}`}>
            <h2 className={SECTION_TITLE}>연습할 수 있는 주제 예시</h2>
            <ul className="divide-y divide-border border-y border-border">
              {topic.content.samplePrompts.map((prompt) => (
                <li key={prompt} className="py-5 text-[1.0625rem] leading-[1.8]">
                  “{prompt}”
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border-t border-border">
          <div className={`mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:py-24 ${SPLIT}`}>
            <h2 className={SECTION_TITLE}>학습 포인트</h2>
            <ol>
              {topic.content.tips.map((tip, index) => (
                <li key={tip} className="flex gap-4 border-t border-border py-5 text-[15px] leading-[1.85]">
                  <span className="w-4 shrink-0 tabular-nums text-muted-foreground">{index + 1}</span>
                  <p>{tip}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="border-t border-border bg-card">
          <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-20 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:py-24">
            <div>
              <h2 className="font-serif text-3xl leading-tight sm:text-[2.75rem]">지금 바로 라이팅 연습을 시작하세요</h2>
              <p className="mt-4 text-muted-foreground">AI가 당신의 영작문을 즉시 첨삭해 드립니다. 약점을 파악하고 효율적으로 레벨업하세요.</p>
            </div>
            <Link to="/login" className={`${primaryButton} h-12 shrink-0 px-7 text-base`}>
              무료로 시작하기
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter
        lang="ko"
        note={
          <>
            <p>※ 본 서비스는 각 시험 운영 기관과 관련이 없습니다.</p>
            <p className="mt-1">
              TOEIC® 및 TOEFL®은 ETS의 등록 상표입니다. IELTS는 British Council,
              IDP, Cambridge Assessment English의 공동 소유입니다.
            </p>
          </>
        }
      />
    </div>
  );
}
