import "server-only";
import { createClient } from "@supabase/supabase-js";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
export const admin = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
export const hash = (code: string, salt = randomBytes(16).toString("hex")) => `${salt}:${scryptSync(code, salt, 32).toString("hex")}`;
export const verify = (code: string, stored: string) => timingSafeEqual(Buffer.from(hash(code, stored.split(":")[0])), Buffer.from(stored));
export async function live(slug: string) {
  const { data } = await admin().from("gifts").select("*").eq("slug", slug).eq("published", true).maybeSingle();
  return data && (!data.expires_at || new Date(data.expires_at) > new Date()) ? data : null;
}
