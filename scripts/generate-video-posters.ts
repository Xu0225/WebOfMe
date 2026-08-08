import "dotenv/config";

import { createHash } from "node:crypto";
import { unlink } from "node:fs/promises";
import { eq, isNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getObjectFilePath } from "../src/lib/media-path";
import { generateVideoPoster } from "../src/lib/video-poster";
import { mediaAssets, videos } from "../src/modules/content/schema";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required");

const pool = new Pool({ connectionString: databaseUrl, max: 2 });
const db = drizzle({ client: pool });

async function main() {
  const pending = await db
    .select({
      id: videos.id,
      title: videos.title,
      sourceKey: mediaAssets.storageKey,
    })
    .from(videos)
    .innerJoin(mediaAssets, eq(mediaAssets.id, videos.originalAssetId))
    .where(isNull(videos.posterAssetId));

  console.log(`Found ${pending.length} video(s) without a poster.`);

  for (const [index, video] of pending.entries()) {
    const posterKey = `video-posters/${video.id}.jpg`;
    try {
      const poster = await generateVideoPoster(video.sourceKey, posterKey);
      await db.transaction(async (transaction) => {
        const [posterAsset] = await transaction
          .insert(mediaAssets)
          .values({
            storageKey: posterKey,
            mimeType: "image/jpeg",
            byteSize: poster.buffer.byteLength,
            width: poster.width,
            height: poster.height,
            sha256: createHash("sha256").update(poster.buffer).digest("hex"),
            processingStatus: "ready",
          })
          .returning({ id: mediaAssets.id });

        await transaction
          .update(videos)
          .set({ posterAssetId: posterAsset.id, updatedAt: new Date() })
          .where(eq(videos.id, video.id));
      });
      console.log(`[${index + 1}/${pending.length}] Generated poster for ${video.title}`);
    } catch (error) {
      await unlink(getObjectFilePath(posterKey)).catch((unlinkError: NodeJS.ErrnoException) => {
        if (unlinkError.code !== "ENOENT") throw unlinkError;
      });
      console.error(`[${index + 1}/${pending.length}] Failed: ${video.title}`, error);
      throw error;
    }
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
