import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Gift from "@/components/Gift";
import { loadGiftPage } from "@/lib/gift-page";

export const metadata: Metadata = { title: "A gift for you" };
export const dynamic = "force-dynamic";

/** Chrome-less gift view designed to sit inside an <iframe> on another site. */
export default async function EmbedPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await loadGiftPage(slug);
  if (!data) notFound();
  return <Gift slug={slug} lock={data.lock} appearance={data.appearance} embed />;
}
