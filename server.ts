import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

// Single source of truth for the active Gemini model
const GEMINI_MODEL = "gemini-3.1-flash-lite";
const GEMINI_FALLBACK_MODEL = "gemini-4-hydrogen";
const GEMINI_TIMEOUT_MS = 15_000;
const MAX_NETWORK_RETRIES = 2;

const ORDER_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name_ja: { type: Type.STRING },
          name_ko: { type: Type.STRING },
          quantity: { type: Type.NUMBER },
          unit: { type: Type.STRING },
        },
        required: ["name_ja", "name_ko", "quantity", "unit"],
      },
    },
    stores: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING, enum: ["슈퍼", "약국", "기타"] },
          name: { type: Type.STRING },
        },
        required: ["type", "name"],
      },
    },
    estimated_minutes: { type: Type.NUMBER },
    summary_ko: { type: Type.STRING },
    needs_confirmation: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ["items", "stores", "estimated_minutes", "summary_ko", "needs_confirmation"],
};

const WELLBEING_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    message_ja: { type: Type.STRING },
    message_ko: { type: Type.STRING },
  },
  required: ["message_ja", "message_ko"],
};

interface DiagnosticInfo {
  model: string;
  requestTextPreview: string;
  statusCode: number;
  errorMessage: string;
  rawResponse: string;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  return trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function extractHttpStatus(err: unknown): number {
  if (err && typeof err === "object") {
    const anyErr = err as { status?: number; code?: number; message?: string };
    if (typeof anyErr.status === "number") return anyErr.status;
    if (typeof anyErr.code === "number") return anyErr.code;
    const msg = anyErr.message || "";
    const match = msg.match(/\b(4\d{2}|5\d{2})\b/);
    if (match) return Number(match[1]);
  }
  return 500;
}

function isRetryableNetworkOrRateError(err: unknown, statusCode: number): boolean {
  if (statusCode === 429 || statusCode === 503 || statusCode === 502 || statusCode === 504) {
    return true;
  }
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes("429") ||
    msg.includes("503") ||
    msg.includes("unavailable") ||
    msg.includes("timeout") ||
    msg.includes("network") ||
    msg.includes("econnreset") ||
    msg.includes("fetch failed")
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callGeminiWithTimeout(
  ai: GoogleGenAI,
  model: string,
  contents: string,
  systemInstruction: string,
  responseSchema: unknown
): Promise<string> {
  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    const timer = setTimeout(() => {
      clearTimeout(timer);
      reject(new Error(`Gemini request timed out after ${GEMINI_TIMEOUT_MS / 1000}s`));
    }, GEMINI_TIMEOUT_MS);
  });

  const apiPromise = ai.models.generateContent({
    model,
    contents,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema,
      ...(model === "gemini-4-hydrogen"
        ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
        : {}),
    },
  });

  const response = await Promise.race([apiPromise, timeoutPromise]);
  return (response.text ?? "").trim();
}

async function callGeminiJsonWithRetry<T>(
  ai: GoogleGenAI,
  contents: string,
  systemInstruction: string,
  responseSchema: unknown
): Promise<{ parsed: T; rawResponse: string; usedModel: string }> {
  const modelsToTry = [GEMINI_MODEL, GEMINI_FALLBACK_MODEL];
  let lastRaw = "";
  let lastErr: unknown;
  let lastStatus = 500;
  let lastModel = GEMINI_MODEL;

  for (const activeModel of modelsToTry) {
    lastModel = activeModel;
    let parseRetryUsed = false;

    for (let attempt = 0; attempt <= MAX_NETWORK_RETRIES; attempt += 1) {
      try {
        lastRaw = await callGeminiWithTimeout(
          ai,
          activeModel,
          contents,
          systemInstruction,
          responseSchema
        );
        if (!lastRaw) {
          throw new Error("Empty response from Gemini.");
        }

        const cleaned = stripJsonCodeFences(lastRaw);
        try {
          const parsed = JSON.parse(cleaned) as T;
          return { parsed, rawResponse: lastRaw, usedModel: activeModel };
        } catch (parseErr) {
          console.error("[Gemini JSON Parse Failure]", {
            model: activeModel,
            requestTextPreview: contents.slice(0, 100),
            statusCode: 200,
            errorMessage: parseErr instanceof Error ? parseErr.message : String(parseErr),
            rawResponse: lastRaw,
          });

          if (!parseRetryUsed) {
            parseRetryUsed = true;
            lastRaw = await callGeminiWithTimeout(
              ai,
              activeModel,
              contents,
              systemInstruction,
              responseSchema
            );
            const cleanedRetry = stripJsonCodeFences(lastRaw);
            const parsedRetry = JSON.parse(cleanedRetry) as T;
            return { parsed: parsedRetry, rawResponse: lastRaw, usedModel: activeModel };
          }
          throw parseErr;
        }
      } catch (err) {
        lastErr = err;
        lastStatus = extractHttpStatus(err);
        const errMsg = err instanceof Error ? err.message : String(err);

        console.error(`[Gemini Attempt ${attempt + 1} Error]`, {
          model: activeModel,
          requestTextPreview: contents.slice(0, 100),
          statusCode: lastStatus,
          errorMessage: errMsg,
          rawResponse: lastRaw || "(none)",
        });

        if (attempt < MAX_NETWORK_RETRIES && isRetryableNetworkOrRateError(err, lastStatus)) {
          const backoffMs = 600 * Math.pow(2, attempt); // 600ms, 1200ms
          await sleep(backoffMs);
          continue;
        }
        break;
      }
    }

    if (lastStatus !== 404 && lastStatus !== 503 && lastStatus !== 429) {
      break;
    }
  }

  const wrappedError = new Error(
    lastErr instanceof Error ? lastErr.message : String(lastErr || "Unknown Gemini error")
  ) as Error & { statusCode?: number; rawResponse?: string; usedModel?: string };
  wrappedError.statusCode = lastStatus;
  wrappedError.rawResponse = lastRaw;
  wrappedError.usedModel = lastModel;
  throw wrappedError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.post("/api/parse-order", async (req, res) => {
    const transcript = typeof req.body?.transcript === "string" ? req.body.transcript.trim() : "";

    if (!transcript) {
      res.status(400).json({
        error: "음성이 인식되지 않았어요. 다시 말씀해 주세요",
        debug: {
          model: GEMINI_MODEL,
          requestTextPreview: "",
          statusCode: 400,
          errorMessage: "Empty transcript input",
          rawResponse: "",
        } satisfies DiagnosticInfo,
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      const diag: DiagnosticInfo = {
        model: GEMINI_MODEL,
        requestTextPreview: transcript.slice(0, 100),
        statusCode: 503,
        errorMessage: "API 키가 설정되지 않았어요",
        rawResponse: "",
      };
      console.error("[Gemini API Key Missing]", diag);
      res.status(503).json({
        configured: false,
        error: "API 키가 설정되지 않았어요",
        debug: diag,
      });
      return;
    }

    const systemInstruction =
      "일본어 심부름 요청을 JSON 스키마로만 정리하는 도우미. 약 복용 조언은 하지 말고 구매 대행 품목만 정리. 품목·수량이 모호하면 needs_confirmation 배열에 한국어로 기입하고 명확하면 빈 배열 []을 반환.";

    try {
      const { parsed, usedModel } = await callGeminiJsonWithRetry<Record<string, unknown>>(
        ai,
        transcript,
        systemInstruction,
        ORDER_SCHEMA
      );

      res.json({
        configured: true,
        source: "gemini",
        model: usedModel,
        orderJson: parsed,
      });
    } catch (err: unknown) {
      const anyErr = err as Error & { statusCode?: number; rawResponse?: string; usedModel?: string };
      const statusCode = anyErr.statusCode ?? extractHttpStatus(err);
      const errorMessage = anyErr.message || "Gemini 호출 실패";
      const rawResponse = anyErr.rawResponse || "";

      const diag: DiagnosticInfo = {
        model: anyErr.usedModel ?? GEMINI_MODEL,
        requestTextPreview: transcript.slice(0, 100),
        statusCode,
        errorMessage,
        rawResponse,
      };
      console.error("[Gemini /api/parse-order Final Failure]", diag);

      res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 502).json({
        configured: true,
        error: errorMessage,
        debug: diag,
      });
    }
  });

  app.post("/api/generate-wellbeing-report", async (req, res) => {
    const {
      itemsSummaryJa,
      totalYen,
      completedAt,
      partnerNameJa,
      partnerOrg,
      partnerMemoJa,
    } = req.body ?? {};

    const prompt = `完了時刻:${completedAt || "14:35"} / 購入品目:${itemsSummaryJa || "日用品"} / 金額:${totalYen || 0}円 / 担当:${partnerNameJa || "田中 健一"}(${partnerOrg || "静岡市シルバー人材センター"}) / メモ:${partnerMemoJa || "玄関先で笑顔で元気に会話。"}`;

    const ai = getGeminiClient();
    if (!ai) {
      const diag: DiagnosticInfo = {
        model: GEMINI_MODEL,
        requestTextPreview: prompt.slice(0, 100),
        statusCode: 503,
        errorMessage: "API 키가 설정되지 않았어요",
        rawResponse: "",
      };
      console.error("[Gemini API Key Missing]", diag);
      res.status(503).json({
        configured: false,
        error: "API 키가 설정되지 않았어요",
        debug: diag,
      });
      return;
    }

    const systemInstruction =
      "도쿄 거주 자녀에게 보내는 따뜻하고 자연스러운 이웃의 안부 메시지(감시 톤 금지)를 일본어(message_ja, 「...」 형식)와 한국어 번역(message_ko) JSON으로만 작성. 약 복약 조언 금지.";

    try {
      const { parsed, usedModel } = await callGeminiJsonWithRetry<{
        message_ja: string;
        message_ko: string;
      }>(ai, prompt, systemInstruction, WELLBEING_SCHEMA);

      res.json({
        configured: true,
        source: "gemini",
        model: usedModel,
        message_ja: parsed.message_ja,
        message_ko: parsed.message_ko,
      });
    } catch (err: unknown) {
      const anyErr = err as Error & { statusCode?: number; rawResponse?: string; usedModel?: string };
      const statusCode = anyErr.statusCode ?? extractHttpStatus(err);
      const errorMessage = anyErr.message || "Gemini 호출 실패";
      const rawResponse = anyErr.rawResponse || "";

      const diag: DiagnosticInfo = {
        model: anyErr.usedModel ?? GEMINI_MODEL,
        requestTextPreview: prompt.slice(0, 100),
        statusCode,
        errorMessage,
        rawResponse,
      };
      console.error("[Gemini /api/generate-wellbeing-report Final Failure]", diag);

      res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 502).json({
        configured: true,
        error: errorMessage,
        debug: diag,
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Moshimoshi Otasuke server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
