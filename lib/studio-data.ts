import type { SupabaseClient } from "@supabase/supabase-js";
import type { GiftConfig } from "./config";

/**
 * Studio configs never persist signed photo URLs (they expire), so when a
 * creator comes back we sign fresh URLs for the photo paths they own.
 */
export async function refreshSignedUrls(db: SupabaseClient, config: GiftConfig, userId: string): Promise<GiftConfig> {
  const paths: string[] = [];
  for (const section of config.sections) {
    if (section.type !== "hero") continue;
    for (const photo of section.photos) {
      if (photo.path && photo.path.startsWith(`${userId}/`) && !photo.path.includes("..") && !paths.includes(photo.path)) {
        paths.push(photo.path);
      }
    }
  }
  if (!paths.length) return config;
  const { data } = await db.storage.from("photos").createSignedUrls(paths, 3600);
  const urls = new Map<string, string>();
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  }
  if (!urls.size) return config;
  const copy = structuredClone(config);
  for (const section of copy.sections) {
    if (section.type !== "hero") continue;
    for (const photo of section.photos) {
      const url = photo.path ? urls.get(photo.path) : undefined;
      if (url) photo.src = url;
    }
  }
  return copy;
}

/** Collect storage object paths owned by the user for deletion. */
export function photoPaths(config: GiftConfig, userId: string): string[] {
  const paths: string[] = [];
  for (const section of config.sections) {
    if (section.type !== "hero") continue;
    for (const photo of section.photos) {
      if (photo.path && photo.path.startsWith(`${userId}/`) && !photo.path.includes("..") && !paths.includes(photo.path)) paths.push(photo.path);
    }
  }
  return paths;
}
