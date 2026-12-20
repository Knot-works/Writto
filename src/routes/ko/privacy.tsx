import { SitePage, textLink } from "@/components/site/site-chrome";
import { useSEO } from "@/hooks/use-seo";

const SECTION = "py-8 first:pt-0 last:pb-0";
const HEADING = "mb-3 font-sans text-lg font-semibold tracking-normal!";
const BULLETS = "list-disc space-y-1.5 pl-5 marker:text-muted-foreground";

export default function PrivacyPageKo() {
  useSEO({
    title: "개인정보 처리방침",
    description: "Writto 개인정보 처리방침. 개인정보 취급에 대해 설명합니다.",
    canonical: "/ko/privacy",
    hreflang: [
      { lang: "ja", url: "/privacy" },
      { lang: "ko", url: "/ko/privacy" },
      { lang: "x-default", url: "/privacy" },
    ],
  });

  return (
    <SitePage lang="ko" title="개인정보 처리방침" meta="최종 업데이트: 2026년 2월 8일">
      <div className="divide-y divide-border text-[15px] leading-[1.9]">
        <section className={SECTION}>
          <h2 className={HEADING}>1. 서문</h2>
          <p>
            Writto(이하 "본 서비스")는 사용자 여러분의 프라이버시를 존중하고 개인정보 보호에 노력하고 있습니다. 본 개인정보 처리방침은 본 서비스에서의 개인정보 취급에 대해 설명합니다.
          </p>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>2. 수집하는 정보</h2>
          <p className="mb-3">
            본 서비스에서는 다음의 정보를 수집할 수 있습니다.
          </p>
          <ul className={BULLETS}>
            <li><strong>계정 정보:</strong> Google 계정 인증 시 취득하는 이름, 이메일 주소, 프로필 사진</li>
            <li><strong>프로필 정보:</strong> 학습 목표, 레벨, 관심사, 직업·학교 정보 등 사용자가 임의로 입력하는 정보</li>
            <li><strong>학습 데이터:</strong> 라이팅 기록, 첨삭 결과, 단어장, 학습 통계</li>
            <li><strong>이용 현황:</strong> 서비스 이용 이력, 접속 로그</li>
          </ul>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>3. 정보 이용 목적</h2>
          <p className="mb-3">
            수집한 정보는 다음의 목적으로 이용합니다.
          </p>
          <ul className={BULLETS}>
            <li>서비스 제공·운영·개선</li>
            <li>개인화된 학습 경험 제공</li>
            <li>사용자 지원 제공</li>
            <li>서비스 관련 중요 안내 발송</li>
          </ul>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>4. 정보 공유</h2>
          <p>
            본 서비스는 다음의 경우를 제외하고 사용자의 개인정보를 제3자에게 제공하지 않습니다.
          </p>
          <ul className={`mt-3 ${BULLETS}`}>
            <li>사용자의 동의가 있는 경우</li>
            <li>법령에 근거한 경우</li>
            <li>서비스 제공에 필요한 업무 위탁처(Firebase, OpenAI 등)에 대한 제공</li>
          </ul>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>5. 외부 서비스 이용</h2>
          <p>
            본 서비스에서는 다음의 외부 서비스를 이용하고 있습니다. 각 서비스의 개인정보 처리방침도 확인해 주세요.
          </p>
          <ul className={`mt-3 ${BULLETS}`}>
            <li><strong>Google Firebase:</strong> 인증, 데이터베이스, 호스팅</li>
            <li><strong>Google Analytics:</strong> 서비스 이용 현황 분석(익명화된 데이터)</li>
            <li><strong>OpenAI:</strong> AI에 의한 첨삭·주제 생성 기능(API를 사용하며, 전송된 데이터는 OpenAI의 모델 학습에 사용되지 않습니다)</li>
            <li><strong>Stripe:</strong> 결제 처리(신용카드 정보는 본 서비스에서 보관하지 않으며, Stripe가 안전하게 관리합니다)</li>
          </ul>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>6. 데이터 보호</h2>
          <p>
            본 서비스는 사용자의 개인정보를 적절히 관리하고, 불법 접근, 분실, 파괴, 변조, 유출 등을 방지하기 위해 필요하고 적절한 보안 조치를 실시하고 있습니다.
          </p>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>7. 사용자의 권리</h2>
          <p>
            사용자는 자신의 개인정보에 대해 열람·정정·삭제를 요청할 권리가 있습니다. 계정 삭제는 설정 화면에서 진행할 수 있습니다. 기타 요청 사항은 아래 문의처로 연락해 주세요.
          </p>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>8. 방침 변경</h2>
          <p>
            본 방침은 법령 개정이나 서비스 변경에 따라 예고 없이 변경될 수 있습니다. 중요한 변경이 있는 경우 서비스 내에서 안내드립니다.
          </p>
        </section>

        <section className={SECTION}>
          <h2 className={HEADING}>9. 문의</h2>
          <p>
            본 방침에 관한 문의는 아래로 연락해 주세요.
          </p>
          <div className="mt-3">
            <p>
              <strong>이메일:</strong>{" "}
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
