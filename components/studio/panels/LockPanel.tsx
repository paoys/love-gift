"use client";
import { KeyRound, Lock, RotateCcw } from "lucide-react";
import type { GiftConfig } from "@/lib/config";
import { Field } from "../ui";

type Props = {
  config: GiftConfig;
  update: (mutate: (draft: GiftConfig) => void) => void;
  hasPasscode: boolean;
};

export default function LockPanel({ config, update, hasPasscode }: Props) {
  return (
    <div className="s-panel">
      <div className="s-panel-head">
        <div>
          <p className="s-eyebrow">Step 2 of 4</p>
          <h1 className="s-panel-title">Lock &amp; replay</h1>
          <p className="s-panel-sub">The first thing they see and the button that lets them open it all again.</p>
        </div>
      </div>

      <section className="s-card" aria-labelledby="lock-title">
        <div className="s-card-head">
          <span className="s-card-icon" aria-hidden>
            <Lock size={18} />
          </span>
          <div>
            <h2 id="lock-title" className="s-card-title">
              Lock screen
            </h2>
            <p className="s-card-sub">Before your gift opens, visitors see a sealed envelope and a keypad.</p>
          </div>
        </div>

        <Field label="Passcode hint" htmlFor="lock-hint" hint="Shown under the dots to help them remember — without giving it away. Leave empty for no hint." count={`${(config.lock.hint ?? "").length}/80`}>
          <input
            id="lock-hint"
            className="s-input"
            value={config.lock.hint ?? ""}
            maxLength={80}
            placeholder="e.g. The day we met (day, then month)"
            onChange={(event) =>
              update((draft) => {
                draft.lock.hint = event.target.value;
              })
            }
          />
        </Field>

        <div className="s-info-box">
          <span className="s-info-icon" aria-hidden>
            <KeyRound size={17} />
          </span>
          <div>
            <strong>{hasPasscode ? "A passcode is active on this gift." : "No passcode yet."}</strong>
            <p>
              The passcode itself is set in the <em>Publish</em> step and is stored securely — never inside the gift file. A passcode can be 4–6 digits, or you can publish without one.
            </p>
          </div>
        </div>
      </section>

      <section className="s-card" aria-labelledby="replay-title">
        <div className="s-card-head">
          <span className="s-card-icon" aria-hidden>
            <RotateCcw size={18} />
          </span>
          <div>
            <h2 id="replay-title" className="s-card-title">
              Replay button
            </h2>
            <p className="s-card-sub">A small floating button at the end of the gift that returns to the lock screen.</p>
          </div>
        </div>
        <Field label="Button label" htmlFor="restart-label" hint="Keep it short so it fits on one pill." count={`${config.restart.length}/40`}>
          <input
            id="restart-label"
            className="s-input"
            value={config.restart}
            maxLength={40}
            placeholder="Go to the start"
            onChange={(event) =>
              update((draft) => {
                draft.restart = event.target.value;
              })
            }
          />
        </Field>
      </section>
    </div>
  );
}
