import { Link, useParams, Navigate } from "react-router-dom";
import { useSEO } from "@/hooks/use-seo";
import { SiteFooter, SiteHeader, primaryButton } from "@/components/site/site-chrome";
import { getTopicBySlug } from "@/data/topics";
import { topicsKo } from "@/data/topics-ko";

const SPLIT = "lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16";
const SECTION_TITLE = "font-serif text-3xl leading-tight lg:sticky lg:top-24 lg:self-start";

export default function TopicPage() {
  const { slug } = useParams<{ slug: string }>();
  const topic = slug ? getTopicBySlug(slug) : undefined;

  // Redirect to 404 if topic not found
  if (!topic) {
    return <Navigate to="/404" replace />;
  }

  // Check if Korean version exists
  const koTopic = topicsKo.find((t) => t.jaSlug === topic.slug);

  useSEO({
    title: topic.metaTitle.replace(" | Writto", ""),
    description: topic.metaDescription,
    canonical: `/topics/${topic.slug}`,
    structuredData: {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: topic.metaTitle,
      description: topic.metaDescription,
      url: `https://writto.knotwith.com/topics/${topic.slug}`,
      inLanguage: "ja",
      provider: {
        "@type": "Organization",
        name: "Writto",
        url: "https://writto.knotwith.com",
      },
    },
    hreflang: koTopic
      ? [
          { lang: "ja", url: `/topics/${topic.slug}` },
          { lang: "ko", url: `/ko/topics/${koTopic.slug}` },
          { lang: "x-default", url: `/topics/${topic.slug}` },
        ]
      : [{ lang: "ja", url: `/topics/${topic.slug}` }],
  });

  return (
    <div lang="ja" className="site min-h-screen bg-background">
      <SiteHeader lang="ja" />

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
              Writtoで練習をはじめる
            </Link>
          </div>
        </section>

        <section className="border-t border-border">
          <div className={`mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:py-24 ${SPLIT}`}>
            <h2 className={SECTION_TITLE}>Writtoでできること</h2>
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
            <h2 className={SECTION_TITLE}>練習できるお題の例</h2>
            <ul className="divide-y divide-border border-y border-border">
              {topic.content.samplePrompts.map((prompt) => (
                <li key={prompt} className="py-5 text-[1.0625rem] leading-[1.8]">
                  「{prompt}」
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border-t border-border">
          <div className={`mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:py-24 ${SPLIT}`}>
            <h2 className={SECTION_TITLE}>学習のポイント</h2>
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
              <h2 className="font-serif text-3xl leading-tight sm:text-[2.75rem]">今すぐライティング練習をはじめよう</h2>
              <p className="mt-4 text-muted-foreground">AIがあなたの英作文を即座に添削。弱点を把握して効率的にレベルアップできます。</p>
            </div>
            <Link to="/login" className={`${primaryButton} h-12 shrink-0 px-7 text-base`}>
              無料ではじめる
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter
        lang="ja"
        note={
          <>
            <p>※ 本サービスは各試験の運営団体とは一切関係ありません。</p>
            <p className="mt-1">
              TOEIC®およびTOEFL®はETSの登録商標です。
              英検®は公益財団法人日本英語検定協会の登録商標です。
              IELTSはBritish Council、IDP、Cambridge Assessment Englishの共同所有です。
            </p>
          </>
        }
      />
    </div>
  );
}
