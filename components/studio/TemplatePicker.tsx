"use client";
import { useState, type CSSProperties } from "react";
import { ArrowRight, Check, Feather, LayoutTemplate, Lock } from "lucide-react";
import type { GiftConfig } from "@/lib/config";
import { blankConfig, getTemplates, isBlankGift, applyTemplate, type GiftTemplate } from "@/lib/templates";
import { Modal } from "./ui";

type Props = {
  config: GiftConfig;
  onApply: (next: GiftConfig) => void;
  onClose: () => void;
};

export default function TemplatePicker({ config, onApply, onClose }: Props) {
  const templates = getTemplates();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const blank = isBlankGift(config);

  function use(template: GiftTemplate) {
    if (!blank && confirmId !== template.id) {
      setConfirmId(template.id);
      return;
    }
    onApply(applyTemplate(config, template.config));
  }

  function useBlank() {
    onApply({ ...blankConfig(), lock: { ...config.lock } });
  }

  return (
    <Modal
      title="Start with a template"
      subtitle="Pick a mood to begin with. Your passcode and lock settings stay exactly as they are — and you can change anything afterwards."
      onClose={onClose}
      wide
      labelledBy="templates-title"
    >
      <div className="s-tpl-body">
        <div className="s-tpl-grid">
          {templates.map((template) => {
            const confirming = confirmId === template.id;
            const vars = {
              "--deep": template.config.theme.deep,
              "--cream": template.config.theme.cream,
              "--accent": template.config.theme.accent,
            } as CSSProperties;
            const hero = template.config.sections.find((section) => section.type === "hero");
            return (
              <article key={template.id} className={`s-tpl-card${confirming ? " is-confirming" : ""}`}>
                <div className="s-tpl-preview" style={vars} data-fonts={template.config.fonts} aria-hidden>
                  <span className="s-tpl-emoji" style={{ background: template.config.theme.cream }}>
                    {template.emoji}
                  </span>
                  <span className="s-tpl-headline">{hero && hero.type === "hero" ? hero.headline : template.name}</span>
                  <span className="s-tpl-swatches">
                    <i style={{ background: template.config.theme.deep }} />
                    <i style={{ background: template.config.theme.cream }} />
                    <i style={{ background: template.config.theme.accent }} />
                  </span>
                </div>
                <div className="s-tpl-meta">
                  <h3>{template.name}</h3>
                  <p className="s-tpl-tagline">{template.tagline}</p>
                  <p className="s-tpl-desc">{template.description}</p>
                  <div className="s-tpl-foot">
                    {confirming ? (
                      <div className="s-tpl-confirm" role="group" aria-label="Replace your current story?">
                        <span>Replace your current story?</span>
                        <button type="button" className="s-btn s-btn-danger s-btn-sm" onClick={() => use(template)}>
                          Replace
                        </button>
                        <button type="button" className="s-btn s-btn-ghost s-btn-sm" onClick={() => setConfirmId(null)}>
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button type="button" className="s-btn s-btn-outline s-btn-sm s-tpl-use" onClick={() => use(template)}>
                        Use template <ArrowRight size={14} aria-hidden />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}

          <article className="s-tpl-card s-tpl-card--blank">
            <div className="s-tpl-preview s-tpl-preview--blank" aria-hidden>
              <span className="s-tpl-blank-icon">
                <Feather size={26} />
              </span>
            </div>
            <div className="s-tpl-meta">
              <h3>Start from scratch</h3>
              <p className="s-tpl-tagline">A quiet blank page</p>
              <p className="s-tpl-desc">The default polaroid cover, letter, songs and finale — ready for your own words.</p>
              <div className="s-tpl-foot">
                <button type="button" className="s-btn s-btn-ghost s-btn-sm s-tpl-use" onClick={useBlank}>
                  {blank ? "Keep blank canvas" : "Reset to blank"} <ArrowRight size={14} aria-hidden />
                </button>
              </div>
            </div>
          </article>
        </div>

        <div className="s-tpl-note">
          <LayoutTemplate size={15} aria-hidden />
          <span>Every template is fully editable: colours, fonts, layouts, sections and photos.</span>
          <span className="s-tpl-lock">
            <Lock size={13} aria-hidden /> Passcode preserved
          </span>
        </div>
      </div>
    </Modal>
  );
}
