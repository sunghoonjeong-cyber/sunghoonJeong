export type Language = "ko" | "ja";

export type ScreenStep = 1 | 2 | 3;

export interface OrderItem {
  name_ja: string;
  name_ko: string;
  quantity: number | string;
  unit: string;
}

export interface OrderStore {
  type: "슈퍼" | "약국" | "기타";
  name: string;
}

export interface GeminiOrderJson {
  items: OrderItem[];
  stores: OrderStore[];
  estimated_minutes: number;
  summary_ko: string;
  needs_confirmation: string[];
}

export interface StructuredOrder {
  rawJson: GeminiOrderJson;
  address: string;
  totalYen: number;
  careNoteKo: string;
  careNoteJa: string;
  wellbeingNoteJa: string;
  wellbeingNoteKo: string;
}

export interface WellbeingReport {
  message_ja: string;
  message_ko: string;
  completed_at: string;
  total_yen: number;
  partner_memo_ja: string;
  source: "preset" | "gemini" | "fallback";
}

export interface PresetTranscript {
  id: "preset1" | "preset2";
  labelKo: string;
  labelJa: string;
  transcript: string;
  order: StructuredOrder;
}

export interface PartnerCoordinate {
  id: string;
  nameJa: string;
  nameKo: string;
  age: number;
  lat: number;
  lng: number;
  transportKo: string;
  transportJa: string;
  transportType: "ebike" | "walk" | "bike";
  mapX: number;
  mapY: number;
}

export interface ComputedPartner extends PartnerCoordinate {
  distanceMeters: number;
  distanceLabel: string;
  etaMinutes: number;
  withinRadius: boolean;
  isOptimal: boolean;
}

export interface DiagnosticErrorInfo {
  model: string;
  requestTextPreview: string;
  statusCode: number;
  errorMessage: string;
  rawResponse: string;
}
