import path from "node:path";

const root = path.resolve(/* turbopackIgnore: true */ process.env.MEDIA_ROOT ?? path.join(process.cwd(), "data", "media"));

export function getObjectFilePath(key: string) {
  const normalized = path.normalize(key);
  if (normalized.startsWith("..") || path.isAbsolute(normalized)) throw new Error("Invalid storage key");
  return path.join(/* turbopackIgnore: true */ root, normalized);
}
