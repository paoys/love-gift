import { GiftConfig } from "@/lib/config";
import { admin, hash } from "@/lib/server";

export async function POST(req: Request) {
  const db = admin();
  const {
    data: { user },
  } = await db.auth.getUser(req.headers.get("authorization")?.replace("Bearer ", "") ?? "");
  const { id, code, expires, keepCode } = await req.json().catch(() => ({}));
  if (!user || typeof id !== "string" || !/^(\d{4,6})?$/.test(code ?? "")) return Response.json({}, { status: 400 });

  const { data } = await db.from("gifts").select("config, pass_hash").eq("id", id).eq("owner", user.id).single();
  const parsed = GiftConfig.safeParse(data?.config);
  if (!parsed.success || !data) return Response.json({}, { status: 400 });

  const keep = Boolean(keepCode && data.pass_hash);
  const config = parsed.data;
  if (!keep) config.lock.length = code.length;

  const nextHash = keep ? data.pass_hash : code ? hash(code) : null;
  const { error } = await db
    .from("gifts")
    .update({
      config,
      pass_hash: nextHash,
      published: true,
      expires_at: expires || null,
    })
    .eq("id", id)
    .eq("owner", user.id);
  if (error) return Response.json({}, { status: 500 });
  return Response.json({ hasPasscode: Boolean(nextHash) });
}
