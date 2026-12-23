const allowed = ["spotify.link", "spotify.app.link", "open.spotify.com"];
import { trackId } from "@/lib/spotify";
export async function POST(req: Request) {
  let { url } = await req.json();
  try {
    for (let i = 0; i < 4 && !trackId(url); i++) {
      const u = new URL(url);
      if (u.protocol !== "https:" || !allowed.includes(u.hostname)) break;
      const r = await fetch(u, { redirect: "manual", signal: AbortSignal.timeout(4000) });
      url = new URL(r.headers.get("location") ?? "", u).href;
    }
  } catch {}
  return Response.json({ id: trackId(String(url)) });
}
