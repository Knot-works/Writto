import { Link } from "react-router-dom";
import { SitePage, primaryButton, secondaryButton } from "@/components/site/site-chrome";
import { useSEO } from "@/hooks/use-seo";

export default function NotFoundPage() {
  useSEO({
    title: "ページが見つかりません",
    description: "お探しのページは見つかりませんでした。",
    noindex: true,
  });

  return (
    <SitePage
      lang="ja"
      title="ページが見つかりません"
      lead="お探しのページは移動または削除された可能性があります。URLをご確認いただくか、トップページからお探しください。"
      meta="エラーコード 404"
    >
      <div className="flex flex-wrap gap-3">
        <Link to="/" className={`${primaryButton} h-11 px-5 text-sm`}>
          トップページへ
        </Link>
        <button
          type="button"
          onClick={() => window.history.back()}
          className={`${secondaryButton} h-11 px-5 text-sm`}
        >
          前のページへ戻る
        </button>
      </div>
    </SitePage>
  );
}
