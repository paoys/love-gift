"use client";
import { Check, LayoutTemplate, Palette, ShieldAlert, ShieldCheck, Sparkles, Wand2 } from "lucide-react";
import type { EffectId, FontId, GiftConfig, Theme } from "@/lib/config";
import { EFFECTS, FONT_PAIRINGS, THEME_PRESETS, isPresetActive } from "@/lib/appearance";
import { auditTheme, formatRatio, suggestFix } from "@/lib/contrast";

type Props = {
  config: GiftConfig;
  update: (mutate: (draft: GiftConfig) => void) => void;
  onOpenTemplates: () => void;
};

const COLOR_LABELS: { key: keyof Theme; label: string; hint: string }[] = [
  { key: "deep", label: "Dark", hint: "Backgrounds & text" },
  { key: "cream", label: "Paper", hint: "Surfaces" },
  { key: "accent", label: "Accent", hint: "Highlights" },
];

export default function DesignPanel({ config, update, onOpenTemplates }: Props) {
  const audit = auditTheme(config.theme);
  const issues = audit.filter((check) => !check.pass);

  const applyTheme = (theme: Theme) =>
    update((draft) => {
      draft.theme = { ...theme };
    });

  return (
    <div className="s-panel">
      <div className="s-panel-head">
        <div>
          <p className="s-eyebrow">Step 1 of 4</p>
          <h1 className="s-panel-title">Design</h1>
          <p className="s-panel-sub">Set the mood with colour, typography and a little motion.</p>
        </div>
        <button type="button" className="s-btn s-btn-outline s-btn-sm" onClick={onOpenTemplates}>
          <LayoutTemplate size={15} aria-hidden /> Templates
        </button>
      </div>

      <section className="s-card" aria-labelledby="palette-title">
        <div className="s-card-head">
          <span className="s-card-icon" aria-hidden>
            <Palette size={18} />
          </span>
          <div>
            <h2 id="palette-title" className="s-card-title">
              Palette
            </h2>
            <p className="s-card-sub">Start from a preset, then tweak the three colours to make it yours.</p>
          </div>
        </div>

        <div className="s-theme-grid" role="group" aria-label="Theme presets">
          {THEME_PRESETS.map((preset) => {
            const active = isPresetActive(config.theme, preset);
            return (
              <button
                key={preset.id}
                type="button"
                className={`s-theme-card${active ? " is-active" : ""}`}
                aria-pressed={active}
                onClick={() => applyTheme(preset)}
              >
                <span className="s-theme-swatches" aria-hidden>
                  <i style={{ background: preset.deep }} />
                  <i style={{ background: preset.cream }} />
                  <i style={{ background: preset.accent }} />
                </span>
                <span className="s-theme-meta">
                  <span className="s-theme-name">
                    {preset.name}
                    {active && <Check size={13} aria-hidden />}
                  </span>
                  <span className="s-theme-note">{preset.note}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="s-divider" />

        <div className="s-colors">
          {COLOR_LABELS.map(({ key, label, hint }) => (
            <label key={key} className="s-color-field">
              <span className="s-label">{label}</span>
              <span className="s-color-control">
                <input
                  type="color"
                  value={config.theme[key]}
                  aria-label={`${label} colour`}
                  onChange={(event) => applyTheme({ ...config.theme, [key]: event.target.value })}
                />
                <span className="s-color-code">{config.theme[key].toUpperCase()}</span>
              </span>
              <span className="s-help">{hint}</span>
            </label>
          ))}
        </div>

        <div className={`s-contrast${issues.length ? " has-issues" : ""}`}>
          <div className="s-contrast-head">
            <span className="s-contrast-title">
              {issues.length ? <ShieldAlert size={16} aria-hidden /> : <ShieldCheck size={16} aria-hidden />}
              Readability check
            </span>
            <span className="s-contrast-note">WCAG contrast</span>
          </div>
          <ul className="s-contrast-list">
            {audit.map((check) => (
              <li key={check.id} className="s-contrast-row">
                <span className="s-contrast-label">
                  <i aria-hidden style={{ background: check.foreground === "cream" ? config.theme.cream : check.foreground === "deep" ? config.theme.deep : config.theme.accent }} />
                  {check.label}
                </span>
                <span className="s-contrast-result">
                  <span className="s-contrast-ratio">{formatRatio(check.ratio)}</span>
                  <span className={`s-badge ${check.pass ? "is-pass" : "is-fail"}`}>{check.pass ? check.level : "Low"}</span>
                </span>
              </li>
            ))}
          </ul>
          {issues.length > 0 && (
            <div className="s-fix-box">
              <p>
                {issues.length === 1 ? "One pairing is" : `${issues.length} pairings are`} hard to read. We can nudge those colours for you.
              </p>
              <button type="button" className="s-btn s-btn-primary s-btn-sm" onClick={() => applyTheme(suggestFix(config.theme))}>
                <Wand2 size={14} aria-hidden /> Fix contrast
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="s-card" aria-labelledby="fonts-title">
        <div className="s-card-head">
          <span className="s-card-icon" aria-hidden>
            <span className="s-aa">Aa</span>
          </span>
          <div>
            <h2 id="fonts-title" className="s-card-title">
              Typography
            </h2>
            <p className="s-card-sub">Choose how your headline, letter and body text feel together.</p>
          </div>
        </div>
        <div className="s-font-grid" role="group" aria-label="Font pairings">
          {FONT_PAIRINGS.map((pairing) => {
            const active = config.fonts === pairing.id;
            return (
              <button
                key={pairing.id}
                type="button"
                className={`s-font-card${active ? " is-active" : ""}`}
                aria-pressed={active}
                onClick={() =>
                  update((draft) => {
                    draft.fonts = pairing.id as FontId;
                  })
                }
              >
                <span className="s-font-card-top" data-fonts={pairing.id}>
                  <span className="s-font-sample">{pairing.sample}</span>
                  <span className="s-font-aa">
                    <span className="font-hand">Aa</span>
                    <span className="font-body">Aa</span>
                  </span>
                </span>
                <span className="s-font-card-meta">
                  <span className="s-font-name">
                    {pairing.name}
                    {active && <Check size={13} aria-hidden />}
                  </span>
                  <span className="s-font-note">{pairing.note}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="s-card" aria-labelledby="effect-title">
        <div className="s-card-head">
          <span className="s-card-icon" aria-hidden>
            <Sparkles size={18} />
          </span>
          <div>
            <h2 id="effect-title" className="s-card-title">
              Ambient effect
            </h2>
            <p className="s-card-sub">A gentle moving backdrop. It turns off automatically for visitors who prefer reduced motion.</p>
          </div>
        </div>
        <div className="s-effect-grid" role="group" aria-label="Ambient effects">
          {EFFECTS.map((effect) => {
            const active = config.effect === effect.id;
            return (
              <button
                key={effect.id}
                type="button"
                className={`s-option s-effect-card${active ? " is-active" : ""}`}
                aria-pressed={active}
                onClick={() =>
                  update((draft) => {
                    draft.effect = effect.id as EffectId;
                  })
                }
              >
                <span className={`s-effect-dot s-effect-dot--${effect.id}`} aria-hidden>
                  {effect.id === "petals" ? "❀" : effect.id === "hearts" ? "♥" : effect.id === "stars" ? "✦" : "—"}
                </span>
                <span className="s-option-title">{effect.name}</span>
                <span className="s-option-note">{effect.note}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
