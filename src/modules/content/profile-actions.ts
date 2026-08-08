"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { verifySession } from "@/lib/dal";
import { persistPhoto } from "./media-service";
import { syncPublicProfileKnowledge } from "./knowledge-service";
import { photos, profiles } from "./schema";

const profileInput = z.object({
  displayName: z.string().trim().min(1).max(80),
  headline: z.string().trim().max(160),
  summary: z.string().trim().max(1000),
  about: z.string().trim().max(10_000),
  city: z.string().trim().max(120),
  publicEmail: z.union([z.literal(""), z.string().email().max(240)]),
  availability: z.string().trim().max(160),
  focusAreas: z.string().max(2000),
  skills: z.string().max(5000),
  experiences: z.string().max(15_000),
  educations: z.string().max(10_000),
  socialLinks: z.string().max(5000),
  avatarAssetId: z.union([z.literal(""), z.string().uuid()]),
});

function value(formData: FormData, key: string) {
  const item = formData.get(key);
  return typeof item === "string" ? item : "";
}

function lines(text: string) {
  return text.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
}

function structuredLines(text: string, fields: number) {
  return lines(text).map((line) => {
    const parts = line.split("|").map((item) => item.trim());
    return Array.from({ length: fields }, (_, index) => parts[index] ?? "");
  });
}

function revalidateProfile() {
  ["/", "/about", "/resume", "/ask", "/owner", "/owner/profile", "/owner/gallery", "/gallery"].forEach((path) => revalidatePath(path));
}

export async function uploadProfileAvatar(formData: FormData) {
  await verifySession();
  const file = formData.get("avatarFile");
  if (!(file instanceof File) || !file.size) throw new Error("请选择一张本地图片。");
  const photo = await persistPhoto(file, null);
  if (!photo.thumbnailAssetId) throw new Error("头像缩略图生成失败。");
  const [existing] = await db.select({ id: profiles.id }).from(profiles).limit(1);
  await db.transaction(async (transaction) => {
    await transaction.update(photos).set({ visibility: "public" }).where(eq(photos.id, photo.id));
    if (existing) await transaction.update(profiles).set({ avatarAssetId: photo.thumbnailAssetId, updatedAt: new Date() }).where(eq(profiles.id, existing.id));
    else await transaction.insert(profiles).values({ avatarAssetId: photo.thumbnailAssetId });
  });
  revalidateProfile();
}

export async function removeProfileAvatar() {
  await verifySession();
  await db.update(profiles).set({ avatarAssetId: null, updatedAt: new Date() });
  revalidateProfile();
}

export async function updateProfile(formData: FormData) {
  await verifySession();
  const parsed = profileInput.safeParse(Object.fromEntries(
    ["displayName", "headline", "summary", "about", "city", "publicEmail", "availability", "focusAreas", "skills", "experiences", "educations", "socialLinks", "avatarAssetId"]
      .map((key) => [key, value(formData, key)]),
  ));
  if (!parsed.success) throw new Error("请检查个人资料字段、邮箱和内容长度。");
  const [avatarPhoto] = parsed.data.avatarAssetId ? await db.select({ id: photos.id }).from(photos).where(eq(photos.thumbnailAssetId, parsed.data.avatarAssetId)).limit(1) : [];
  if (parsed.data.avatarAssetId && !avatarPhoto) throw new Error("所选头像照片不存在。");

  const skillGroups = structuredLines(parsed.data.skills, 2).map(([category, items]) => ({
    category,
    items: items.split(/[，,]/).map((item) => item.trim()).filter(Boolean),
  })).filter((group) => group.category && group.items.length);
  const experiences = structuredLines(parsed.data.experiences, 4).map(([time, role, organization, description]) => ({ time, role, organization, description })).filter((item) => item.role);
  const educations = structuredLines(parsed.data.educations, 4).map(([time, school, program, description]) => ({ time, school, program, description })).filter((item) => item.school);
  const socialLinks = structuredLines(parsed.data.socialLinks, 2).map(([label, url]) => ({ label, url })).filter((item) => item.label && /^https?:\/\//i.test(item.url));
  const record = {
    displayName: parsed.data.displayName,
    headline: parsed.data.headline || null,
    summary: parsed.data.summary || null,
    about: parsed.data.about || null,
    city: parsed.data.city || null,
    publicEmail: parsed.data.publicEmail || null,
    availability: parsed.data.availability || null,
    focusAreas: lines(parsed.data.focusAreas),
    skills: skillGroups,
    experiences,
    educations,
    socialLinks,
    avatarAssetId: parsed.data.avatarAssetId || null,
    updatedAt: new Date(),
  };

  const [existing] = await db.select({ id: profiles.id }).from(profiles).limit(1);
  await db.transaction(async (transaction) => {
    if (avatarPhoto) await transaction.update(photos).set({ visibility: "public" }).where(eq(photos.id, avatarPhoto.id));
    if (existing) await transaction.update(profiles).set(record).where(eq(profiles.id, existing.id));
    else await transaction.insert(profiles).values(record);
  });

  const [savedProfile] = await db.select({ id: profiles.id }).from(profiles).limit(1);
  if (savedProfile) await syncPublicProfileKnowledge(savedProfile.id);

  revalidateProfile();
}
