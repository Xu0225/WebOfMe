import "server-only";

import { and, desc, eq, isNotNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { albums, photos } from "./schema";

export async function getPublicGallery() {
  const [publicAlbums, publicPhotos] = await Promise.all([
    db.select().from(albums).where(eq(albums.visibility, "public")).orderBy(desc(albums.updatedAt)),
    db.select({ id: photos.id, albumId: photos.albumId, title: photos.title, description: photos.description, thumbnailAssetId: photos.thumbnailAssetId, takenAt: photos.takenAt, createdAt: photos.createdAt }).from(photos).where(and(eq(photos.visibility, "public"), isNotNull(photos.albumId))).orderBy(photos.sortOrder, desc(photos.createdAt)),
  ]);
  return publicAlbums.map((album) => {
    const albumPhotos = publicPhotos.filter((photo) => photo.albumId === album.id);
    const cover = albumPhotos.find((photo) => photo.thumbnailAssetId === album.coverAssetId) ?? albumPhotos[0] ?? null;
    return { ...album, photos: albumPhotos, cover };
  });
}

export async function getPublicAlbum(id: string) {
  const gallery = await getPublicGallery();
  return gallery.find((album) => album.id === id) ?? null;
}
