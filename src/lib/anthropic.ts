import "server-only";
import Anthropic from "@anthropic-ai/sdk";

/**
 * Model used for all server-side Claude calls in Rota. Deliberately not
 * exported — the default is baked into each helper so callers don't
 * accidentally downgrade.
 */
const MODEL = "claude-opus-5-5";

export type CouncilNotesAnalysisResult = {
  transcription: string;
  action_items: string[];
  decisions: string[];
  model: string;
};

/**
 * Read a photo of a leader's post-meeting handwritten notes and return
 * a structured transcription + action-item / decision extraction.
 *
 * Requires ANTHROPIC_API_KEY in the environment (set in Vercel project
 * settings). On a missing or invalid key, the thrown error surfaces to
 * the caller as a toast — we don't swallow it.
 */
export async function analyzeCouncilNotesImage(
  imageBytes: Buffer,
  mediaType: string,
): Promise<CouncilNotesAnalysisResult> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error(
      "ANTHROPIC_API_KEY isn’t set on the server. Add it in Vercel → Settings → Environment Variables and redeploy.",
    );
  }

  const client = new Anthropic();
  const supported = ["image/jpeg", "image/png", "image/gif", "image/webp"];
  const normalized = supported.includes(mediaType)
    ? (mediaType as "image/jpeg" | "image/png" | "image/gif" | "image/webp")
    : "image/jpeg";

  const base64 = imageBytes.toString("base64");

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system:
      "You transcribe and summarize post-meeting notes written down by " +
      "the branch president or BYC lead after a sacrament-meeting-affiliated " +
      "council. The notes are handwritten, often messy, and reference " +
      "ward/branch members by first name or short form. Return STRICT JSON " +
      "only — no prose outside the JSON, no markdown fences. If the image " +
      "isn’t legible or clearly isn’t council notes, return the JSON with " +
      "empty arrays and a short explanation in transcription.",
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: { type: "base64", media_type: normalized, data: base64 },
          },
          {
            type: "text",
            text:
              "Transcribe these handwritten notes verbatim, then separate " +
              "them into clear action items (who will do what) and " +
              "decisions (what was agreed). Return JSON shaped exactly:\n" +
              "{\n" +
              '  "transcription": "...",\n' +
              '  "action_items": ["...", "..."],\n' +
              '  "decisions": ["...", "..."]\n' +
              "}\n" +
              "Each action_item should start with the person responsible " +
              "when they're named (e.g. 'Bro. Parker — follow up with …'). " +
              "If you can’t tell whether a line is an action item or a " +
              "decision, prefer action_items.",
          },
        ],
      },
    ],
  });

  const text = response.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") {
    throw new Error("Claude returned no text content.");
  }
  const parsed = safeParseAnalysis(text.text);
  if (!parsed) {
    throw new Error(
      "Claude’s response didn’t parse as JSON. Try taking the photo again.",
    );
  }
  return {
    transcription: parsed.transcription,
    action_items: parsed.action_items,
    decisions: parsed.decisions,
    model: MODEL,
  };
}

/**
 * Claude almost always returns the JSON directly, but defensively strip
 * code fences and leading / trailing prose before parsing. If anything
 * is off we surface a clean error rather than crashing the server
 * action.
 */
function safeParseAnalysis(raw: string): {
  transcription: string;
  action_items: string[];
  decisions: string[];
} | null {
  let body = raw.trim();
  // Trim markdown fences if the model added them despite the instruction.
  body = body.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  // Grab the first {...} block if there's prose around it.
  const first = body.indexOf("{");
  const last = body.lastIndexOf("}");
  if (first >= 0 && last > first) body = body.slice(first, last + 1);
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const p = parsed as Record<string, unknown>;
  const transcription = typeof p.transcription === "string" ? p.transcription : "";
  const action_items = Array.isArray(p.action_items)
    ? p.action_items.filter((x): x is string => typeof x === "string")
    : [];
  const decisions = Array.isArray(p.decisions)
    ? p.decisions.filter((x): x is string => typeof x === "string")
    : [];
  return { transcription, action_items, decisions };
}
