import { SitePage, textLink } from "@/components/site/site-chrome";
import { useSEO } from "@/hooks/use-seo";

const SECTION = "py-8 first:pt-0 last:pb-0";
const HEADING = "mb-3 font-sans text-lg font-semibold tracking-normal!";
const BULLETS = "list-disc space-y-1.5 pl-5 marker:text-muted-foreground";

export default function PrivacyPage() {
  useSEO({
    title: "プライバシーポリシー",
    description: "Writtoのプライバシーポリシー。個人情報の取り扱いについてご説明します。",
    canonical: "/privacy",
    hreflang: [
      { lang: "ja", url: "/privacy" },
      { lang: "ko", url: "/ko/privacy" },
      { lang: "x-default", url: "/privacy" },
    ],
  });

  return (
    <SitePage lang="ja" title="プライバシーポリシー" meta="最終更新日: 2026年2月8日">
      <div className="divide-y divide-border text-[15px] leading-[1.9]">
        <section className={SECTION}>
          <h2 className={HEADING}>1. はじめに</h2>
          <p>
            Writto（以下「当サービス」）は、ユーザーの皆様のプライバシーを尊重し、個人情報の保護に努めています。本プライバシーポリシーは、当サービスにおける個人情報の取り扱いについて説明します。
          </p>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>2. 収集する情報</h2>
          <p className="mb-3">
            当サービスでは、以下の情報を収集することがあります。
          </p>
          <ul className={BULLETS}>
            <li><strong>アカウント情報:</strong> Googleアカウントによる認証時に取得する氏名、メールアドレス、プロフィール画像</li>
            <li><strong>プロフィール情報:</strong> 学習目標、レベル、興味・関心、職業・学校情報など、ユーザーが任意で入力する情報</li>
            <li><strong>学習データ:</strong> ライティング履歴、添削結果、単語帳、学習統計</li>
            <li><strong>利用状況:</strong> サービスの利用履歴、アクセスログ</li>
          </ul>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>3. 情報の利用目的</h2>
          <p className="mb-3">
            収集した情報は、以下の目的で利用します。
          </p>
          <ul className={BULLETS}>
            <li>サービスの提供・運営・改善</li>
            <li>パーソナライズされた学習体験の提供</li>
            <li>ユーザーサポートの提供</li>
            <li>サービスに関する重要なお知らせの送信</li>
          </ul>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>4. 情報の共有</h2>
          <p>
            当サービスは、以下の場合を除き、ユーザーの個人情報を第三者に提供することはありません。
          </p>
          <ul className={`mt-3 ${BULLETS}`}>
            <li>ユーザーの同意がある場合</li>
            <li>法令に基づく場合</li>
            <li>サービス提供に必要な業務委託先（Firebase、OpenAI等）への提供</li>
          </ul>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>5. 外部サービスの利用</h2>
          <p>
            当サービスでは、以下の外部サービスを利用しています。各サービスのプライバシーポリシーもご確認ください。
          </p>
          <ul className={`mt-3 ${BULLETS}`}>
            <li><strong>Google Firebase:</strong> 認証、データベース、ホスティング</li>
            <li><strong>Google Analytics:</strong> サービスの利用状況分析（匿名化されたデータ）</li>
            <li><strong>OpenAI:</strong> AIによる添削・お題生成機能（APIを使用しており、送信されたデータはOpenAIのモデル学習に使用されません）</li>
            <li><strong>Stripe:</strong> 決済処理（クレジットカード情報は当サービスでは保持せず、Stripeが安全に管理します）</li>
          </ul>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>6. データの保護</h2>
          <p>
            当サービスは、ユーザーの個人情報を適切に管理し、不正アクセス、紛失、破壊、改ざん、漏洩などを防止するため、必要かつ適切なセキュリティ対策を実施しています。
          </p>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>7. ユーザーの権利</h2>
          <p>
            ユーザーは、自身の個人情報について、開示・訂正・削除を請求する権利を有します。アカウント削除は設定画面から行うことができます。その他のご要望は、下記お問い合わせ先までご連絡ください。
          </p>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>8. ポリシーの変更</h2>
          <p>
            本ポリシーは、法令の改正やサービスの変更に伴い、予告なく変更されることがあります。重要な変更がある場合は、サービス内でお知らせします。
          </p>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>9. お問い合わせ</h2>
          <p>
            本ポリシーに関するお問い合わせは、下記までご連絡ください。
          </p>
          <div className="mt-3">
            <p>
              <strong>メールアドレス:</strong>{" "}
              <a href="mailto:support@knotwith.com" className={textLink}>
                support@knotwith.com
              </a>
            </p>
          </div>
        </section>
      </div>
    </SitePage>
  );
}
