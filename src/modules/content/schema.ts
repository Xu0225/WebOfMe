import { index, integer, jsonb, pgEnum, pgTable, primaryKey, text, timestamp, uuid, vector } from "drizzle-orm/pg-core";

export const visibilityEnum = pgEnum("visibility", ["public", "shared", "private", "draft"]);
export const aiScopeEnum = pgEnum("ai_scope", ["none", "public", "private"]);
export const contentStatusEnum = pgEnum("content_status", ["draft", "published", "archived", "trash"]);

export const profiles = pgTable("profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  displayName: text("display_name").notNull().default("徐"),
  headline: text("headline"),
  summary: text("summary"),
  avatarAssetId: uuid("avatar_asset_id"),
  publicEmail: text("public_email"),
  city: text("city"),
  availability: text("availability"),
  about: text("about"),
  focusAreas: jsonb("focus_areas").$type<string[]>().notNull().default([]),
  skills: jsonb("skills").$type<Array<{ category: string; items: string[] }>>().notNull().default([]),
  experiences: jsonb("experiences").$type<Array<{ time: string; role: string; organization: string; description: string }>>().notNull().default([]),
  educations: jsonb("educations").$type<Array<{ time: string; school: string; program: string; description: string }>>().notNull().default([]),
  socialLinks: jsonb("social_links").$type<Array<{ label: string; url: string }>>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const projects = pgTable("projects", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  shortDescription: text("short_description").notNull(),
  body: text("body").notNull().default(""),
  coverAssetId: uuid("cover_asset_id"),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  repositoryUrl: text("repository_url"),
  demoUrl: text("demo_url"),
  status: contentStatusEnum("status").notNull().default("draft"),
  visibility: visibilityEnum("visibility").notNull().default("draft"),
  aiScope: aiScopeEnum("ai_scope").notNull().default("none"),
  featured: integer("featured").notNull().default(0),
  sortOrder: integer("sort_order").notNull().default(0),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("projects_visibility_idx").on(table.visibility, table.status)]);

export const projectNotes = pgTable("project_notes", {
  id: uuid("id").defaultRandom().primaryKey(),
  projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  body: text("body").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const diaryEntries = pgTable("diary_entries", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull().default("未命名日记"),
  body: text("body").notNull().default(""),
  mood: text("mood"),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  recordedAt: timestamp("recorded_at", { withTimezone: true }).defaultNow().notNull(),
  status: contentStatusEnum("status").notNull().default("draft"),
  visibility: visibilityEnum("visibility").notNull().default("private"),
  aiScope: aiScopeEnum("ai_scope").notNull().default("none"),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("diary_recorded_at_idx").on(table.recordedAt), index("diary_visibility_idx").on(table.visibility)]);

export const diaryRevisions = pgTable("diary_revisions", {
  id: uuid("id").defaultRandom().primaryKey(),
  diaryEntryId: uuid("diary_entry_id").notNull().references(() => diaryEntries.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  mood: text("mood"),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull(),
  reason: text("reason").notNull().default("manual"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("diary_revisions_entry_idx").on(table.diaryEntryId, table.createdAt)]);

export const albums = pgTable("albums", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  visibility: visibilityEnum("visibility").notNull().default("private"),
  coverAssetId: uuid("cover_asset_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const mediaAssets = pgTable("media_assets", {
  id: uuid("id").defaultRandom().primaryKey(),
  storageKey: text("storage_key").notNull().unique(),
  mimeType: text("mime_type").notNull(),
  byteSize: integer("byte_size").notNull(),
  width: integer("width"),
  height: integer("height"),
  sha256: text("sha256"),
  processingStatus: text("processing_status").notNull().default("ready"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const photos = pgTable("photos", {
  id: uuid("id").defaultRandom().primaryKey(),
  albumId: uuid("album_id").references(() => albums.id, { onDelete: "set null" }),
  originalAssetId: uuid("original_asset_id").notNull().references(() => mediaAssets.id, { onDelete: "restrict" }),
  thumbnailAssetId: uuid("thumbnail_asset_id").references(() => mediaAssets.id, { onDelete: "set null" }),
  title: text("title"),
  description: text("description"),
  visibility: visibilityEnum("visibility").notNull().default("private"),
  takenAt: timestamp("taken_at", { withTimezone: true }),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("photos_album_idx").on(table.albumId), index("photos_visibility_idx").on(table.visibility)]);

export const videoCollections = pgTable("video_collections", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const videos = pgTable("videos", {
  id: uuid("id").defaultRandom().primaryKey(),
  collectionId: uuid("collection_id").references(() => videoCollections.id, { onDelete: "set null" }),
  originalAssetId: uuid("original_asset_id").notNull().references(() => mediaAssets.id, { onDelete: "restrict" }),
  posterAssetId: uuid("poster_asset_id").references(() => mediaAssets.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  description: text("description"),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  visibility: visibilityEnum("visibility").notNull().default("private"),
  takenAt: timestamp("taken_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("videos_visibility_idx").on(table.visibility), index("videos_created_at_idx").on(table.createdAt)]);

export const knowledgeDocuments = pgTable("knowledge_documents", {
  id: uuid("id").defaultRandom().primaryKey(),
  sourceType: text("source_type").notNull(),
  sourceId: uuid("source_id").notNull(),
  title: text("title").notNull(),
  visibility: visibilityEnum("visibility").notNull(),
  aiScope: aiScopeEnum("ai_scope").notNull(),
  syncStatus: text("sync_status").notNull().default("pending"),
  sourceUpdatedAt: timestamp("source_updated_at", { withTimezone: true }),
  syncedAt: timestamp("synced_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const knowledgeChunks = pgTable("knowledge_chunks", {
  id: uuid("id").defaultRandom().primaryKey(),
  documentId: uuid("document_id").notNull().references(() => knowledgeDocuments.id, { onDelete: "cascade" }),
  chunkIndex: integer("chunk_index").notNull(),
  content: text("content").notNull(),
  embedding: vector("embedding", { dimensions: 1536 }),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("knowledge_chunks_document_idx").on(table.documentId), index("knowledge_chunks_embedding_idx").using("hnsw", table.embedding.op("vector_cosine_ops"))]);

export const pageViews = pgTable("page_views", {
  day: text("day").notNull(),
  path: text("path").notNull(),
  views: integer("views").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [primaryKey({ columns: [table.day, table.path] }), index("page_views_path_idx").on(table.path)]);
