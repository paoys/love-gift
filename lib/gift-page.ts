import "server-only";
import { GiftConfig, publicAppearance, type Appearance } from "./config";
import { sample } from "./sample";
import { live } from "./server";

export const DEMO_SLUG = "demo-7Kq2xP9mVa";

export type GiftPageData = { lock: GiftConfig["lock"]; appearance: Appearance };

/** Shared loader for /g/[slug] and /embed/[slug]. Returns null for missing, expired or invalid gifts. */
export async function loadGiftPage(slug: string): Promise<GiftPageData | null> {
  if (slug === DEMO_SLUG) return { lock: sample.lock, appearance: publicAppearance(sample) };
  const row = await live(slug);
  if (!row) return null;
  const parsed = GiftConfig.safeParse(row.config);
  if (!parsed.success) return null;
  return { lock: parsed.data.lock, appearance: publicAppearance(parsed.data) };
}
