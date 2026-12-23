"use client";
import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  AlertTriangle,
  CalendarClock,
  Check,
  Code2,
  Copy,
  Download,
  EyeOff,
  Globe,
  KeyRound,
  Link2,
  Loader2,
  Lock,
  QrCode,
  Send,
  Share2,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import type { GiftConfig } from "@/lib/config";
import { fromLocalInput, toLocalInput } from "@/lib/datetime";
import { getDb } from "@/lib/supabase";
import { photoPaths } from "@/lib/studio-data";
import { Field, Modal } from "../ui";
import type { EditorToast } from "../Editor";

type GiftInfo = {
  id: string;
  slug: string;
  owner: string;
  published: boolean;
  expires_at: string | null;
};

type PublishInfo = { length: number; hasPasscode: boolean; expiresAt: string | null };

type Props = {
  gift: GiftInfo;
  config: GiftConfig;
  hasPasscode: boolean;
  saveNow: () => Promise<boolean>;
  stopAutosave: () => void;
  onPublished: (info: PublishInfo) => void;
  onUnpublished: () => void;
  onUnpublish: () => Promise<void>;
  toast: EditorToast;
};

const QR_COLORS = { dark: "#2b0a12", light: "#fffdf8" };

export default function PublishPanel({
  gift,
  config,
  hasPasscode,
  saveNow,
  stopAutosave,
  onPublished,
  onUnpublished,
  onUnpublish,
  toast,
}: Props) {
  const [code, setCode] = useState("");
  const [removeCode, setRemoveCode] = useState(false);
  const [expires, setExpires] = useState(() => toLocalInput(gift.expires_at));
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState("");
  const [unpublishing, setUnpublishing] = useState(false);
  const [qrPng, setQrPng] = useState("");
  const [qrSvg, setQrSvg] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const origin = useMemo(() => (typeof window === "undefined" ? "" : location.origin), []);
  const url = `${origin}/g/${gift.slug}`;
  const embedSnippet = `<iframe src="${origin}/embed/${gift.slug}" width="100%" height="720" style="border:0;border-radius:24px;max-width:100%" title="A gift for you" loading="lazy" allow="autoplay; encrypted-media; fullscreen"></iframe>`;

  const willKeep = hasPasscode && code.length === 0 && !removeCode;
  const willRemove = hasPasscode && code.length === 0 && removeCode;
  const willSetNew = code.length > 0;

  // Generate QR codes whenever the published link is available.
  useEffect(() => {
    if (!gift.published || !url) {
      setQrPng("");
      setQrSvg("");
      return;
    }
    let active = true;
    const options = { margin: 2, color: QR_COLORS, errorCorrectionLevel: "M" as const };
    Promise.all([
      QRCode.toDataURL(url, { ...options, width: 560 }),
      QRCode.toString(url, { ...options, type: "svg" }),
    ])
      .then(([png, svg]) => {
        if (!active) return;
        setQrPng(png);
        setQrSvg(svg);
      })
      .catch(() => {
        if (active) {
          setQrPng("");
          setQrSvg("");
        }
      });
    return () => {
      active = false;
    };
  }, [gift.published, url]);

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast(`${label} copied`);
    } catch {
      toast("Couldn’t copy automatically — select the text and copy it.", "error");
    }
  }

  async function share() {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "A gift for you", text: "I made something for you.", url });
        return;
      } catch {
        return; // the visitor closed the share sheet
      }
    }
    await copy(url, "Link");
  }

  function downloadSvg() {
    if (!qrSvg) return;
    const blob = new Blob([qrSvg], { type: "image/svg+xml" });
    const href = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = `love-gift-${gift.slug}.svg`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }

  async function publish() {
    if (publishing) return;
    setPublishError("");
    if (code.length > 0 && !/^\d{4,6}$/.test(code)) {
      setPublishError("A passcode needs to be 4–6 digits — or leave it empty to keep things as they are.");
      return;
    }
    let expiresIso: string | null = null;
    if (expires) {
      expiresIso = fromLocalInput(expires);
      if (!expiresIso) {
        setPublishError("That expiry date doesn’t look right. Pick a date or clear it.");
        return;
      }
    }
    setPublishing(true);
    try {
      stopAutosave();
      const saved = await saveNow();
      if (!saved) {
        setPublishError("We couldn’t save your latest changes. Check your connection and try again.");
        return;
      }
      const db = getDb();
      const { data: sessionData } = await db.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        setPublishError("Your sign-in expired. Sign out and sign back in, then publish again.");
        return;
      }
      const keepCode = willKeep;
      const response = await fetch("/api/publish", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: gift.id, code: keepCode ? "" : code, expires: expiresIso, keepCode }),
      });
      if (!response.ok) {
        setPublishError(
          response.status === 400
            ? "We couldn’t publish that. Check your passcode and try again."
            : "We couldn’t publish right now. Please try again in a moment.",
        );
        return;
      }
      const result = (await response.json().catch(() => ({}))) as { hasPasscode?: boolean };
      const nextHas = typeof result.hasPasscode === "boolean" ? result.hasPasscode : keepCode || Boolean(code);
      const nextLength = keepCode ? config.lock.length : code.length;
      onPublished({ length: nextLength, hasPasscode: nextHas, expiresAt: expiresIso });
      setCode("");
      setRemoveCode(false);
      toast(gift.published ? "Live gift updated." : "Your gift is live — share it with your favourite person.");
    } catch {
      setPublishError("We couldn’t reach the server. Check your connection and try again.");
    } finally {
      setPublishing(false);
    }
  }

  async function handleUnpublish() {
    if (unpublishing) return;
    setUnpublishing(true);
    try {
      await onUnpublish();
    } finally {
      setUnpublishing(false);
    }
  }

  function closeDelete() {
    if (deleting) return;
    setDeleteOpen(false);
    setDeleteText("");
    setDeleteError("");
  }

  async function confirmDelete() {
    if (deleting || deleteText.trim() !== "DELETE") return;
    setDeleting(true);
    setDeleteError("");
    stopAutosave();
    try {
      const db = getDb();
      const paths = photoPaths(config, gift.owner);
      if (paths.length) {
        try {
          await db.storage.from("photos").remove(paths);
        } catch {
          /* best-effort: leftover files are harmless and stay private */
        }
      }
      const { error } = await db.from("gifts").delete().eq("id", gift.id).eq("owner", gift.owner);
      if (error) throw error;
      location.reload();
    } catch {
      setDeleting(false);
      setDeleteError("We couldn’t delete your gift. Check your connection and try again.");
    }
  }

  return (
    <div className="s-panel">
      <div className="s-panel-head">
        <div>
          <p className="s-eyebrow">Step 4 of 4</p>
          <h1 className="s-panel-title">Publish</h1>
          <p className="s-panel-sub">Decide how it opens, then share the link, a QR code or an embed.</p>
        </div>
        {gift.published && (
          <span className="s-live-badge">
            <span className="s-live-dot" aria-hidden /> Live
          </span>
        )}
      </div>

      <section className="s-card" aria-labelledby="passcode-title">
        <div className="s-card-head">
          <span className="s-card-icon" aria-hidden>
            <KeyRound size={18} />
          </span>
          <div>
            <h2 id="passcode-title" className="s-card-title">
              Passcode
            </h2>
            <p className="s-card-sub">The 4–6 digit code that opens your gift. It’s stored as a secure hash, never inside the gift itself.</p>
          </div>
        </div>

        <Field
          label={hasPasscode ? "New passcode" : "Passcode"}
          htmlFor="publish-code"
          hint={
            hasPasscode
              ? "Leave this empty to keep your current passcode. Typing a new one replaces it when you publish."
              : "Optional. Leave empty and anyone with the link can open the gift."
          }
          count={`${code.length}/6`}
        >
          <div className="s-input-icon">
            <Lock size={15} aria-hidden />
            <input
              id="publish-code"
              className="s-input s-input--code"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
              maxLength={6}
              placeholder={hasPasscode ? "••••••" : "4–6 digits"}
              value={code}
              onChange={(event) => {
                setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                setRemoveCode(false);
                if (publishError) setPublishError("");
              }}
            />
          </div>
        </Field>

        <div className={`s-state-line${willKeep ? " is-ok" : willRemove ? " is-warn" : ""}`}>
          {willKeep && (
            <>
              <ShieldCheck size={15} aria-hidden /> Your current passcode stays active.
            </>
          )}
          {willSetNew && (
            <>
              <ShieldCheck size={15} aria-hidden /> The new {code.length}-digit passcode will replace the old one on publish.
            </>
          )}
          {willRemove && (
            <>
              <AlertTriangle size={15} aria-hidden /> Your passcode will be removed when you publish.
            </>
          )}
          {!hasPasscode && !willSetNew && (
            <>
              <Globe size={15} aria-hidden /> No passcode — the gift opens for anyone who has the link.
            </>
          )}
        </div>

        {hasPasscode && !willSetNew && (
          <button
            type="button"
            className={`s-check${removeCode ? " is-checked" : ""}`}
            role="checkbox"
            aria-checked={removeCode}
            onClick={() => setRemoveCode((value) => !value)}
          >
            <span className="s-check-box" aria-hidden>
              {removeCode && <Check size={12} strokeWidth={3} />}
            </span>
            <span>
              <strong>Remove my current passcode</strong>
              <small>Anyone with the link will be able to open the gift.</small>
            </span>
          </button>
        )}
      </section>

      <section className="s-card" aria-labelledby="expiry-title">
        <div className="s-card-head">
          <span className="s-card-icon" aria-hidden>
            <CalendarClock size={18} />
          </span>
          <div>
            <h2 id="expiry-title" className="s-card-title">
              Expiry
            </h2>
            <p className="s-card-sub">Optional. After this moment the link stops working, as if you had unpublished it.</p>
          </div>
        </div>
        <Field label="Link expires" htmlFor="publish-expires" hint="Uses your device’s local time zone. Leave empty for a gift that never expires.">
          <div className="s-expiry-row">
            <input
              id="publish-expires"
              type="datetime-local"
              className="s-input"
              value={expires}
              onChange={(event) => {
                setExpires(event.target.value);
                if (publishError) setPublishError("");
              }}
            />
            {expires && (
              <button type="button" className="s-btn s-btn-ghost s-btn-sm" onClick={() => setExpires("")}>
                Clear
              </button>
            )}
          </div>
        </Field>
      </section>

      <section className="s-publish-box" aria-label="Publish">
        {publishError && (
          <p className="s-publish-error" role="alert">
            <AlertTriangle size={16} aria-hidden /> {publishError}
          </p>
        )}
        <button type="button" className="s-btn s-btn-primary s-btn-lg s-btn-wide" onClick={() => void publish()} disabled={publishing}>
          {publishing ? <Loader2 size={17} className="s-spin" aria-hidden /> : <Send size={17} aria-hidden />}
          {publishing ? "Publishing…" : gift.published ? "Update live gift" : "Publish gift"}
        </button>
        <p className="s-publish-note">
          {gift.published
            ? "Your gift is live. Publishing again saves and applies any changes you’ve made."
            : "This saves your latest changes and creates your private gift link. You can unpublish at any time."}
        </p>
      </section>

      {gift.published && (
        <section className="s-card s-card--share" aria-labelledby="share-title">
          <div className="s-card-head">
            <span className="s-card-icon s-card-icon--live" aria-hidden>
              <Share2 size={18} />
            </span>
            <div>
              <h2 id="share-title" className="s-card-title">
                Share your gift
              </h2>
              <p className="s-card-sub">Send the link, show the QR code or embed it on a website.</p>
            </div>
          </div>

          <div className="s-share-row">
            <div className="s-url-box" title={url}>
              <Link2 size={15} aria-hidden />
              <span>{url}</span>
            </div>
            <button type="button" className="s-btn s-btn-primary s-btn-sm" onClick={() => void copy(url, "Link")}>
              <Copy size={14} aria-hidden /> Copy link
            </button>
            <button type="button" className="s-btn s-btn-outline s-btn-sm" onClick={() => void share()}>
              <Share2 size={14} aria-hidden /> Share
            </button>
          </div>

          <div className="s-qr-block">
            <div className="s-qr-frame">
              {qrPng ? (
                <img src={qrPng} alt={`QR code that opens ${url}`} width={196} height={196} />
              ) : (
                <span className="s-qr-loading" role="status">
                  <Loader2 size={20} className="s-spin" aria-hidden /> Making QR code…
                </span>
              )}
            </div>
            <div className="s-qr-copy">
              <h3>
                <QrCode size={16} aria-hidden /> Scan to open
              </h3>
              <p>Print it, tuck it into a card, or show it from your phone. It points straight to your live gift link.</p>
              <div className="s-qr-actions">
                <a
                  className={`s-btn s-btn-outline s-btn-sm${qrPng ? "" : " is-disabled"}`}
                  href={qrPng || undefined}
                  download={`love-gift-${gift.slug}.png`}
                  aria-disabled={!qrPng}
                  onClick={(event) => {
                    if (!qrPng) event.preventDefault();
                  }}
                >
                  <Download size={14} aria-hidden /> PNG
                </a>
                <button type="button" className="s-btn s-btn-outline s-btn-sm" onClick={downloadSvg} disabled={!qrSvg}>
                  <Download size={14} aria-hidden /> SVG
                </button>
              </div>
              <p className="s-help">The QR code uses your live link, so if you unpublish the gift it stops working too.</p>
            </div>
          </div>

          <div className="s-embed">
            <div className="s-subhead">
              <h3>
                <Code2 size={16} aria-hidden /> Embed on a website
              </h3>
              <p>Paste this into a page where you want the gift to live. Visitors unlock it right inside the frame.</p>
            </div>
            <textarea
              className="s-textarea s-textarea--mono s-textarea--code"
              readOnly
              rows={4}
              value={embedSnippet}
              aria-label="Embed code"
              onFocus={(event) => event.currentTarget.select()}
            />
            <div className="s-embed-actions">
              <button type="button" className="s-btn s-btn-outline s-btn-sm" onClick={() => void copy(embedSnippet, "Embed code")}>
                <Copy size={14} aria-hidden /> Copy embed code
              </button>
              <a className="s-link" href={`/embed/${gift.slug}`} target="_blank" rel="noreferrer">
                Preview embed <span aria-hidden>↗</span>
              </a>
            </div>
          </div>

          <div className="s-share-foot">
            <div>
              <strong>Need to take it offline?</strong>
              <p>Unpublishing hides the link, QR code and embed until you publish again. Nothing is deleted.</p>
            </div>
            <button type="button" className="s-btn s-btn-outline s-btn-sm" onClick={() => void handleUnpublish()} disabled={unpublishing}>
              {unpublishing ? <Loader2 size={14} className="s-spin" aria-hidden /> : <EyeOff size={14} aria-hidden />}
              {unpublishing ? "Unpublishing…" : "Unpublish"}
            </button>
          </div>
        </section>
      )}

      <section className="s-card s-card--danger" aria-labelledby="danger-title">
        <div className="s-card-head">
          <span className="s-card-icon s-card-icon--danger" aria-hidden>
            <Trash2 size={18} />
          </span>
          <div>
            <h2 id="danger-title" className="s-card-title">
              Delete gift
            </h2>
            <p className="s-card-sub">Permanently remove this gift, its photos and its link. This can’t be undone.</p>
          </div>
          <button type="button" className="s-btn s-btn-danger-outline s-btn-sm s-danger-btn" onClick={() => setDeleteOpen(true)}>
            <Trash2 size={14} aria-hidden /> Delete…
          </button>
        </div>
      </section>

      {deleteOpen && (
        <Modal
          title="Delete this gift?"
          subtitle="Your gift, its uploaded photos and its link will be permanently removed. This can’t be undone."
          onClose={closeDelete}
          labelledBy="delete-title"
        >
          <div className="s-modal-body">
            <Field label="Type DELETE to confirm" htmlFor="delete-confirm">
              <input
                id="delete-confirm"
                className="s-input"
                value={deleteText}
                onChange={(event) => setDeleteText(event.target.value)}
                autoComplete="off"
                spellCheck={false}
                placeholder="DELETE"
                aria-invalid={Boolean(deleteError)}
              />
            </Field>
            {deleteError && (
              <p className="s-inline-error" role="alert">
                {deleteError}
              </p>
            )}
            <div className="s-modal-foot">
              <button type="button" className="s-btn s-btn-ghost" onClick={closeDelete} disabled={deleting}>
                Cancel
              </button>
              <button
                type="button"
                className="s-btn s-btn-danger"
                onClick={() => void confirmDelete()}
                disabled={deleteText.trim() !== "DELETE" || deleting}
              >
                {deleting ? <Loader2 size={15} className="s-spin" aria-hidden /> : <Trash2 size={15} aria-hidden />}
                {deleting ? "Deleting…" : "Delete gift forever"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
