import type { ComputedPartner, GeminiOrderJson, PartnerCoordinate } from "../types";

export const SENIOR_PROFILE = {
  nameJa: "佐藤 花子",
  nameKo: "사토 하나코",
  age: 78,
  address: "静岡県静岡市清水区浜田町 4-12",
  district: "静岡市清水区浜田町",
  lat: 35.0169,
  lng: 138.4882,
  radiusMeters: 1500,
} as const;

export const PARTNER_COORDINATES: PartnerCoordinate[] = [
  {
    id: "tanaka",
    nameJa: "田中 健一",
    nameKo: "다나카 겐이치",
    age: 68,
    lat: 35.0195,
    lng: 138.4915,
    transportKo: "전기자전거",
    transportJa: "電動自転車",
    transportType: "ebike",
    mapX: 222,
    mapY: 162,
  },
  {
    id: "suzuki",
    nameJa: "鈴木 美代子",
    nameKo: "스즈키 미요코",
    age: 66,
    lat: 35.0121,
    lng: 138.4803,
    transportKo: "도보",
    transportJa: "徒歩",
    transportType: "walk",
    mapX: 98,
    mapY: 196,
  },
  {
    id: "yamamoto",
    nameJa: "山本 茂",
    nameKo: "야마모토 시게루",
    age: 71,
    lat: 35.0088,
    lng: 138.4986,
    transportKo: "일반자전거",
    transportJa: "自転車",
    transportType: "bike",
    mapX: 292,
    mapY: 244,
  },
];

/**
 * Speeds by transport type in meters per minute:
 * - Electric bike: ~15 km/h (250 m/min)
 * - Regular bike:  ~11 km/h (185 m/min)
 * - Walking:       ~4.5 km/h (75 m/min)
 */
const SPEED_METERS_PER_MIN: Record<PartnerCoordinate["transportType"], number> = {
  ebike: 250,
  bike: 185,
  walk: 75,
};

const PREP_BUFFER_MINUTES: Record<PartnerCoordinate["transportType"], number> = {
  ebike: 2,
  bike: 1,
  walk: 0,
};

/**
 * Haversine great-circle distance in meters between two WGS84 coordinates.
 */
export function calculateHaversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function formatDistanceLabel(meters: number): string {
  if (meters < 1000) {
    return `${meters}m`;
  }
  return `${(meters / 1000).toFixed(1)}km`;
}

export function calculateEtaMinutes(
  distanceMeters: number,
  transportType: PartnerCoordinate["transportType"]
): number {
  const speed = SPEED_METERS_PER_MIN[transportType];
  const buffer = PREP_BUFFER_MINUTES[transportType];
  return Math.max(2, Math.ceil(distanceMeters / speed) + buffer);
}

/**
 * Filter partners within 1.5km radius, compute Haversine distance & speed-based ETA,
 * sort ascending by distance, and mark the closest partner as optimal.
 */
export function matchNearestPartners(
  partners: PartnerCoordinate[] = PARTNER_COORDINATES,
  homeLat: number = SENIOR_PROFILE.lat,
  homeLng: number = SENIOR_PROFILE.lng,
  maxRadiusMeters: number = SENIOR_PROFILE.radiusMeters
): ComputedPartner[] {
  const computed = partners
    .map((partner) => {
      const distanceMeters = calculateHaversineMeters(
        homeLat,
        homeLng,
        partner.lat,
        partner.lng
      );
      return {
        ...partner,
        distanceMeters,
        distanceLabel: formatDistanceLabel(distanceMeters),
        etaMinutes: calculateEtaMinutes(distanceMeters, partner.transportType),
        withinRadius: distanceMeters <= maxRadiusMeters,
        isOptimal: false,
      };
    })
    .filter((p) => p.withinRadius)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);

  if (computed.length > 0) {
    computed[0].isOptimal = true;
  }
  return computed;
}

/**
 * Estimate mock JPY amount from structured items for Screen 3 receipt display.
 */
export function estimateMockYen(orderJson: GeminiOrderJson): number {
  let total = 0;
  for (const item of orderJson.items) {
    const qtyNum =
      typeof item.quantity === "number"
        ? item.quantity
        : parseFloat(String(item.quantity)) || 1;
    const label = `${item.name_ja} ${item.name_ko}`;

    if (label.includes("米") || label.includes("쌀")) {
      total += 2480 * (item.unit.includes("kg") || item.unit.includes("キロ") ? 1 : qtyNum);
    } else if (label.includes("豆腐") || label.includes("두부")) {
      total += 130 * qtyNum;
    } else if (label.includes("湿布") || label.includes("파스")) {
      total += 740 * qtyNum;
    } else if (label.includes("水") || label.includes("생수")) {
      total += 160 * qtyNum;
    } else if (label.includes("牛乳") || label.includes("우유")) {
      total += 240 * qtyNum;
    } else if (label.includes("バナナ") || label.includes("바나나")) {
      total += 220 * qtyNum;
    } else if (label.includes("パン") || label.includes("빵")) {
      total += 210 * qtyNum;
    } else if (label.includes("卵") || label.includes("계란")) {
      total += 290 * qtyNum;
    } else {
      total += 450 * Math.max(1, Math.min(qtyNum, 5));
    }
  }
  return total > 0 ? Math.round(total / 10) * 10 : 1480;
}

export function buildMockPartnerMemoJa(orderJson: GeminiOrderJson): string {
  const joined = orderJson.items.map((i) => i.name_ja).join("・");
  const hasHeavy =
    joined.includes("米") || joined.includes("水") || joined.includes("牛乳");
  const hasPharmacy = orderJson.stores.some((s) => s.type === "약국");

  if (hasHeavy && hasPharmacy) {
    return "玄関先で笑顔で元気に会話。重いお米は台所まで運び入れ、薬局の品も確認して手渡し済み。";
  }
  if (hasHeavy) {
    return "玄関先で笑顔でお話しされ、お元気そう。重い荷物も台所まで安全に運び入れ完了。";
  }
  if (hasPharmacy) {
    return "玄関先で明るいご様子を確認。薬局の買い物をそのままお渡しし、体調も問題なさそう。";
  }
  return "玄関先で笑顔でお話しされ、とてもお元気そうでした。お買い物袋を安全にお渡し済み。";
}

export function formatCurrentTimeHHMM(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}
