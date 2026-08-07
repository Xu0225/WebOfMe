"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { verifySession } from "@/lib/dal";
import { profiles } from "./schema";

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

export async function updateProfile(formData: FormData) {
  await verifySession();
  const parsed = profileInput.safeParse(Object.fromEntries(
    ["displayName", "headline", "summary", "about", "city", "publicEmail", "availability", "focusAreas", "skills", "experiences", "educations", "socialLinks"]
      .map((key) => [key, value(formData, key)]),
  ));
  if (!parsed.success) throw new Error("请检查个人资料字段、邮箱和内容长度。");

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
    updatedAt: new Date(),
  };

  const [existing] = await db.select({ id: profiles.id }).from(profiles).limit(1);
  if (existing) await db.update(profiles).set(record).where(eq(profiles.id, existing.id));
  else await db.insert(profiles).values(record);

  ["/", "/about", "/resume", "/owner", "/owner/profile"].forEach((path) => revalidatePath(path));
}
