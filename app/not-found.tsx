import type { Metadata } from "next";

export const metadata: Metadata = { title: "Gift not found" };

export default function NotFound() {
  return (
    <main className="simple-page">
      <div className="seal" aria-hidden>
        ♥
      </div>
      <h1>This gift isn’t here</h1>
      <p>The link may be mistyped, the gift may have been unpublished, or it has expired.</p>
      <a className="btn" href="/studio">
        Make your own gift
      </a>
    </main>
  );
}
