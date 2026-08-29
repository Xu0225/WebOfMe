import { execFile } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import ffmpegPath from "ffmpeg-static";
import sharp from "sharp";
import { getObjectFilePath } from "./media-path";

const run = promisify(execFile);

export async function generateVideoPoster(sourceKey: string, posterKey: string, atSeconds = 0.1) {
  if (!ffmpegPath) throw new Error("FFmpeg executable is unavailable");
  if (!Number.isFinite(atSeconds) || atSeconds < 0) throw new Error("Poster timestamp is invalid");
  const source = getObjectFilePath(sourceKey);
  const target = getObjectFilePath(posterKey);
  await mkdir(path.dirname(target), { recursive: true });
  await run(ffmpegPath, ["-hide_banner", "-loglevel", "error", "-y", "-ss", atSeconds.toFixed(3), "-i", source, "-frames:v", "1", "-vf", "scale=1280:-2:force_original_aspect_ratio=decrease", "-q:v", "3", target], { windowsHide: true, timeout: 120_000 });
  const buffer = await readFile(target);
  const metadata = await sharp(buffer).metadata();
  if (!metadata.width || !metadata.height) throw new Error("Generated poster has no dimensions");
  return { buffer, width: metadata.width, height: metadata.height };
}
