import "server-only";

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

const baseUrl = (process.env.AI_BASE_URL || "").replace(/\/$/, "");
const apiKey = process.env.AI_API_KEY;
const chatModel = process.env.AI_CHAT_MODEL;
const embeddingModel = process.env.AI_EMBEDDING_MODEL;
const embeddingBaseUrl = (process.env.AI_EMBEDDING_BASE_URL || baseUrl).replace(/\/$/, "");
const embeddingApiKey = process.env.AI_EMBEDDING_API_KEY || apiKey;
const embeddingDimensions = Number.parseInt(process.env.AI_EMBEDDING_DIMENSIONS || "1536", 10);
const timeoutSeconds = Number.parseInt(process.env.AI_TIMEOUT_SECONDS || "30", 10);
const timeoutMs = Math.min(Math.max(Number.isFinite(timeoutSeconds) ? timeoutSeconds : 30, 5), 300) * 1_000;

export function isAiConfigured() {
  return isChatConfigured();
}

export function isChatConfigured() {
  return Boolean(baseUrl && apiKey && chatModel);
}

export function isEmbeddingConfigured() {
  return Boolean(embeddingBaseUrl && embeddingApiKey && embeddingModel && embeddingDimensions === 1536);
}

async function request(path: string, body: unknown) {
  if (!baseUrl || !apiKey) return null;
  const response = await fetch(`${baseUrl}${path}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` }, body: JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
  if (!response.ok) throw new Error(`AI provider returned ${response.status}`);
  return response.json() as Promise<Record<string, unknown>>;
}

export async function embed(texts: string[]) {
  if (!isEmbeddingConfigured() || !embeddingModel || !embeddingApiKey) return null;
  const response = await fetch(`${embeddingBaseUrl}/embeddings`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${embeddingApiKey}` }, body: JSON.stringify({ model: embeddingModel, input: texts, dimensions: embeddingDimensions }), signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
  if (!response.ok) throw new Error(`Embedding provider returned ${response.status}`);
  const result = await response.json() as Record<string, unknown>;
  const data = result?.data;
  if (!Array.isArray(data) || data.length !== texts.length) throw new Error("Embedding provider returned an unexpected item count.");
  const vectors = [...data].sort((left, right) => Number((left as { index?: unknown }).index ?? 0) - Number((right as { index?: unknown }).index ?? 0)).map((item) => (item as { embedding?: unknown }).embedding);
  if (!vectors.every((vector): vector is number[] => Array.isArray(vector) && vector.length === embeddingDimensions && vector.every(Number.isFinite))) throw new Error(`Embedding provider must return ${embeddingDimensions}-dimension numeric vectors.`);
  return vectors;
}

export async function chat(messages: ChatMessage[]) {
  if (!chatModel) return null;
  const result = await request("/chat/completions", { model: chatModel, messages, thinking: { type: "disabled" }, temperature: 0.2, max_tokens: 700 });
  const choices = result?.choices;
  const content = Array.isArray(choices) ? (choices[0] as { message?: { content?: unknown } } | undefined)?.message?.content : null;
  return typeof content === "string" ? content : null;
}
