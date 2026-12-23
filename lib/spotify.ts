export function trackId(input: string): string | null {
  const s = input.trim();
  const m = s.match(/^spotify:track:([A-Za-z0-9]{22})$/) ?? s.match(/^https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?track\/([A-Za-z0-9]{22})\/?(?:\?.*)?$/);
  return m?.[1] ?? null;
}
