import type { GeminiOrderJson, PresetTranscript, StructuredOrder } from "../types";
import { SENIOR_PROFILE, estimateMockYen } from "../utils/geo";

export function buildStructuredOrderFromJson(rawJson: GeminiOrderJson): StructuredOrder {
  const joinedJa = rawJson.items.map((i) => `${i.name_ja} ${i.name_ko}`).join(" ");
  const hasHeavy =
    joinedJa.includes("米") ||
    joinedJa.includes("쌀") ||
    joinedJa.includes("水") ||
    joinedJa.includes("생수");
  const hasPharmacy = rawJson.stores.some((s) => s.type === "약국");

  const carryKo = hasHeavy
    ? "무거운 물품 현관·부엌 안쪽 운반"
    : "현관 앞 안전 전달 및 대면 안부 확인";
  const carryJa = hasHeavy
    ? "重い荷物は玄関・台所まで運び入れ"
    : "玄関先での手渡し・対面見守り";

  const pharmacyRuleKo = hasPharmacy ? " / 약국 품목은 구매 대행만 진행(복약 조언 제외)" : "";
  const pharmacyRuleJa = hasPharmacy ? "／薬局品は購入代行のみ（服薬指導不可）" : "";

  return {
    rawJson,
    address: SENIOR_PROFILE.address,
    totalYen: estimateMockYen(rawJson),
    careNoteKo: `자녀 카드 분리 자동결제 (현장 현금 0엔) / ${carryKo}${pharmacyRuleKo}`,
    careNoteJa: `ご家族カード自動決済（現場現金0円）／${carryJa}${pharmacyRuleJa}`,
    wellbeingNoteJa:
      "「お母様は玄関先で笑顔でお話しされ、とてもお元気そうでした。お買い物品も台所までお運びしましたのでご安心ください。」",
    wellbeingNoteKo:
      "어머님께서 현관문 앞에서 밝은 미소로 말씀 나누셨고, 매우 건강해 보이셨습니다. 구매하신 물품도 부엌 안쪽까지 안전하게 옮겨드렸으니 안심하세요.",
  };
}

export const PRESET_TRANSCRIPTS: PresetTranscript[] = [
  {
    id: "preset1",
    labelKo: "프리셋 1 · 쌀·두부·파스",
    labelJa: "例1・お米・豆腐・湿布",
    transcript:
      "もしもし、清水区浜田町の佐藤です。お米5キロと、お豆腐2丁、あと近所の薬局で湿布を買ってきてほしいんだけど、お願いできるかしら？",
    order: {
      rawJson: {
        items: [
          { name_ja: "お米", name_ko: "쌀", quantity: 5, unit: "kg" },
          { name_ja: "お豆腐", name_ko: "두부", quantity: 2, unit: "丁(모)" },
          { name_ja: "湿布", name_ko: "파스", quantity: 1, unit: "パック(팩)" },
        ],
        stores: [
          { type: "슈퍼", name: "清水ローカルスーパー (시미즈 동네 슈퍼)" },
          { type: "약국", name: "清水薬局 (시미즈 약국)" },
        ],
        estimated_minutes: 25,
        summary_ko: "쌀 5kg, 두부 2모, 약국 파스 구매 대행 및 현관 안쪽 운반",
        needs_confirmation: [],
      },
      address: SENIOR_PROFILE.address,
      totalYen: 3480,
      careNoteKo:
        "자녀 카드 분리 자동결제 (현장 현금 0엔) / 무거운 쌀 현관 안쪽 운반 / 약국 품목 구매 대행만 진행",
      careNoteJa:
        "ご家族カード自動決済（現場現金0円）／重いお米は玄関内まで運び入れ／薬局品は購入代行のみ",
      wellbeingNoteJa:
        "「お母様は玄関先で笑顔でお話しされ、とてもお元気そうでした。重いお米も台所までお運びしましたのでご安心ください。」",
      wellbeingNoteKo:
        "어머님께서 현관문 앞에서 밝은 미소로 말씀 나누셨고, 매우 건강해 보이셨습니다. 무거운 쌀도 부엌 안쪽까지 안전하게 옮겨드렸으니 안심하세요.",
    },
  },
  {
    id: "preset2",
    labelKo: "프리셋 2 · 생수·우유·바나나",
    labelJa: "例2・お水・牛乳・バナナ",
    transcript:
      "あ、もしもし。お水2リットルを2本と、牛乳1本、あと駅前のスーパーでバナナをお願いしたいの。",
    order: {
      rawJson: {
        items: [
          { name_ja: "お水 2L", name_ko: "생수 2L", quantity: 2, unit: "本(병)" },
          { name_ja: "牛乳", name_ko: "우유", quantity: 1, unit: "本(팩)" },
          { name_ja: "バナナ", name_ko: "바나나", quantity: 1, unit: "房(송이)" },
        ],
        stores: [{ type: "슈퍼", name: "清水駅前スーパー (시미즈 역 앞 슈퍼)" }],
        estimated_minutes: 20,
        summary_ko: "생수 2L 2병, 우유 1팩, 바나나 1송이 역 앞 슈퍼 구매 대행",
        needs_confirmation: [],
      },
      address: SENIOR_PROFILE.address,
      totalYen: 1240,
      careNoteKo: "자녀 카드 분리 자동결제 (현장 현금 0엔) / 무거운 생수 부엌 안쪽 운반",
      careNoteJa: "ご家族カード自動決済（現場現金0円）／重いお水は台所まで運び入れ",
      wellbeingNoteJa:
        "「お母様は玄関先で笑顔でお話しされ、とてもお元気そうでした。重いお水も台所までお運びしましたのでご安心ください。」",
      wellbeingNoteKo:
        "어머님께서 현관문 앞에서 밝은 미소로 말씀 나누셨고, 매우 건강해 보이셨습니다. 무거운 생수도 부엌 안쪽까지 안전하게 옮겨드렸으니 안심하세요.",
    },
  },
];

/**
 * Deterministic fallback parser when Gemini API is unavailable.
 */
export function fallbackParseTranscript(transcript: string): StructuredOrder {
  const matchedPreset = PRESET_TRANSCRIPTS.find(
    (p) => p.transcript.trim() === transcript.trim()
  );
  if (matchedPreset) {
    return matchedPreset.order;
  }

  const items: GeminiOrderJson["items"] = [];
  const stores: GeminiOrderJson["stores"] = [];
  const needsConfirmation: string[] = [];

  if (transcript.includes("米") || transcript.includes("お米")) {
    items.push({ name_ja: "お米", name_ko: "쌀", quantity: 5, unit: "kg" });
  }
  if (transcript.includes("豆腐")) {
    items.push({ name_ja: "お豆腐", name_ko: "두부", quantity: 2, unit: "丁" });
  }
  if (transcript.includes("湿布") || transcript.includes("薬")) {
    items.push({ name_ja: "湿布", name_ko: "파스", quantity: 1, unit: "パック" });
    needsConfirmation.push("파스 종류(냉/온파스) 및 매수 확인 필요");
  }
  if (transcript.includes("水") || transcript.includes("ペットボトル")) {
    items.push({ name_ja: "お水 2L", name_ko: "생수 2L", quantity: 2, unit: "本" });
  }
  if (transcript.includes("牛乳") || transcript.includes("ミルク")) {
    items.push({ name_ja: "牛乳", name_ko: "우유", quantity: 1, unit: "本" });
  }
  if (transcript.includes("バナナ")) {
    items.push({ name_ja: "バナナ", name_ko: "바나나", quantity: 1, unit: "房" });
  }
  if (transcript.includes("パン")) {
    items.push({ name_ja: "食パン", name_ko: "식빵", quantity: 1, unit: "袋" });
  }
  if (transcript.includes("卵") || transcript.includes("たまご")) {
    items.push({ name_ja: "卵", name_ko: "계란", quantity: 1, unit: "パック" });
  }

  if (items.length === 0) {
    items.push({ name_ja: "日用品・食料品", name_ko: "생필품·식료품", quantity: 1, unit: "式" });
    needsConfirmation.push("구체적인 구매 품목 및 수량 전화 재확인 필요");
  }

  stores.push({ type: "슈퍼", name: "清水ローカルスーパー" });
  if (transcript.includes("薬") || transcript.includes("湿布")) {
    stores.push({ type: "약국", name: "清水薬局" });
  }

  const rawJson: GeminiOrderJson = {
    items,
    stores,
    estimated_minutes: stores.length > 1 ? 25 : 20,
    summary_ko: `${items.map((i) => `${i.name_ko} ${i.quantity}${i.unit}`).join(", ")} 구매 요청`,
    needs_confirmation: needsConfirmation,
  };

  return buildStructuredOrderFromJson(rawJson);
}

export const UI_COPY = {
  ko: {
    appTitle: "もしもしおたすけ",
    tabs: [
      { id: 1 as const, label: "1. AI 주문요약" },
      { id: 2 as const, label: "2. 파트너 매칭" },
      { id: 3 as const, label: "3. 가족 안심알림" },
    ],
    screen1: {
      callStatus: "수신 통화 중",
      callerName: "佐藤 花子 (사토 하나코, 78세)",
      callerLocation: "静岡市清水区浜田町",
      voiceLabel: "일본어 음성 인식 또는 직접 입력 (수정 가능)",
      micStart: "음성 입력",
      micStop: "듣기 중지",
      micListening: "일본어로 말씀하세요... 실시간 인식 중",
      micUnsupported:
        "현재 브라우저는 음성 인식을 지원하지 않습니다. 아래 입력창에 일본어를 직접 입력하거나 프리셋을 선택해 주세요.",
      micDenied:
        "마이크 권한이 거부되었거나 장치를 찾을 수 없습니다. 아래 입력창에 직접 입력해 주세요.",
      micEmptyError: "음성이 인식되지 않았어요. 다시 말씀해 주세요",
      aiButton: "Gemini AI로 주문서 자동 정리",
      aiLoading: "Gemini AI가 통화 내용을 분석하는 중...",
      aiBadge: "🤖 Gemini AI 자동 정리 완료",
      aiLiveBadge: "Gemini AI 실시간 분석",
      aiFallbackBadge: "목업 응답 모드",
      aiErrorTitle: "Gemini 호출 실패",
      aiRetry: "다시 시도",
      aiUseFallback: "목업 응답으로 채우기",
      mockToggleLabel: "목업 응답 사용",
      detailsOpenLabel: "상세 오류 보기",
      detailsCloseLabel: "상세 오류 닫기",
      diagLabels: {
        model: "모델명",
        requestText: "요청 텍스트(앞 100자)",
        statusCode: "HTTP 상태코드",
        errorMessage: "에러 메시지 원문",
        rawResponse: "응답 원문(raw)",
      },
      needsConfirmTitle: "확인 필요",
      pharmacySafetyBadge: "약국 품목 안전 원칙: 구매 대행만 진행 (복약 조언 미제공)",
      fields: {
        summary: "AI 한줄 요약",
        items: "구매 품목",
        stores: "방문 상점",
        address: "배송지 주소 (어르신 프로필)",
        estimatedTime: "예상 소요시간",
        paymentAndNote: "결제·케어 메모",
      },
      nextCta: "다음: 동네 파트너 자동 배정 →",
    },
    screen2: {
      radiusLabel: "반경 1.5km 생활권",
      homeLabel: "어르신 자택 (佐藤様宅)",
      stationLabel: "JR清水駅",
      superLabel: "시미즈 슈퍼",
      pharmacyLabel: "시미즈 약국",
      assignedBadge: "최단거리 자동배정",
      sheetTag: "✅ Haversine 최단거리 자동 배정 완료",
      selectedTag: "📍 선택된 실버 파트너 확인",
      distancePrefix: "직선거리",
      etaPrefix: "도착 약",
      etaUnit: "분",
      trustPill1: "시즈오카시 실버인재센터 소속 (신원보증·보험적용)",
      trustPill2: "반경 1.5km 내 Haversine 최단거리 · 속도 기반 ETA 산출",
      otherPartnersTitle: "반경 1.5km 내 대기 파트너",
      restoreOptimal: "최단거리 자동 배정으로 복귀",
      orderContextPrefix: "요청 품목",
      nextCta: "배송 완료 및 가족 안심 알림 생성 →",
    },
    screen3: {
      backToStep2: "2. 파트너 매칭",
      lineAccountName: "もしもしおたすけ 公式",
      receiverPill: "수신자: 도쿄 거주 자녀 (佐藤 ゆき)",
      readReceipt: "既読",
      cardHeader: "✅ 심부름 완료 및 대면 안부 리포트",
      rows: {
        completedAt: "완료 시각",
        items: "구매 품목",
        amount: "결제 금액 (모의)",
        partner: "담당 파트너",
      },
      amountUnit: "엔",
      paymentSubtext: "(자녀 카드 자동결제 모의 처리 · 현장 현금 0엔)",
      partnerOrg: "시즈오카시 실버인재센터",
      wellbeingTitle: "AI 생성 대면 안부 메시지 (원문 & 한국어 번역)",
      wellbeingLoading: "Gemini AI가 따뜻한 안부 리포트를 작성하는 중...",
      wellbeingError: "안부 메시지 생성에 실패했습니다.",
      wellbeingRetry: "다시 생성",
      wellbeingRegenerate: "안부 문구 새로 생성",
      caption: "감시가 아닌 자연스러운 이웃의 안부 전달 · もしもしおたすけ",
      inputPlaceholder: "메시지 입력 (모의 LINE 화면)",
    },
  },
  ja: {
    appTitle: "もしもしおたすけ",
    tabs: [
      { id: 1 as const, label: "1. AI注文要約" },
      { id: 2 as const, label: "2. パートナー配車" },
      { id: 3 as const, label: "3. 家族安心通知" },
    ],
    screen1: {
      callStatus: "通話受信中",
      callerName: "佐藤 花子 (78歳)",
      callerLocation: "静岡市清水区浜田町",
      voiceLabel: "日本語音声認識または直接入力（編集可）",
      micStart: "音声入力",
      micStop: "停止",
      micListening: "日本語でお話しください… リアルタイム認識中",
      micUnsupported:
        "お使いのブラウザは音声認識に対応していません。下の入力欄に直接ご入力いただくか、例を選択してください。",
      micDenied:
        "マイクの権限が拒否されたか、デバイスが見つかりません。下の入力欄に直接ご入力ください。",
      micEmptyError: "音声が認識されませんでした。もう一度お話しください",
      aiButton: "Gemini AIで注文書を自動作成",
      aiLoading: "Gemini AIが通話内容を解析しています...",
      aiBadge: "🤖 Gemini AI 自動要約完了",
      aiLiveBadge: "Gemini AI リアルタイム解析",
      aiFallbackBadge: "モック応答モード",
      aiErrorTitle: "Gemini 呼び出し失敗",
      aiRetry: "再試行",
      aiUseFallback: "モック応答で補完",
      mockToggleLabel: "モック応答を使用",
      detailsOpenLabel: "詳細エラーを見る",
      detailsCloseLabel: "詳細エラーを閉じる",
      diagLabels: {
        model: "モデル名",
        requestText: "送信テキスト(先頭100文字)",
        statusCode: "HTTPステータス",
        errorMessage: "エラーメッセージ原文",
        rawResponse: "応答原文(raw)",
      },
      needsConfirmTitle: "要確認",
      pharmacySafetyBadge: "薬局品安全ルール：購入代行のみ実施（服薬指導は行いません）",
      fields: {
        summary: "AI要約",
        items: "購入品目",
        stores: "訪問店舗",
        address: "お届け先住所（登録プロフィール）",
        estimatedTime: "所要時間目安",
        paymentAndNote: "お支払い・見守りメモ",
      },
      nextCta: "次へ：近隣パートナー自動配車 →",
    },
    screen2: {
      radiusLabel: "半径1.5km生活圏",
      homeLabel: "佐藤様ご自宅",
      stationLabel: "JR清水駅",
      superLabel: "清水スーパー",
      pharmacyLabel: "清水薬局",
      assignedBadge: "最短自動配車",
      sheetTag: "✅ Haversine最短距離パートナー自動配車完了",
      selectedTag: "📍 選択中のシルバーパートナー",
      distancePrefix: "直線距離",
      etaPrefix: "到着約",
      etaUnit: "分",
      trustPill1: "静岡市シルバー人材センター所属（身元保証・保険適用）",
      trustPill2: "半径1.5km圏内 Haversine距離・移動手段別速度でETA算出",
      otherPartnersTitle: "半径1.5km圏内の待機パートナー",
      restoreOptimal: "最短距離パートナーに戻す",
      orderContextPrefix: "ご依頼品目",
      nextCta: "配達完了・家族安心通知を作成 →",
    },
    screen3: {
      backToStep2: "2. パートナー配車",
      lineAccountName: "もしもしおたすけ 公式",
      receiverPill: "受信者：東京在住のご家族 佐藤 ゆき様",
      readReceipt: "既読",
      cardHeader: "✅ おつかい完了・対面見守りレポート",
      rows: {
        completedAt: "完了時刻",
        items: "購入品目",
        amount: "お支払い金額（模擬）",
        partner: "担当パートナー",
      },
      amountUnit: "円",
      paymentSubtext: "（ご家族カード自動決済模擬処理・現場現金0円）",
      partnerOrg: "静岡市シルバー人材センター",
      wellbeingTitle: "AI生成 対面見守りメッセージ",
      wellbeingLoading: "Gemini AIが自然な見守りメッセージを作成中...",
      wellbeingError: "見守りメッセージの生成に失敗しました。",
      wellbeingRetry: "再試行",
      wellbeingRegenerate: "メッセージ再生成",
      caption: "監視ではなく自然な近所の見守り · もしもしおたすけ",
      inputPlaceholder: "メッセージを入力（模擬LINE画面）",
    },
  },
} as const;
