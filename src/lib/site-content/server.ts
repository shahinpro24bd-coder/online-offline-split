import fallbackSnapshotJson from "./fallback.generated.json?raw";
import { SITE_LOGO_URL } from "./branding";

/** Every language the site is published in, in switcher order. */
export const SITE_LANGS = ["en", "bn"] as const;
export type SiteLang = (typeof SITE_LANGS)[number];

export function isSiteLang(value: string): value is SiteLang {
  return (SITE_LANGS as readonly string[]).includes(value);
}

export type ContentSnapshot = {
  version: number | string;
  langs: Record<SiteLang, Record<string, string>>;
  images: Record<string, string>;
  pages: Record<
    string,
    { titleKey: string; descriptionKey: string; keywordsKey: string | null; path: string }
  >;
};

/**
 * All site copy and imagery ships with the code, so the site runs anywhere
 * (including Vercel) with no environment variables, keys or database.
 * Admin panel edits are stored in Lovable Cloud and merged in on the server.
 */
const SNAPSHOT: ContentSnapshot = JSON.parse(fallbackSnapshotJson);
SNAPSHOT.images["site-logo"] = SITE_LOGO_URL;

export type MergedSnapshot = ContentSnapshot & { contact: Record<string, string> | null };

/** Bundled content with the admin panel's saved edits (Lovable Cloud) on top. */
export async function getContentSnapshot(force = false): Promise<MergedSnapshot> {
  const { getSiteOverrides } = await import("./overrides.server");
  const o = await getSiteOverrides(force);
  const langs = { ...SNAPSHOT.langs };
  for (const code of SITE_LANGS) {
    const extra = o.texts[code];
    if (extra) langs[code] = { ...SNAPSHOT.langs[code], ...extra };
  }
  return {
    ...SNAPSHOT,
    version: `${SNAPSHOT.version}-${o.version}`,
    langs,
    images: { ...SNAPSHOT.images, ...o.images },
    contact: o.contact,
  };
}

export function invalidateContentCache() {
  /* Content is bundled; nothing to invalidate. */
}
