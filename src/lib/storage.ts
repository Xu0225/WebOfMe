import "server-only";
import { mkdir, open, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { getObjectFilePath } from "./media-path";

function safeKey(key: string) {
  return getObjectFilePath(key);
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
