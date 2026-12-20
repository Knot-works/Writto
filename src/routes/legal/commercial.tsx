import { SitePage, textLink } from "@/components/site/site-chrome";
import { useSEO } from "@/hooks/use-seo";

const SECTION_HEADING = "mb-3 font-sans text-lg font-semibold tracking-normal!";
const ROW = "flex flex-col py-4 sm:table-row sm:py-0";
const LABEL = "text-left align-top text-sm font-normal text-muted-foreground sm:w-48 sm:py-4 sm:pr-6 sm:text-[15px]";
const VALUE = "pt-1 sm:py-4";

export default function CommercialPage() {
  useSEO({
    title: "特定商取引法に基づく表記",
    description: "Writtoの特定商取引法に基づく表記。販売事業者情報、支払い方法、返品規定などをご確認ください。",
    canonical: "/legal/commercial",
  });

  return (
    <SitePage lang="ja" title="特定商取引法に基づく表記" meta="最終更新日: 2026年2月8日">
      <table className="w-full text-[15px] leading-[1.8]">
        <tbody className="divide-y divide-border border-y border-border">
          <tr className={ROW}>
            <th scope="row" className={LABEL}>
              販売事業者名
            </th>
            <td className={VALUE}>
              個人事業（Writto運営）
            </td>
          </tr>
          <tr className={ROW}>
            <th scope="row" className={LABEL}>
              運営責任者
            </th>
            <td className={VALUE}>
              請求があった場合、遅滞なく開示いたします
            </td>
          </tr>
          <tr className={ROW}>
            <th scope="row" className={LABEL}>
              所在地
            </th>
            <td className={VALUE}>
              請求があった場合、遅滞なく開示いたします
            </td>
          </tr>
          <tr className={ROW}>
            <th scope="row" className={LABEL}>
              電話番号
            </th>
            <td className={VALUE}>
              請求があった場合、遅滞なく開示いたします
            </td>
          </tr>
          <tr className={ROW}>
            <th scope="row" className={LABEL}>
              メールアドレス
            </th>
            <td className={VALUE}>
              <a href="mailto:support@knotwith.com" className={textLink}>
                support@knotwith.com
              </a>
            </td>
          </tr>
          <tr className={ROW}>
            <th scope="row" className={LABEL}>
              販売価格
            </th>
            <td className={VALUE}>
              <p className="font-medium">ローンチ記念価格（2026年5月末まで）</p>
              <p>Proプラン月額: 980円（税込）</p>
              <p>Proプラン年額: 9,400円（税込）</p>
              <p className="mt-3 font-medium">通常価格（2026年6月以降）</p>
              <p>Proプラン月額: 1,280円（税込）</p>
              <p>Proプラン年額: 9,800円（税込）</p>
              <p className="mt-3 text-sm text-muted-foreground">※ 無料プランは0円でご利用いただけます</p>
            </td>
          </tr>
          <tr className={ROW}>
            <th scope="row" className={LABEL}>
              販売価格以外の費用
            </th>
            <td className={VALUE}>
              インターネット接続料金、通信料金はお客様のご負担となります
            </td>
          </tr>
          <tr className={ROW}>
            <th scope="row" className={LABEL}>
              支払方法
            </th>
            <td className={VALUE}>
              <p>クレジットカード（Visa、Mastercard、American Express、JCB）</p>
              <p className="mt-1 text-sm text-muted-foreground">※ 決済処理はStripe, Inc.を通じて行われます</p>
            </td>
          </tr>
          <tr className={ROW}>
            <th scope="row" className={LABEL}>
              支払時期
            </th>
            <td className={VALUE}>
              月額プラン: 毎月の契約日に自動課金<br />
              年額プラン: 契約時および1年ごとの契約更新日に自動課金
            </td>
          </tr>
          <tr className={ROW}>
            <th scope="row" className={LABEL}>
              サービス提供時期
            </th>
            <td className={VALUE}>
              お支払い確認後、即時
            </td>
          </tr>
          <tr className={ROW}>
            <th scope="row" className={LABEL}>
              返品・キャンセル
            </th>
            <td className={VALUE}>
              <p>デジタルコンテンツの性質上、お支払い後の返金は原則としてお受けできません。</p>
              <p className="mt-2">サービスの解約はいつでも可能です。解約後も契約期間終了までサービスをご利用いただけます。</p>
            </td>
          </tr>
          <tr className={ROW}>
            <th scope="row" className={LABEL}>
              動作環境
            </th>
            <td className={VALUE}>
              <p>推奨ブラウザ: Google Chrome、Safari、Firefox、Microsoft Edge（いずれも最新版）</p>
              <p className="mt-1 text-sm text-muted-foreground">※ JavaScript が有効である必要があります</p>
            </td>
          </tr>
        </tbody>
      </table>

      <section className="mt-12 text-[15px] leading-[1.9]">
        <h2 className={SECTION_HEADING}>お問い合わせ</h2>
        <p>
          ご不明な点がございましたら、下記メールアドレスまでお問い合わせください。
        </p>
        <p className="mt-3">
          <a href="mailto:support@knotwith.com" className={textLink}>
            support@knotwith.com
          </a>
        </p>
      </section>
    </SitePage>
  );
}
