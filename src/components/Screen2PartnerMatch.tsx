import React from "react";
import { ShieldCheck, Coins, Bike, Footprints, Home, RotateCcw, ShoppingBag } from "lucide-react";
import type { ComputedPartner, Language, StructuredOrder } from "../types";
import { UI_COPY } from "../data/presets";

interface Screen2PartnerMatchProps {
  language: Language;
  partners: ComputedPartner[];
  selectedPartnerId: string;
  onSelectPartner: (partnerId: string) => void;
  order: StructuredOrder;
  onNextStep: () => void;
}

export const Screen2PartnerMatch: React.FC<Screen2PartnerMatchProps> = ({
  language,
  partners,
  selectedPartnerId,
  onSelectPartner,
  order,
  onNextStep,
}) => {
  const copy = UI_COPY[language].screen2;
  const isKo = language === "ko";

  const optimalPartner = partners.find((p) => p.isOptimal) || partners[0];
  const activePartner =
    partners.find((p) => p.id === selectedPartnerId) || optimalPartner;

  const getTransportIcon = (
    type: ComputedPartner["transportType"],
    className = "w-3.5 h-3.5"
  ) => {
    if (type === "walk") return <Footprints className={className} />;
    return <Bike className={className} />;
  };

  const hasPharmacy = order.rawJson.stores.some((s) => s.type === "약국");
  const orderSummaryBadge = isKo
    ? order.rawJson.items.map((i) => `${i.name_ko} ${i.quantity}${i.unit}`).join(", ")
    : order.rawJson.items.map((i) => `${i.name_ja} ${i.quantity}${i.unit}`).join("、");

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#EEF2F6] overflow-hidden">
      {/* Top Half (52%): Interactive Shimizu-ku Local Vector Map */}
      <div className="relative h-[52%] w-full bg-[#E8EFF5] overflow-hidden shrink-0">
        <svg
          viewBox="0 0 380 340"
          className="w-full h-full object-cover select-none"
          role="img"
          aria-label="Shimizu Ward 1.5km Neighborhood Map"
        >
          <defs>
            <radialGradient id="radiusGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#059669" stopOpacity="0.11" />
              <stop offset="80%" stopColor="#059669" stopOpacity="0.05" />
              <stop offset="100%" stopColor="#059669" stopOpacity="0.01" />
            </radialGradient>
            <filter id="pinShadow" x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#0F172A" floodOpacity="0.18" />
            </filter>
          </defs>

          {/* Urban Shimizu Ward Map Canvas */}
          <rect width="380" height="340" fill="#EDF2F7" />

          {/* Shimizu Port / Suruga Bay Edge (East/Right) */}
          <path
            d="M 335 0 C 344 75, 330 140, 345 215 C 356 265, 340 305, 348 340 L 380 340 L 380 0 Z"
            fill="#CFE3F5"
          />
          <text
            x="358"
            y="148"
            fill="#4B7BA6"
            fontSize="9"
            fontWeight="600"
            textAnchor="middle"
            transform="rotate(90 358 148)"
            className="font-jp"
          >
            清水港
          </text>

          {/* Tomoe River (巴川) meandering diagonally */}
          <path
            d="M 0 285 Q 95 255, 175 272 T 345 245"
            fill="none"
            stroke="#BFDBFE"
            strokeWidth="16"
            strokeLinecap="round"
          />
          <path
            d="M 0 285 Q 95 255, 175 272 T 345 245"
            fill="none"
            stroke="#93C5FD"
            strokeWidth="2"
            strokeDasharray="6 6"
            opacity="0.6"
          />
          <text x="58" y="274" fill="#3B82F6" fontSize="8.5" fontWeight="600" className="font-jp">
            巴川
          </text>

          {/* Neighborhood Street Grid */}
          <g stroke="#FFFFFF" strokeWidth="5.5" strokeLinecap="round">
            <line x1="0" y1="90" x2="335" y2="85" />
            <line x1="0" y1="168" x2="340" y2="174" />
            <line x1="0" y1="226" x2="340" y2="220" />
            <line x1="92" y1="0" x2="88" y2="340" />
            <line x1="190" y1="0" x2="190" y2="340" />
            <line x1="274" y1="0" x2="280" y2="340" />
          </g>

          {/* JR Tokaido Line Track */}
          <line x1="15" y1="42" x2="345" y2="58" stroke="#94A3B8" strokeWidth="3.5" />
          <line
            x1="15"
            y1="42"
            x2="345"
            y2="58"
            stroke="#F8FAFC"
            strokeWidth="1.5"
            strokeDasharray="6 6"
          />

          {/* District Label */}
          <text
            x="190"
            y="112"
            fill="#64748B"
            fontSize="10"
            fontWeight="600"
            textAnchor="middle"
            opacity="0.85"
            className="font-jp"
          >
            清水区浜田町
          </text>

          {/* 1.5km Radius Living Zone Circle centered at Senior Home (190, 174) */}
          <circle cx="190" cy="174" r="126" fill="url(#radiusGlow)" />
          <circle
            cx="190"
            cy="174"
            r="126"
            fill="none"
            stroke="#059669"
            strokeWidth="1.75"
            strokeDasharray="6 5"
            opacity="0.7"
          />

          {/* 1.5km Radius Label Pill on Circle Top-Left */}
          <g transform="translate(86, 48)">
            <rect
              x="-48"
              y="-10"
              width="96"
              height="20"
              rx="10"
              fill="#FFFFFF"
              stroke="#059669"
              strokeWidth="1"
              filter="url(#pinShadow)"
            />
            <text
              x="0"
              y="3.5"
              fill="#059669"
              fontSize="9.5"
              fontWeight="700"
              textAnchor="middle"
            >
              {copy.radiusLabel}
            </text>
          </g>

          {/* JR Shimizu Station Pin */}
          <g transform="translate(232, 52)" filter="url(#pinShadow)">
            <rect x="-32" y="-10" width="64" height="19" rx="5" fill="#1E293B" />
            <text
              x="0"
              y="3"
              fill="#FFFFFF"
              fontSize="9"
              fontWeight="700"
              textAnchor="middle"
              className="font-jp"
            >
              🚉 {copy.stationLabel}
            </text>
          </g>

          {/* Local Supermarket Pin */}
          <g transform="translate(132, 134)" filter="url(#pinShadow)">
            <rect
              x="-34"
              y="-10"
              width="68"
              height="19"
              rx="6"
              fill="#FFFBEB"
              stroke="#F59E0B"
              strokeWidth="1"
            />
            <text
              x="0"
              y="3"
              fill="#B45309"
              fontSize="8.8"
              fontWeight="700"
              textAnchor="middle"
            >
              🛒 {copy.superLabel}
            </text>
          </g>

          {/* Local Pharmacy Pin (highlighted when order includes pharmacy) */}
          <g transform="translate(248, 128)" filter="url(#pinShadow)">
            <rect
              x="-32"
              y="-10"
              width="64"
              height="19"
              rx="6"
              fill={hasPharmacy ? "#ECFDF5" : "#FFFFFF"}
              stroke={hasPharmacy ? "#059669" : "#64748B"}
              strokeWidth={hasPharmacy ? "1.4" : "1"}
            />
            <text
              x="0"
              y="3"
              fill={hasPharmacy ? "#065F46" : "#334155"}
              fontSize="8.8"
              fontWeight="700"
              textAnchor="middle"
            >
              💊 {copy.pharmacyLabel}
            </text>
          </g>

          {/* Animated Delivery Route Line from Selected Partner -> Stores -> Senior Home */}
          {activePartner &&
            (hasPharmacy ? (
              <path
                d={`M ${activePartner.mapX} ${activePartner.mapY} L 248 128 L 132 134 L 190 174`}
                fill="none"
                stroke="#059669"
                strokeWidth="2.8"
                strokeDasharray="6 6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-route-dash"
              />
            ) : (
              <path
                d={`M ${activePartner.mapX} ${activePartner.mapY} L 132 134 L 190 174`}
                fill="none"
                stroke="#059669"
                strokeWidth="2.8"
                strokeDasharray="6 6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-route-dash"
              />
            ))}

          {/* Center Pin: Senior Home (佐藤様宅) */}
          <g transform="translate(190, 174)" filter="url(#pinShadow)">
            <circle cx="0" cy="0" r="15" fill="#D97706" stroke="#FFFFFF" strokeWidth="2.5" />
            <text x="0" y="4" fontSize="13" textAnchor="middle">
              🏠
            </text>
            <rect x="-52" y="18" width="104" height="19" rx="6" fill="#1E293B" />
            <text
              x="0"
              y="30.5"
              fill="#FFFFFF"
              fontSize="8.8"
              fontWeight="700"
              textAnchor="middle"
            >
              {copy.homeLabel}
            </text>
          </g>

          {/* Filtered 1.5km Silver Human Resources Center Partners */}
          {partners.map((partner) => {
            const isSelected = partner.id === activePartner?.id;
            const displayName = isKo
              ? `${partner.nameJa} (${partner.nameKo.split(" ")[0]})`
              : partner.nameJa;

            return (
              <g
                key={partner.id}
                transform={`translate(${partner.mapX}, ${partner.mapY})`}
                onClick={() => onSelectPartner(partner.id)}
                className="cursor-pointer"
              >
                {isSelected && (
                  <circle
                    cx="0"
                    cy="0"
                    r="21"
                    fill="#059669"
                    opacity="0.22"
                    className="animate-ping"
                  />
                )}

                <circle
                  cx="0"
                  cy="0"
                  r={isSelected ? "14" : "11.5"}
                  fill={isSelected ? "#059669" : "#FFFFFF"}
                  stroke={isSelected ? "#FFFFFF" : "#475569"}
                  strokeWidth="2.2"
                  filter="url(#pinShadow)"
                />
                <text
                  x="0"
                  y="3.5"
                  fontSize={isSelected ? "11.5" : "10"}
                  textAnchor="middle"
                >
                  {partner.transportType === "walk" ? "🚶" : "🚲"}
                </text>

                {/* Partner Haversine Distance & Name Tag */}
                <g transform="translate(0, 21)" filter="url(#pinShadow)">
                  <rect
                    x="-50"
                    y="-8"
                    width="100"
                    height="24"
                    rx="6"
                    fill={isSelected ? "#065F46" : "#FFFFFF"}
                    stroke={isSelected ? "#10B981" : "#CBD5E1"}
                    strokeWidth="1"
                  />
                  <text
                    x="0"
                    y="1.5"
                    fill={isSelected ? "#FFFFFF" : "#1E293B"}
                    fontSize="8.2"
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    {displayName} · {partner.distanceLabel}
                  </text>
                  <text
                    x="0"
                    y="11.5"
                    fill={isSelected ? "#A7F3D0" : "#64748B"}
                    fontSize="7.4"
                    fontWeight="600"
                    textAnchor="middle"
                  >
                    {isKo ? partner.transportKo : partner.transportJa}
                    {partner.isOptimal ? ` · ${copy.assignedBadge}` : ""}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>

        {/* Top-Right Map Legend Indicator */}
        <div className="absolute top-2.5 right-2.5 bg-white/92 backdrop-blur-xs border border-slate-200/80 rounded-lg px-2 py-1 shadow-xs flex items-center gap-1.5 text-[10px] font-semibold text-slate-700">
          <Home className="w-3 h-3 text-[#D97706]" />
          <span className="font-jp">静岡市シルバー人材センター連携</span>
        </div>
      </div>

      {/* Bottom Half (48%): Mobile Bottom Sheet UI */}
      <div className="relative -mt-4 flex-1 min-h-0 bg-white rounded-t-[24px] shadow-[0_-8px_24px_-6px_rgba(15,23,42,0.12)] border-t border-slate-200/70 flex flex-col px-3.5 pt-2.5 pb-3">
        {/* Drag Handle Bar */}
        <div
          aria-hidden="true"
          className="w-10 h-1 rounded-full bg-slate-300 mx-auto mb-2 shrink-0"
        />

        <div className="flex-1 min-h-0 overflow-y-auto mobile-scroll space-y-2">
          {/* Shared Order Context Pill from Step 1 */}
          <div className="px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-1.5 text-[11px] text-slate-700">
            <ShoppingBag className="w-3.5 h-3.5 text-[#059669] shrink-0" />
            <span className="font-semibold text-slate-500 shrink-0">
              {copy.orderContextPrefix}:
            </span>
            <span className="font-semibold text-slate-900 truncate">{orderSummaryBadge}</span>
          </div>

          {/* Assigned Partner Highlight Card */}
          {activePartner && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/45 p-3">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11.5px] font-bold text-[#059669]">
                  {activePartner.isOptimal ? copy.sheetTag : copy.selectedTag}
                </span>
                {!activePartner.isOptimal && optimalPartner && (
                  <button
                    type="button"
                    onClick={() => onSelectPartner(optimalPartner.id)}
                    className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#059669] hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{copy.restoreOptimal}</span>
                  </button>
                )}
              </div>

              {/* Profile Row */}
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-[#059669] text-white font-bold text-[14px] flex items-center justify-center shrink-0 shadow-xs font-jp">
                  {activePartner.nameJa.slice(0, 1)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[13.5px] font-bold text-slate-900 font-jp">
                      {isKo
                        ? `${activePartner.nameJa} (${activePartner.nameKo} · ${activePartner.age}세)`
                        : `${activePartner.nameJa} (${activePartner.age}歳)`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 text-[11.5px] font-semibold text-slate-600">
                    <span className="text-[#059669] font-bold tabular-nums">
                      {copy.distancePrefix} {activePartner.distanceLabel}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      |
                    </span>
                    <span className="inline-flex items-center gap-1">
                      {getTransportIcon(
                        activePartner.transportType,
                        "w-3.5 h-3.5 text-slate-600"
                      )}
                      <span>
                        {isKo ? activePartner.transportKo : activePartner.transportJa}
                      </span>
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      |
                    </span>
                    <span className="tabular-nums">
                      {copy.etaPrefix} {activePartner.etaMinutes}
                      {copy.etaUnit}
                    </span>
                  </div>
                </div>
              </div>

              {/* Trust & Haversine/ETA Method Pills */}
              <div className="mt-2.5 flex flex-col gap-1.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-emerald-200/80 text-[10.8px] font-semibold text-slate-700">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                  <span className="truncate">{copy.trustPill1}</span>
                </div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50/90 border border-amber-200/80 text-[10.8px] font-semibold text-[#B45309]">
                  <Coins className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                  <span className="truncate">{copy.trustPill2}</span>
                </div>
              </div>
            </div>
          )}

          {/* Quick Partner Selector Strip inside Sheet */}
          <div>
            <p className="text-[10.5px] font-semibold text-slate-500 mb-1.5 px-0.5">
              {copy.otherPartnersTitle}
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {partners.map((partner) => {
                const isSelected = partner.id === activePartner?.id;
                return (
                  <button
                    key={partner.id}
                    type="button"
                    onClick={() => onSelectPartner(partner.id)}
                    className={`p-1.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-[#059669] bg-emerald-50/60"
                        : "border-slate-200 bg-slate-50/60 hover:bg-slate-100"
                    }`}
                  >
                    <div className="text-[11px] font-bold text-slate-900 truncate font-jp">
                      {isKo ? partner.nameKo.split(" ")[0] : partner.nameJa.split(" ")[0]}
                    </div>
                    <div className="text-[10px] font-medium text-slate-500 tabular-nums truncate">
                      {partner.distanceLabel} · {partner.etaMinutes}
                      {copy.etaUnit}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Full-Width Mobile CTA Button */}
        <button
          type="button"
          onClick={onNextStep}
          className="mt-2.5 shrink-0 w-full h-[46px] rounded-xl bg-[#059669] hover:bg-[#047857] active:scale-[0.99] text-white text-[13px] font-bold flex items-center justify-center shadow-lg shadow-emerald-900/15 transition-all cursor-pointer"
        >
          <span>{copy.nextCta}</span>
        </button>
      </div>
    </div>
  );
};
