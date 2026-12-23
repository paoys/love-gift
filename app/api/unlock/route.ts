import { scryptSync, timingSafeEqual } from "node:crypto";
import { GiftConfig } from "@/lib/config";
import { passHash, sample } from "@/lib/sample";
import { admin, live, verify } from "@/lib/server";

const no = (status: number) => Response.json({}, { status });

export async function POST(req: Request) {
  const { slug, code } = await req.json().catch(() => ({}));
  if (typeof slug !== "string" || typeof code !== "string" || !/^(\d{4,6})?$/.test(code)) return no(400);
  if (slug === "demo-7Kq2xP9mVa") return timingSafeEqual(scryptSync(code, "demo-salt", 32), passHash) ? Response.json(sample) : no(401);
  const gift = await live(slug);
  if (!gift) return no(404);
  const db = admin();
  if (gift.pass_hash) {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "?";
    const keys = [[`${slug}|${ip}`, 5], [slug, 30]] as const;
    for (const [k, free] of keys) if (!(await db.rpc("claim", { k, free })).data) return no(429);
    if (!verify(code, gift.pass_hash)) return no(401);
    await db.from("attempts").delete().in("key", keys.map((k) => k[0]));
  }
  const parsed = GiftConfig.safeParse(gift.config);
  if (!parsed.success) return no(500);
  const config = parsed.data;
  for (const s of config.sections)
    if (s.type === "hero")
      for (const p of s.photos) {
        p.src = undefined;
        // only sign files in this creator's own folder
        if (p.path?.startsWith(`${gift.owner}/`) && !p.path.includes(".."))
          p.src = (await db.storage.from("photos").createSignedUrl(p.path, 3600)).data?.signedUrl;
      }
  return Response.json(config);
}
