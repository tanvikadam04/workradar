// Writes the AI summary on the server, using Groq.
// The key stays here: it is never sent to the browser, and neither are Groq's error messages.
// Whenever something goes wrong, the answer is `{ lines: null }` and the browser shows the basic summary.

import { parseAiSummary, SUMMARY_LIMITS } from "@/lib/rules";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "openai/gpt-oss-20b";
const TIMEOUT_MS = 10_000;

const INSTRUCTIONS = [
  "You write a short end-of-day summary for a team manager.",
  "Use only the facts given. Never add numbers, names, dates or reasons that are not in the facts.",
  "Write exactly 3 short sentences in plain English, each under 25 words.",
  "Put each sentence on its own line. No bullets, numbers, headings or formatting.",
].join(" ");

function noSummary(status = 200) {
  return Response.json({ lines: null }, { status });
}

/** The facts must be a short list of short sentences. Anything else is refused. */
function readFacts(body: string): string[] | null {
  if (body.length > SUMMARY_LIMITS.maxBodyLength) return null;
  try {
    const facts = (JSON.parse(body) as { facts?: unknown }).facts;
    if (
      !Array.isArray(facts) ||
      facts.length === 0 ||
      facts.length > SUMMARY_LIMITS.maxFacts ||
      !facts.every((f) => typeof f === "string" && f.length <= SUMMARY_LIMITS.maxFactLength)
    ) {
      return null;
    }
    return facts as string[];
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const facts = readFacts(await request.text());
  if (!facts) return noSummary(400);

  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) return noSummary();
  const model = process.env.GROQ_MODEL?.trim() || DEFAULT_MODEL;
  // gpt-oss models think before answering. Keep that short and out of the answer.
  const thinking = model.startsWith("openai/gpt-oss")
    ? { reasoning_effort: "low", include_reasoning: false }
    : {};

  try {
    const response = await fetch(GROQ_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: INSTRUCTIONS },
          { role: "user", content: `Facts:\n${facts.map((f) => `- ${f}`).join("\n")}` },
        ],
        temperature: 0.4,
        max_completion_tokens: 800,
        ...thinking,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      // Only the status number is logged, never the key or Groq's message.
      console.warn(`AI summary: Groq answered with status ${response.status}`);
      return noSummary();
    }
    const data = (await response.json()) as { choices?: { message?: { content?: unknown } }[] };
    const lines = parseAiSummary(data.choices?.[0]?.message?.content);
    if (!lines) console.warn("AI summary: the answer wasn't 3 short sentences");
    return Response.json({ lines });
  } catch {
    console.warn("AI summary: no answer from Groq within 10 seconds, or the call failed");
    return noSummary();
  }
}
