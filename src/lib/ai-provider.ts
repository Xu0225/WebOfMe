import "server-only";

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

const baseUrl = (process.env.AI_BASE_URL || "").replace(/\/$/, "");
const apiKey = process.env.AI_API_KEY;
const chatModel = process.env.AI_CHAT_MODEL;
const embeddingModel = process.env.AI_EMBEDDING_MODEL;
const timeoutSeconds = Number.parseInt(process.env.AI_TIMEOUT_SECONDS || "30", 10);
const timeoutMs = Math.min(Math.max(Number.isFinite(timeoutSeconds) ? timeoutSeconds : 30, 5), 300) * 1_000;

export function isAiConfigured() {
  return isChatConfigured();
}

export function isChatConfigured() {
  return Boolean(baseUrl && apiKey && chatModel);
}

export function isEmbeddingConfigured() {
  return Boolean(baseUrl && apiKey && embeddingModel);
}

async function request(path: string, body: unknown) {
  if (!baseUrl || !apiKey) return null;
  const response = await fetch(`${baseUrl}${path}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` }, body: JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
  if (!response.ok) throw new Error(`AI provider returned ${response.status}`);
  return response.json() as Promise<Record<string, unknown>>;
}

export async function embed(texts: string[]) {
  if (!embeddingModel) return null;
  const result = await request("/embeddings", { model: embeddingModel, input: texts });
  const data = result?.data;
  if (!Array.isArray(data)) return null;
  return data.map((item) => Array.isArray((item as { embedding?: unknown }).embedding) ? (item as { embedding: number[] }).embedding : []).filter((item) => item.length > 0);
}

export async function chat(messages: ChatMessage[]) {
  if (!chatModel) return null;
  const result = await request("/chat/completions", { model: chatModel, messages, thinking: { type: "disabled" }, temperature: 0.2, max_tokens: 700 });
  const choices = result?.choices;
  const content = Array.isArray(choices) ? (choices[0] as { message?: { content?: unknown } } | undefined)?.message?.content : null;
  return typeof content === "string" ? content : null;
}
