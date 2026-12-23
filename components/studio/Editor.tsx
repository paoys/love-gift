"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  AlertTriangle,
  BookHeart,
  Check,
  Heart,
  LayoutTemplate,
  Loader2,
  LockKeyhole,
  LogOut,
  Palette,
  RefreshCw,
  Send,
  Smartphone,
  X,
} from "lucide-react";
import type { GiftConfig } from "@/lib/config";
import { GiftConfig as GiftConfigSchema, serializeConfig } from "@/lib/config";
import { getDb } from "@/lib/supabase";
import { refreshSignedUrls } from "@/lib/studio-data";
import { blankConfig, isBlankGift } from "@/lib/templates";
import PhonePreview from "./PhonePreview";
import DesignPanel from "./panels/DesignPanel";
import LockPanel from "./panels/LockPanel";
import StoryPanel from "./panels/StoryPanel";
import PublishPanel from "./panels/PublishPanel";
import TemplatePicker from "./TemplatePicker";

export type EditorToast = (text: string, tone?: "ok" | "error") => void;

type GiftRow = {
  id: string;
  slug: string;
  owner: string;
  config: unknown;
  published: boolean;
  expires_at: string | null;
};

type StepId = "design" | "lock" | "story" | "publish";

const STEPS: { id: StepId; label: string; sub: string; icon: typeof Palette }[] = [
  { id: "design", label: "Design", sub: "Colours, fonts & effect", icon: Palette },
  { id: "lock", label: "Lock", sub: "Passcode hint & replay", icon: LockKeyhole },
  { id: "story", label: "Story", sub: "Sections, photos & words", icon: BookHeart },
  { id: "publish", label: "Publish", sub: "Share link, QR & embed", icon: Send },
];

type SaveState = "saved" | "saving" | "error";

export default function Editor({ user }: { user: User }) {
  const [gift, setGift] = useState<GiftRow | null>(null);
  const [config, setConfig] = useState<GiftConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [step, setStep] = useState<StepId>("design");
  const [hasPasscode, setHasPasscode] = useState(true);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: "ok" | "error"; id: number } | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const configRef = useRef<GiftConfig | null>(null);
  configRef.current = config;
  const giftIdRef = useRef("");
  const savedJsonRef = useRef("");
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const aliveRef = useRef(true);

  const showToast = useCallback<EditorToast>((text, tone = "ok") => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ text, tone, id: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), tone === "error" ? 5000 : 3200);
  }, []);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const stopAutosave = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = undefined;
  }, []);

  const saveNow = useCallback(async (): Promise<boolean> => {
    const id = giftIdRef.current;
    const current = configRef.current;
    if (!id || !current) return false;
    const json = serializeConfig(current);
    if (json === savedJsonRef.current) {
      setSaveState("saved");
      return true;
    }
    stopAutosave();
    setSaveState("saving");
    try {
      const { error } = await getDb()
        .from("gifts")
        .update({ config: JSON.parse(json) })
        .eq("id", id);
      if (error) throw error;
      savedJsonRef.current = json;
      if (aliveRef.current) setSaveState("saved");
      return true;
    } catch {
      if (aliveRef.current) setSaveState("error");
      return false;
    }
  }, [stopAutosave]);

  // Initial load: find (or create) the creator's gift and sign fresh photo URLs.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const db = getDb();
        const columns = "id, slug, owner, config, published, expires_at";
        let { data, error } = await db.from("gifts").select(columns).limit(1).maybeSingle();
        if (error) throw error;
        if (!data) {
          const inserted = await db
            .from("gifts")
            .insert({ config: blankConfig() })
            .select(columns)
            .single();
          if (inserted.error) throw inserted.error;
          data = inserted.data;
        }
        if (!data) throw new Error("No gift");
        const row = data as GiftRow;
        const parsed = GiftConfigSchema.safeParse(row.config);
        const base = parsed.success ? parsed.data : blankConfig();
        let withUrls = base;
        try {
          withUrls = await refreshSignedUrls(db, base, user.id);
        } catch {
          withUrls = base;
        }
        if (!active) return;
        giftIdRef.current = row.id;
        savedJsonRef.current = serializeConfig(base);
        setGift(row);
        setConfig(withUrls);
        setHasPasscode(base.lock.length > 0);
        setSaveState("saved");
        setLoading(false);
        // A brand-new gift opens the template chooser so it is never a blank page.
        if (isBlankGift(base)) setTemplatesOpen(true);
      } catch (err) {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : "Couldn’t open your studio.");
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user.id]);

  // Debounced autosave whenever the config changes.
  useEffect(() => {
    if (!config || !gift || !giftIdRef.current) return;
    const json = serializeConfig(config);
    if (json === savedJsonRef.current) return;
    setSaveState("saving");
    stopAutosave();
    timerRef.current = setTimeout(() => {
      void saveNow();
    }, 900);
    return stopAutosave;
  }, [config, gift, saveNow, stopAutosave]);

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (saveState !== "saving" && saveState !== "error") return;
    const warn = (event: BeforeUnloadEvent) => {
      const current = configRef.current;
      if (current && serializeConfig(current) !== savedJsonRef.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [saveState]);

  const update = useCallback((mutate: (draft: GiftConfig) => void) => {
    setConfig((current) => {
      if (!current) return current;
      const next = structuredClone(current);
      mutate(next);
      return next;
    });
  }, []);

  const applyTemplate = useCallback((next: GiftConfig) => {
    setConfig(next);
    setTemplatesOpen(false);
    showToast("Template applied — make it yours.");
  }, [showToast]);

  const publishKeep = useCallback((info: { length: number; hasPasscode: boolean; expiresAt: string | null }) => {
    setHasPasscode(info.hasPasscode);
    setConfig((current) => {
      if (!current || current.lock.length === info.length) return current;
      const next = { ...current, lock: { ...current.lock, length: info.length } };
      const json = serializeConfig(next);
      savedJsonRef.current = json;
      return next;
    });
    setGift((current) => (current ? { ...current, published: true, expires_at: info.expiresAt } : current));
  }, []);

  const unpublish = useCallback(async () => {
    const id = giftIdRef.current;
    if (!id) return;
    stopAutosave();
    const saved = await saveNow();
    if (!saved) {
      showToast("Couldn’t save your latest changes. Check your connection.", "error");
      return;
    }
    const { error } = await getDb().from("gifts").update({ published: false }).eq("id", id).eq("owner", user.id);
    if (error) {
      showToast("Couldn’t unpublish. Try again.", "error");
      return;
    }
    setGift((current) => (current ? { ...current, published: false } : current));
    showToast("Gift unpublished. Your link is private again.");
  }, [saveNow, showToast, stopAutosave, user.id]);

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    const current = configRef.current;
    if (current && serializeConfig(current) !== savedJsonRef.current) await saveNow();
    await getDb().auth.signOut().catch(() => undefined);
    setSigningOut(false);
  }

  if (loading) {
    return (
      <div className="s-splash" role="status">
        <div className="s-splash-mark">LG</div>
        <p>Unwrapping your studio…</p>
      </div>
    );
  }

  if (loadError || !config || !gift) {
    return (
      <div className="s-splash" role="alert">
        <div className="s-splash-mark">LG</div>
        <h1>We couldn’t open your studio</h1>
        <p>{loadError || "Something went wrong while loading your gift."}</p>
        <button type="button" className="s-btn s-btn-primary" onClick={() => location.reload()}>
          <RefreshCw size={15} aria-hidden /> Try again
        </button>
      </div>
    );
  }

  const activeStep = STEPS.find((item) => item.id === step)!;

  return (
    <div className="s-app">
      <header className="s-topbar">
        <div className="s-brand">
          <span className="s-brandmark" aria-hidden>
            <Heart size={15} fill="currentColor" strokeWidth={1.6} />
          </span>
          <span className="s-brand-text">
            <strong>Love Gift</strong>
            <small>Studio</small>
          </span>
        </div>

        <div className="s-topbar-mid">
          <div className={`s-save s-save--${saveState}`} role="status" aria-live="polite">
            {saveState === "saving" && (
              <>
                <Loader2 size={14} className="s-spin" aria-hidden /> Saving…
              </>
            )}
            {saveState === "saved" && (
              <>
                <Check size={14} aria-hidden /> All changes saved
              </>
            )}
            {saveState === "error" && (
              <>
                <AlertTriangle size={14} aria-hidden /> Couldn’t save
                <button type="button" className="s-save-retry" onClick={() => void saveNow()}>
                  Retry
                </button>
              </>
            )}
          </div>
        </div>

        <div className="s-topbar-actions">
          <span className="s-user" title={user.email ?? ""}>
            {user.email}
          </span>
          <button type="button" className="s-iconbtn s-topbar-preview" onClick={() => setPreviewOpen((value) => !value)} aria-label={previewOpen ? "Close preview" : "Open preview"}>
            {previewOpen ? <X size={18} aria-hidden /> : <Smartphone size={18} aria-hidden />}
          </button>
          <button type="button" className="s-btn s-btn-ghost s-btn-sm s-signout" onClick={() => void signOut()} disabled={signingOut}>
            {signingOut ? <Loader2 size={14} className="s-spin" aria-hidden /> : <LogOut size={14} aria-hidden />}
            <span>Sign out</span>
          </button>
        </div>
      </header>

      <div className="s-workspace">
        <nav className="s-rail" aria-label="Studio steps">
          <ol className="s-rail-list">
            {STEPS.map((item, index) => {
              const Icon = item.icon;
              const active = step === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`s-rail-btn${active ? " is-active" : ""}`}
                    aria-current={active ? "step" : undefined}
                    onClick={() => setStep(item.id)}
                  >
                    <span className="s-rail-num" aria-hidden>
                      {index + 1}
                    </span>
                    <span className="s-rail-icon" aria-hidden>
                      <Icon size={18} />
                    </span>
                    <span className="s-rail-label">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <button type="button" className="s-rail-btn s-rail-templates" onClick={() => setTemplatesOpen(true)}>
            <span className="s-rail-icon" aria-hidden>
              <LayoutTemplate size={18} />
            </span>
            <span className="s-rail-label">Templates</span>
          </button>
        </nav>

        <main className="s-editor" aria-label={`${activeStep.label} step`}>
          {step === "design" && <DesignPanel config={config} update={update} onOpenTemplates={() => setTemplatesOpen(true)} />}
          {step === "lock" && <LockPanel config={config} update={update} hasPasscode={hasPasscode} />}
          {step === "story" && <StoryPanel config={config} update={update} userId={user.id} toast={showToast} />}
          {step === "publish" && (
            <PublishPanel
              gift={gift}
              config={config}
              hasPasscode={hasPasscode}
              saveNow={saveNow}
              stopAutosave={stopAutosave}
              onPublished={publishKeep}
              onUnpublished={() => setGift((current) => (current ? { ...current, published: false } : current))}
              onUnpublish={unpublish}
              toast={showToast}
            />
          )}
        </main>

        <aside className={`s-preview${previewOpen ? " is-open" : ""}`} aria-label="Live preview">
          <button type="button" className="s-preview-close s-iconbtn" onClick={() => setPreviewOpen(false)} aria-label="Close preview">
            <X size={18} aria-hidden />
          </button>
          <PhonePreview config={config} />
          {gift.published && (
            <a className="s-preview-link" href={`/g/${gift.slug}`} target="_blank" rel="noreferrer">
              Open live gift <span aria-hidden>↗</span>
            </a>
          )}
        </aside>
      </div>

      {toast && (
        <div key={toast.id} className={`s-toast s-toast--${toast.tone}`} role={toast.tone === "error" ? "alert" : "status"}>
          {toast.tone === "ok" ? <Check size={15} aria-hidden /> : <AlertTriangle size={15} aria-hidden />}
          {toast.text}
        </div>
      )}

      {templatesOpen && <TemplatePicker config={config} onApply={applyTemplate} onClose={() => setTemplatesOpen(false)} />}
    </div>
  );
}
