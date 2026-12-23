import type { Metadata } from "next";

export const metadata: Metadata = { title: "You’re offline" };

export default function Offline() {
  return (
    <main className="simple-page">
      <div className="seal" aria-hidden>
        ♥
      </div>
      <h1>You’re offline</h1>
      <p>Love Gift needs a connection to open gifts and save your studio. Reconnect and try again.</p>
      <a className="btn" href="/studio">
        Try again
      </a>
    </main>
  );
}
