import { Link } from "react-router-dom";
import { useSEO } from "@/hooks/use-seo";
import { SitePage, primaryButton, secondaryButton, textLink } from "@/components/site/site-chrome";

const VALUES = [
  {
    title: "パーソナライズ",
    description: "一人ひとりの目標と興味に合わせた学習体験を提供します。",
  },
  {
    title: "AI × 人間らしさ",
    description: "最新のAI技術を活用しながら、温かみのあるフィードバックを大切にします。",
  },
  {
    title: "継続しやすさ",
    description: "無理なく続けられる仕組みで、着実なスキルアップをサポートします。",
  },
];

const section = "mt-16 border-t border-border pt-8 first:mt-0";
const sectionTitle = "font-serif text-2xl sm:text-3xl";
const body = "text-[1.0625rem] leading-[1.9]";

export default function AboutPage() {
  useSEO({
    title: "Writtoについて",
    description: "Writtoは「書ける」自分になるためのAI英語ライティング学習サービス。一人ひとりの目標と興味に合わせた学習体験を提供します。",
    canonical: "/about",
    hreflang: [
      { lang: "ja", url: "/about" },
      { lang: "ko", url: "/ko/about" },
      { lang: "x-default", url: "/about" },
    ],
  });

  return (
    <SitePage
      lang="ja"
      title="Writtoについて"
      lead="「書ける」自分になるための、AI英語ライティング学習サービスです。"
    >
      <section className={section}>
        <h2 className={sectionTitle}>ミッション</h2>
        <div className={`mt-6 space-y-4 ${body}`}>
          <p>
            英語で「書く」力は、グローバル社会で活躍するための重要なスキルです。しかし、多くの人が「何を書けばいいかわからない」「添削してくれる人がいない」という壁に直面しています。
          </p>
          <p>
            Writtoは、AIの力を借りて、一人ひとりに最適な学習体験を提供することで、誰もが英語で自分の考えを表現できるようになることを目指しています。
          </p>
        </div>
      </section>

      <section className={section}>
        <h2 className={sectionTitle}>Writtoが目指すこと</h2>
        <div className="mt-6 space-y-8">
          <div>
            <h3 className="font-sans text-base font-semibold tracking-normal">学習のハードルを下げる</h3>
            <p className={`mt-2 ${body} text-muted-foreground`}>
              語学学習において、モチベーションの維持は最も重要な課題の一つです。興味のないトピックで学習を続けることは難しく、多くの人が途中で挫折してしまいます。
            </p>
          </div>
          <div>
            <h3 className="font-sans text-base font-semibold tracking-normal">AIによるパーソナライズ</h3>
            <p className={`mt-2 ${body} text-muted-foreground`}>
              Writtoは、AIを活用して一人ひとりの趣味・興味・状況に合わせたお題を生成します。自分に関係のあるトピックだからこそ「書きたい」と思え、学習が続けられる。そんな体験を提供したいと考えています。
            </p>
          </div>
        </div>
      </section>

      <section className={section}>
        <h2 className={sectionTitle}>大切にしていること</h2>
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
        <h2 className={sectionTitle}>名前の由来</h2>
        <p className="mt-6 font-serif text-2xl">Writto（リット）</p>
        <p className={`mt-2 ${body}`}>
          <span className="font-semibold">Write</span> + <span className="font-semibold">Jot down</span>
          （さっと書き留める）の造語です。
        </p>
        <p className={`mt-2 ${body} text-muted-foreground`}>
          隙間時間に「ちょっと書こう」と思えるような、気軽さを大切にしています。
        </p>
      </section>

      <section className={section}>
        <h2 className={sectionTitle}>サービス概要</h2>
        <dl className="mt-6 border-b border-border">
          <div className="grid gap-1 border-t border-border py-4 sm:grid-cols-[12rem_1fr] sm:gap-6">
            <dt className="text-muted-foreground">サービス名</dt>
            <dd>Writto（リット）</dd>
          </div>
          <div className="grid gap-1 border-t border-border py-4 sm:grid-cols-[12rem_1fr] sm:gap-6">
            <dt className="text-muted-foreground">サービス開始</dt>
            <dd>2026年2月</dd>
          </div>
          <div className="grid gap-1 border-t border-border py-4 sm:grid-cols-[12rem_1fr] sm:gap-6">
            <dt className="text-muted-foreground">運営</dt>
            <dd>
              <a href="https://knotwith.com" target="_blank" rel="noopener noreferrer" className={textLink}>
                knot
              </a>
            </dd>
          </div>
          <div className="grid gap-1 border-t border-border py-4 sm:grid-cols-[12rem_1fr] sm:gap-6">
            <dt className="text-muted-foreground">お問い合わせ</dt>
            <dd>
              <a href="mailto:support@knotwith.com" className={textLink}>
                support@knotwith.com
              </a>
            </dd>
          </div>
        </dl>
      </section>

      <section className={section}>
        <h2 className={sectionTitle}>Writtoを始める</h2>
        <p className={`mt-4 ${body} text-muted-foreground`}>無料で始められます。まずはお試しください。</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link to="/login" className={`${primaryButton} h-12 px-6`}>
            無料で始める
          </Link>
          <Link to="/pricing" className={`${secondaryButton} h-12 px-6`}>
            料金プランを見る
          </Link>
        </div>
      </section>
    </SitePage>
  );
}
