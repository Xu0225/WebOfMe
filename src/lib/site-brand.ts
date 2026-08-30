/**
 * Public branding is intentionally configured at deployment time.
 * Set NEXT_PUBLIC_SITE_OWNER_NAME before starting `pnpm dev` or building
 * production assets to turn “Web of Me” into “Web of Your Name”.
 */
const configuredOwnerName = process.env.NEXT_PUBLIC_SITE_OWNER_NAME?.trim().replace(/\s+/g, " ");

export const siteOwnerName = configuredOwnerName || "Me";
export const siteName = `Web of ${siteOwnerName}`;
export const siteWordmark = siteName.toLocaleUpperCase();
export const siteMark = Array.from(siteOwnerName)[0]?.toLocaleUpperCase() || "M";
