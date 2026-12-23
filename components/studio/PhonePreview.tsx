"use client";
import type { CSSProperties } from "react";
import type { GiftConfig } from "@/lib/config";
import Ambient from "@/components/Ambient";
import { registry } from "@/components/sections";

export default function PhonePreview({ config }: { config: GiftConfig }) {
  const vars = {
    "--deep": config.theme.deep,
    "--cream": config.theme.cream,
    "--accent": config.theme.accent,
  } as CSSProperties;
  return (
    <div className="s-preview-wrap">
      <div className="s-preview-label">
        <span className="s-live-dot" aria-hidden /> Live preview
        <span className="s-preview-hint">updates as you type</span>
      </div>
      <div className="phone" style={vars} data-fonts={config.fonts} role="img" aria-label="Live preview of your gift">
        <div className="phone-screen">
          {config.sections.map((section) => {
            const Component = registry[section.type];
            return <Component key={section.id} s={section} preview />;
          })}
        </div>
        <Ambient effect={config.effect} contained />
      </div>
    </div>
  );
}
