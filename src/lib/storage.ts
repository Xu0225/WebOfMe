import "server-only";
import { mkdir, open, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(/* turbopackIgnore: true */ process.env.MEDIA_ROOT ?? path.join(process.cwd(), "data", "media"));

function safeKey(key: string) {
  const normalized = path.normalize(key);
  if (normalized.startsWith("..") || path.isAbsolute(normalized)) throw new Error("Invalid storage key");
  return path.join(/* turbopackIgnore: true */ root, normalized);
}

export async function putObject(key: string, data: Buffer) {
  const filePath = safeKey(key);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, data, { flag: "wx" });
  return key;
}

export async function getObject(key: string) {
  return readFile(/* turbopackIgnore: true */ safeKey(key));
}

export async function getObjectRange(key: string, start: number, end: number) {
  const length = end - start + 1;
  const buffer = Buffer.allocUnsafe(length);
  const handle = await open(/* turbopackIgnore: true */ safeKey(key), "r");
  try {
    const { bytesRead } = await handle.read(buffer, 0, length, start);
    return bytesRead === length ? buffer : buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}

export async function deleteObject(key: string) {
  try {
    await unlink(safeKey(key));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}
