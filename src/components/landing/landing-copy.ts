export type LandingCopy = {
  lang: "ja" | "ko";
  hero: { title: string[]; lead: string; cta: string; note: string };
  preview: {
    title: string;
    prompt: string;
    words: string;
    overall: string;
    axes: [string, string, string, string];
    noteLabel: string;
    noteText: string;
  };
  features: { title: string; items: { title: string; text: string }[] };
  steps: { title: string; items: { title: string; text: string }[] };
  cta: { title: string; text: string; button: string; note: string };
};

export const landingJa: LandingCopy = {
  lang: "ja",
  hero: {
    title: ["英語で「書ける」", "自分になる。"],
    lead: "英検・TOEIC対策からビジネス英語まで。書いた英文をAIがすぐに添削し、文法・語彙・構成・内容の4観点で直すところを示します。",
    cta: "無料で始める",
    note: "Googleアカウントで登録・クレジットカード不要",
  },
  preview: {
    title: "添削結果の例",
    prompt: "お題",
    words: "49語",
    overall: "総合",
    axes: ["文法", "語彙", "構成", "内容"],
    noteLabel: "語彙・コロケーション",
    noteText: "「会議を開く」は hold a meeting と言うのが自然です。",
  },
  features: {
    title: "Writtoでできること",
    items: [
      {
        title: "あなた向けのお題",
        text: "目標と興味に合わせて、AIがお題を作ります。職業や学校、趣味まで踏まえた「自分ごと」のお題です。",
      },
      {
        title: "7つのライティングモード",
        text: "目標や趣味に合わせたお題、ビジネス・日常・社会問題の場面別のお題、表現リクエスト、自由なお題から選べます。",
      },
      {
        title: "送ってすぐ添削",
        text: "英文を送ると、AIがその場で添削します。模範解答も一緒に届きます。",
      },
      {
        title: "4観点のランク評価",
        text: "文法・語彙・構成・内容をS〜Dで評価し、直すところを具体的に示します。",
      },
      {
        title: "単語帳と表現ノート",
        text: "添削で出会った単語や表現をワンタップで保存。復習クイズでくり返し覚えられます。",
      },
      {
        title: "学習の記録",
        text: "書いた英文と添削結果はすべて残ります。ランクの推移と連続学習日数で、伸びを確かめられます。",
      },
    ],
  },
  steps: {
    title: "使い方",
    items: [
      { title: "お題を選ぶ", text: "7つのモードから選ぶか、AIにお題を作ってもらいます。" },
      { title: "英語で書く", text: "お題に沿って英文を書きます。語数カウンターで目標の語数を確かめられます。" },
      { title: "AIが添削", text: "ランク評価、直すところ、模範解答がすぐに届きます。" },
    ],
  },
  cta: {
    title: "まずは1本、書いてみる。",
    text: "無料プランで添削まで試せます。気に入ったらProプランへ。",
    button: "無料で始める",
    note: "登録無料・クレジットカード不要",
  },
};

export const landingKo: LandingCopy = {
  lang: "ko",
  hero: {
    title: ["영어로 ‘쓸 수 있는’", "나를 만들다."],
    lead: "토익·토플 대비부터 비즈니스 영어까지. 작성한 영문을 AI가 바로 첨삭하고, 문법·어휘·구성·내용 4가지 관점에서 고칠 부분을 알려 줍니다.",
    cta: "무료로 시작하기",
    note: "Google 계정으로 가입 · 신용카드 불필요",
  },
  preview: {
    title: "첨삭 결과 예시",
    prompt: "주제",
    words: "49단어",
    overall: "종합",
    axes: ["문법", "어휘", "구성", "내용"],
    noteLabel: "어휘 · 콜로케이션",
    noteText: "‘회의를 열다’는 hold a meeting이라고 하는 것이 자연스럽습니다.",
  },
  features: {
    title: "Writto로 할 수 있는 것",
    items: [
      {
        title: "나에게 맞는 주제",
        text: "목표와 관심사에 맞춰 AI가 주제를 만듭니다. 직업, 학교, 취미까지 반영한 ‘나만의’ 주제입니다.",
      },
      {
        title: "7가지 라이팅 모드",
        text: "목표와 취미에 맞춘 주제, 비즈니스·일상·사회 문제 등 상황별 주제, 표현 요청, 자유 주제 중에서 고를 수 있습니다.",
      },
      {
        title: "제출하면 바로 첨삭",
        text: "영문을 제출하면 AI가 그 자리에서 첨삭합니다. 모범 답안도 함께 받을 수 있습니다.",
      },
      {
        title: "4가지 관점의 랭크 평가",
        text: "문법·어휘·구성·내용을 S~D로 평가하고, 고칠 부분을 구체적으로 보여 줍니다.",
      },
      {
        title: "단어장과 표현 노트",
        text: "첨삭에서 만난 단어와 표현을 원탭으로 저장하고, 복습 퀴즈로 다시 익힐 수 있습니다.",
      },
      {
        title: "학습 기록",
        text: "작성한 영문과 첨삭 결과가 모두 남습니다. 랭크 변화와 연속 학습일로 성장을 확인할 수 있습니다.",
      },
    ],
  },
  steps: {
    title: "사용법",
    items: [
      { title: "주제 선택", text: "7가지 모드에서 주제를 고르거나 AI가 만들어 줍니다." },
      { title: "영어로 작성", text: "주제에 맞게 영문을 작성합니다. 단어 수 카운터로 목표 단어 수를 확인할 수 있습니다." },
      { title: "AI 첨삭", text: "랭크 평가, 고칠 부분, 모범 답안을 바로 받아 볼 수 있습니다." },
    ],
  },
  cta: {
    title: "먼저 한 편, 써 보세요.",
    text: "무료 플랜으로 첨삭까지 체험할 수 있습니다. 마음에 드시면 Pro 플랜으로.",
    button: "무료로 시작하기",
    note: "가입 무료 · 신용카드 불필요",
  },
};
