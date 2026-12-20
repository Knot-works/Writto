import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { SitePage, textLink } from "@/components/site/site-chrome";
import { useSEO } from "@/hooks/use-seo";

interface FAQItem {
  question: string;
  answer: string;
  category: string;
}

const FAQ_ITEMS: FAQItem[] = [
  // サービスについて
  {
    category: "サービスについて",
    question: "Writtoとはどのようなサービスですか？",
    answer: "Writtoは、AIを活用した英語ライティング学習サービスです。あなたの目標や興味に合わせたお題でライティング練習を行い、AIが即座に添削・フィードバックを提供します。文法・語彙・構成・内容の4軸で詳細な評価を受けられます。",
  },
  {
    category: "サービスについて",
    question: "どのようなレベルの学習者に向いていますか？",
    answer: "初級者から上級者まで、幅広いレベルの方にご利用いただけます。初回設定で選択したレベルに応じて、お題の難易度や推奨語数が自動調整されます。",
  },
  {
    category: "サービスについて",
    question: "スマートフォンでも使えますか？",
    answer: "はい、スマートフォンのブラウザからもご利用いただけます。ただし、長文の入力にはパソコンやタブレットの方が快適です。",
  },
  // 料金・プラン
  {
    category: "料金・プラン",
    question: "無料プランと有料プランの違いは何ですか？",
    answer: "無料プランでは20,000トークン（約6セッション分）をお試しいただけます。Proプランでは月間200万トークン、高精度モデル（GPT-4o）による添削、無制限の学習履歴・単語帳、手書き文字認識（OCR）機能をご利用いただけます。",
  },
  {
    category: "料金・プラン",
    question: "トークンとは何ですか？",
    answer: "トークンはAIが処理するテキストの単位です。添削1回で約2,500トークン、お題生成で約1,100トークンを消費します。Proプランのトークンは請求サイクルごとにリセットされます。",
  },
  {
    category: "料金・プラン",
    question: "Proプランの料金はいくらですか？",
    answer: "ローンチ記念価格（2026年5月末まで）として、月額プランは980円、年額プランは9,400円でご提供しています。通常価格は月額1,280円、年額9,800円です。期間中にご契約いただくとお得にご利用いただけます。",
  },
  {
    category: "料金・プラン",
    question: "いつでも解約できますか？",
    answer: "はい、いつでも解約可能です。設定画面の「サブスクリプションを管理」から手続きできます。解約後も、お支払い済みの期間が終了するまではサービスをご利用いただけます。",
  },
  {
    category: "料金・プラン",
    question: "支払い方法は何に対応していますか？",
    answer: "クレジットカード（Visa、Mastercard、American Express、JCB）に対応しています。決済はStripeを通じて安全に処理されます。",
  },
  // 機能について
  {
    category: "機能について",
    question: "どのようなライティングモードがありますか？",
    answer: "7つのモードがあります。「目標特化」はビジネス・試験など目標に直結するお題、「趣味・興味」は楽しく書けるテーマ、「ビジネス」「日常」「社会問題」はシーン別のお題、「表現リクエスト」は特定の英語表現を練習するモード、「カスタムお題」は自由にテーマを設定できるモードです。",
  },
  {
    category: "機能について",
    question: "添削ではどのようなフィードバックがもらえますか？",
    answer: "文法・語彙・構成・内容の4軸で評価され、S〜Dのランクが付きます。具体的な改善ポイント、より良い表現の提案、模範解答も提供されます。添削結果についてAIに追加で質問することもできます。",
  },
  {
    category: "機能について",
    question: "単語帳機能について教えてください",
    answer: "添削結果画面から気になる単語や表現をワンタップで保存できます。保存した単語は「単語帳」ページでいつでも確認・復習できます。無料プランでは50件まで、Proプランでは無制限に保存できます。",
  },
  {
    category: "機能について",
    question: "手書き文字認識（OCR）とは何ですか？",
    answer: "Proプラン限定の機能です。手書きのノートや紙に書いた英文を撮影してアップロードすると、AIがテキストに変換します。紙で下書きしてからデジタルで添削を受けたい方に便利です。",
  },
  // アカウント
  {
    category: "アカウント",
    question: "アカウントを削除するにはどうすればいいですか？",
    answer: "設定画面の最下部にある「アカウント削除」から削除できます。削除すると、すべての学習データが完全に削除され、復元できませんのでご注意ください。",
  },
  {
    category: "アカウント",
    question: "Googleアカウント以外でログインできますか？",
    answer: "現在はGoogleアカウントのみに対応しています。",
  },
  {
    category: "アカウント",
    question: "データはどのように保護されていますか？",
    answer: "データはGoogle Cloud（Firebase）上に安全に保存されています。通信はすべてSSL/TLSで暗号化され、決済情報はStripeが安全に管理します。また、OpenAI APIの規約により、API経由で送信されたデータはOpenAIのモデル学習に使用されません（[詳細](https://platform.openai.com/docs/models#how-we-use-your-data)）。",
  },
];

const CATEGORIES = [...new Set(FAQ_ITEMS.map((item) => item.category))];

// Generate FAQ structured data for SEO
const FAQ_STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ_ITEMS.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.answer.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"), // Strip markdown links
    },
  })),
};

// Render answer text with clickable links
function renderAnswerWithLinks(text: string) {
  // Match URLs in the format [label](url) or plain https:// URLs
  const linkRegex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s]+)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match;

  while ((match = linkRegex.exec(text)) !== null) {
    // Add text before the match
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    if (match[1] && match[2]) {
      // [label](url) format
      parts.push(
        <a
          key={match.index}
          href={match[2]}
          target="_blank"
          rel="noopener noreferrer"
          className={textLink}
        >
          {match[1]}
        </a>
      );
    } else if (match[3]) {
      // Plain URL format
      parts.push(
        <a
          key={match.index}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
          className={textLink}
        >
          {match[3]}
        </a>
      );
    }

    lastIndex = match.index + match[0].length;
  }

  // Add remaining text
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length > 0 ? parts : text;
}

function FAQAccordion({ item, id, isOpen, onToggle }: { item: FAQItem; id: string; isOpen: boolean; onToggle: () => void }) {
  return (
    <div className="border-b border-border">
      <h3 className="font-sans text-base tracking-normal">
        <button
          type="button"
          id={`${id}-q`}
          aria-expanded={isOpen}
          aria-controls={`${id}-a`}
          onClick={onToggle}
          className="group flex w-full items-start justify-between gap-6 py-5 text-left font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span>{item.question}</span>
          <ChevronDown
            aria-hidden="true"
            strokeWidth={1.75}
            className={`mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-[transform,color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:text-foreground motion-reduce:transition-none ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </button>
      </h3>
      <div
        id={`${id}-a`}
        role="region"
        aria-labelledby={`${id}-q`}
        inert={!isOpen}
        className={`grid transition-[grid-template-rows] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
          isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <p className="max-w-[40rem] pb-6 text-[15px] leading-[1.85] text-muted-foreground">
            {renderAnswerWithLinks(item.answer)}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function FAQPage() {
  useSEO({
    title: "よくある質問",
    description: "Writtoに関するよくある質問と回答。サービス内容、料金プラン、機能、アカウントについてお答えします。",
    canonical: "/faq",
    structuredData: FAQ_STRUCTURED_DATA,
    hreflang: [
      { lang: "ja", url: "/faq" },
      { lang: "ko", url: "/ko/faq" },
      { lang: "x-default", url: "/faq" },
    ],
  });

  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const handleToggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <SitePage lang="ja" title="よくある質問" lead="Writtoについて、よく寄せられる質問にお答えします。">
      <div className="space-y-14">
        {CATEGORIES.map((category) => {
          const categoryItems = FAQ_ITEMS.filter((item) => item.category === category);
          const startIndex = FAQ_ITEMS.findIndex((item) => item.category === category);

          return (
            <section key={category} aria-label={category}>
              <h2 className="font-serif text-2xl leading-tight">{category}</h2>
              <div className="mt-4 border-t border-border">
                {categoryItems.map((item, idx) => (
                  <FAQAccordion
                    key={startIndex + idx}
                    id={`faq-${startIndex + idx}`}
                    item={item}
                    isOpen={openIndex === startIndex + idx}
                    onToggle={() => handleToggle(startIndex + idx)}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <p className="mt-16 text-muted-foreground">
        ここで解決しない場合は、
        <Link to="/contact" className={textLink}>
          お問い合わせ
        </Link>
        からご連絡ください。
      </p>
    </SitePage>
  );
}
