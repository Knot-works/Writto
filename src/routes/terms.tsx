import { SitePage, textLink } from "@/components/site/site-chrome";
import { useSEO } from "@/hooks/use-seo";

const SECTION = "py-8 first:pt-0 last:pb-0";
const HEADING = "mb-3 font-sans text-lg font-semibold tracking-normal!";
const BULLETS = "list-disc space-y-1.5 pl-5 marker:text-muted-foreground";
const NUMBERS = "list-decimal space-y-1.5 pl-5 marker:text-muted-foreground";

export default function TermsPage() {
  useSEO({
    title: "利用規約",
    description: "Writtoの利用規約。サービスをご利用いただく際の条件をご確認ください。",
    canonical: "/terms",
    hreflang: [
      { lang: "ja", url: "/terms" },
      { lang: "ko", url: "/ko/terms" },
      { lang: "x-default", url: "/terms" },
    ],
  });

  return (
    <SitePage lang="ja" title="利用規約" meta="最終更新日: 2026年2月8日">
      <div className="divide-y divide-border text-[15px] leading-[1.9]">
        <section className={SECTION}>
          <h2 className={HEADING}>第1条（適用）</h2>
          <p>
            本利用規約（以下「本規約」）は、Writto（以下「当サービス」）の利用に関する条件を定めるものです。ユーザーは、本規約に同意の上、当サービスを利用するものとします。
          </p>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>第2条（定義）</h2>
          <p className="mb-3">
            本規約において使用する用語の定義は、以下のとおりとします。
          </p>
          <ul className={BULLETS}>
            <li><strong>「ユーザー」:</strong> 当サービスを利用するすべての個人</li>
            <li><strong>「コンテンツ」:</strong> ユーザーが当サービスに投稿・入力するテキスト、データ等</li>
            <li><strong>「有料プラン」:</strong> 月額または年額の料金を支払うことで利用できるProプラン</li>
          </ul>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>第3条（アカウント登録）</h2>
          <ol className={NUMBERS}>
            <li>当サービスの利用には、Googleアカウントによる登録が必要です。</li>
            <li>ユーザーは、正確かつ最新の情報を提供する責任を負います。</li>
            <li>アカウントの管理責任はユーザーにあり、第三者への貸与・譲渡は禁止します。</li>
          </ol>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>第4条（サービスの内容）</h2>
          <p className="mb-3">
            当サービスは、以下の機能を提供します。
          </p>
          <ul className={BULLETS}>
            <li>AIを活用した英語ライティングのお題生成</li>
            <li>AIによる英文添削・フィードバック</li>
            <li>単語帳・学習履歴の管理</li>
            <li>辞書・表現検索</li>
          </ul>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>第5条（料金・支払い）</h2>
          <ol className={NUMBERS}>
            <li>無料プランは、トークン使用量に制限があります。</li>
            <li>有料プラン（Proプラン）の料金は、料金ページに記載のとおりとします。</li>
            <li>支払いはクレジットカードにより行い、決済処理はStripe, Inc.を通じて安全に行われます。</li>
            <li>有料プランは解約するまで自動更新されます。解約は設定画面からいつでも可能です。</li>
            <li>いったん支払われた料金は、法令に定める場合を除き、返金いたしません。</li>
          </ol>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>第6条（禁止事項）</h2>
          <p className="mb-3">
            ユーザーは、以下の行為を行ってはなりません。
          </p>
          <ul className={BULLETS}>
            <li>法令または公序良俗に違反する行為</li>
            <li>当サービスの運営を妨害する行為</li>
            <li>他のユーザーまたは第三者の権利を侵害する行為</li>
            <li>不正アクセス、リバースエンジニアリング等の行為</li>
            <li>当サービスを商業目的で利用する行為（許可なく）</li>
            <li>自動化ツールによる大量アクセス</li>
          </ul>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>第7条（知的財産権）</h2>
          <ol className={NUMBERS}>
            <li>当サービスに関する著作権、商標権その他の知的財産権は、運営者に帰属します。</li>
            <li>ユーザーが投稿したコンテンツの著作権はユーザーに帰属しますが、当サービスの運営・改善に利用することに同意するものとします。</li>
          </ol>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>第8条（免責事項）</h2>
          <ol className={NUMBERS}>
            <li>AIによる添削・フィードバックは参考情報であり、その正確性・完全性を保証するものではありません。</li>
            <li>当サービスは現状有姿で提供され、特定目的への適合性を保証しません。</li>
            <li>当サービスの利用により生じた損害について、運営者は故意または重過失がない限り責任を負いません。</li>
            <li>システム障害、メンテナンス等により、サービスが一時的に利用できない場合があります。</li>
          </ol>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>第9条（サービスの変更・終了）</h2>
          <p>
            運営者は、ユーザーへの事前通知により、当サービスの内容を変更し、または提供を終了することができます。サービス終了の場合、有料プランの未使用期間分については、合理的な方法により返金対応を行います。
          </p>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>第10条（規約の変更）</h2>
          <p>
            運営者は、必要に応じて本規約を変更することができます。変更後の規約は、当サービス上に掲載した時点で効力を生じます。重要な変更がある場合は、事前にお知らせします。
          </p>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>第11条（準拠法・管轄）</h2>
          <p>
            本規約の解釈および適用は日本法に準拠します。当サービスに関する紛争については、東京地方裁判所を第一審の専属的合意管轄裁判所とします。
          </p>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>第12条（お問い合わせ）</h2>
          <p>
            本規約に関するお問い合わせは、下記までご連絡ください。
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
