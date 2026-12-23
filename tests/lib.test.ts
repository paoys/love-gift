import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_APPEARANCE, GiftConfig, publicAppearance, serializeConfig, stripSignedUrls, type GiftConfig as GiftConfigType } from "../lib/config";
import { auditTheme, contrastRatio, ensureContrast, formatRatio, suggestFix } from "../lib/contrast";
import { fromLocalInput, toLocalInput } from "../lib/datetime";
import { moveItem, movePhoto, moveSection, reorderSections, removeSection, insertSection, setPhotoCaption, updateSection } from "../lib/editor";
import { formatStats, summarizeFrames } from "../lib/perf";
import { outputSize } from "../lib/photo";
import { defaultSections, newId, normalizeConfig, sectionTitle } from "../lib/sections";
import { applyTemplate, blankConfig, getTemplates, isBlankGift } from "../lib/templates";
import { inAppBrowser, isInAppBrowser } from "../lib/ua";
import { PASSWORD_MAX, PASSWORD_MIN, authErrorMessage, canSubmit, isValidEmail, passwordError } from "../lib/auth";

const legacyConfig = {
  version: 1,
  theme: { deep: "#6e0f1f", cream: "#fbf3e4", accent: "#c8324a" },
  lock: { length: 4, hint: "The day we met" },
  restart: "Go to the start",
  sections: [
    { id: "h", type: "hero", headline: "Happy anniversary", hint: "Scroll", photos: [{ path: "u/1", caption: "us" }] },
    { id: "l", type: "letter", greeting: "My dearest,", paragraphs: ["One", "Two"], signoff: "Always yours" },
    { id: "s", type: "songs", title: "Our songs", subtitle: "Press play", tracks: [{ trackId: "4uLU6hMCjMI75M1A2tKUQC", title: "One" }] },
    { id: "f", type: "finale", line: "Here's to us." },
  ],
};

test("legacy version-1 gifts still parse and receive defaults", () => {
  const parsed = GiftConfig.parse(legacyConfig);
  assert.equal(parsed.fonts, "romantic");
  assert.equal(parsed.effect, "none");
  const [hero, letter, songs, finale] = parsed.sections;
  assert.equal(hero.type === "hero" && hero.layout, "polaroid");
  assert.equal(letter.type === "letter" && letter.layout, "paper");
  assert.equal(songs.type === "songs" && songs.layout, "grid");
  assert.equal(finale.type === "finale" && finale.layout, "hearts");
  assert.equal(parsed.lock.hint, "The day we met");
  // Round-trip through JSON keeps it valid.
  assert.equal(GiftConfig.safeParse(JSON.parse(JSON.stringify(parsed))).success, true);
});

test("appearance fields and new sections validate strictly", () => {
  const full = {
    ...legacyConfig,
    fonts: "editorial",
    effect: "petals",
    sections: [
      ...legacyConfig.sections,
      { id: "c", type: "countdown", title: "Until then", subtitle: "Soon", target: "2027-02-14T12:00:00.000Z", doneText: "Today!" },
    ],
  };
  const parsed = GiftConfig.parse(full);
  assert.equal(parsed.effect, "petals");
  assert.equal(parsed.sections.length, 5);

  const badTarget = structuredClone(full);
  badTarget.sections[4] = { ...badTarget.sections[4], target: "not a date" } as (typeof full.sections)[number];
  assert.equal(GiftConfig.safeParse(badTarget).success, false);

  assert.equal(GiftConfig.safeParse({ ...full, fonts: "comic" }).success, false);
  assert.equal(GiftConfig.safeParse({ ...full, effect: "confetti" }).success, false);
  assert.equal(GiftConfig.safeParse({ ...full, sections: [] }).success, false);
  assert.equal(GiftConfig.safeParse({ ...full, theme: { ...full.theme, deep: "red" } }).success, false);
  assert.equal(GiftConfig.safeParse({ ...full, lock: { length: 7 } }).success, false);
  assert.equal(GiftConfig.safeParse({ ...full, lock: { length: 0 } }).success, true);
});

test("templates are valid, distinct and preserve the passcode lock", () => {
  const templates = getTemplates();
  assert.ok(templates.length >= 5);
  assert.equal(new Set(templates.map((t) => t.id)).size, templates.length);
  for (const template of templates) {
    const parsed = GiftConfig.safeParse(template.config);
    assert.equal(parsed.success, true, `${template.id} should parse`);
    assert.equal(isBlankGift(template.config), false, `${template.id} should not be blank`);
    assert.ok(template.config.sections.some((s) => s.type === "hero"));
    assert.ok(template.config.sections.some((s) => s.type === "finale"));
    const ids = template.config.sections.map((s) => s.id);
    assert.equal(new Set(ids).size, ids.length, `${template.id} section ids are unique`);
  }
  const current: GiftConfigType = { ...blankConfig(), lock: { length: 6, hint: "ours" } };
  const applied = applyTemplate(current, templates[0].config);
  assert.deepEqual(applied.lock, { length: 6, hint: "ours" });
  assert.equal(applied.theme.deep, templates[0].config.theme.deep);
  // The template itself is not mutated and current sections are replaced.
  assert.notEqual(applied.sections, templates[0].config.sections);
  assert.equal(current.sections[0].type, "hero");
});

test("blank gifts are detected and reset keeps a valid single-section minimum", () => {
  const blank = blankConfig();
  assert.equal(isBlankGift(blank), true);
  assert.equal(GiftConfig.safeParse(blank).success, true);
  const changed: GiftConfigType = { ...blank, sections: blank.sections.slice(0, 2) };
  assert.equal(isBlankGift(changed), false);
  assert.equal(removeSection(blank, blank.sections[0].id).sections.length, blank.sections.length - 1);
  const single = { ...blank, sections: [blank.sections[0]] };
  assert.equal(removeSection(single, single.sections[0].id).sections.length, 1);
});

test("editor helpers are immutable and cover add, remove, reorder and photos", () => {
  const base = blankConfig();
  const original = JSON.stringify(base);

  const countdown = { id: "cd", type: "countdown" as const, title: "Soon", subtitle: "", target: "2027-01-01T00:00:00.000Z", doneText: "Now" };
  const added = insertSection(base, countdown);
  assert.equal(added.sections.length, 5);
  assert.equal(base.sections.length, 4);

  assert.deepEqual(
    removeSection(added, "cd").sections.map((s) => s.id),
    base.sections.map((s) => s.id),
  );

  assert.deepEqual(
    reorderSections(base, "finale", "hero").sections.map((s) => s.type),
    ["finale", "hero", "letter", "songs"],
  );
  // Unknown ids leave the config untouched.
  assert.equal(reorderSections(base, "nope", "hero"), base);
  assert.deepEqual(
    moveSection(base, "letter", -1).sections.map((s) => s.type),
    ["letter", "hero", "songs", "finale"],
  );
  assert.equal(moveSection(base, "hero", -1), base);

  const renamed = updateSection(base, "hero", "hero", (hero) => {
    hero.headline = "New headline";
  });
  assert.equal(renamed.sections[0].type === "hero" && renamed.sections[0].headline, "New headline");
  assert.equal(JSON.stringify(base), original);
  // Wrong section type is a no-op.
  assert.equal(updateSection(base, "hero", "letter", () => undefined), base);

  const withPhotos = updateSection(base, "hero", "hero", (hero) => {
    hero.photos = [
      { path: "u/a", src: "https://signed/a", caption: "A" },
      { path: "u/b", src: "https://signed/b", caption: "B" },
      { path: "u/c", src: "https://signed/c", caption: "C" },
    ];
  });
  const moved = movePhoto(withPhotos, "hero", 0, 2);
  const photos = moved.sections[0].type === "hero" ? moved.sections[0].photos : [];
  assert.deepEqual(
    photos.map((p) => p.caption),
    ["B", "C", "A"],
  );
  const captioned = setPhotoCaption(moved, "hero", 0, "x".repeat(60));
  assert.equal(captioned.sections[0].type === "hero" && captioned.sections[0].photos[0].caption.length, 40);
  assert.deepEqual(moveItem([1, 2, 3], 2, 0), [3, 1, 2]);
  assert.deepEqual(moveItem([1, 2, 3], 0, 9), [1, 2, 3]);
});

test("serializeConfig strips short-lived signed URLs but keeps paths and captions", () => {
  const config = updateSection(blankConfig(), "hero", "hero", (hero) => {
    hero.photos = [{ path: "user/abc", src: "https://example.test/sign?token=1", caption: "Us" }];
  }) as GiftConfigType;
  const json = serializeConfig(config);
  assert.ok(!json.includes("token=1"));
  const parsed = GiftConfig.parse(JSON.parse(json));
  const hero = parsed.sections[0];
  assert.equal(hero.type, "hero");
  if (hero.type === "hero") {
    assert.equal(hero.photos[0].src, undefined);
    assert.equal(hero.photos[0].path, "user/abc");
    assert.equal(hero.photos[0].caption, "Us");
  }
  // Original keeps its preview URL.
  const before = config.sections[0];
  assert.equal(before.type === "hero" && before.photos[0].src, "https://example.test/sign?token=1");
  const stripped = stripSignedUrls(config);
  const strippedHero = stripped.sections[0];
  assert.equal(strippedHero.type === "hero" && strippedHero.photos[0].src, undefined);
});

test("contrast helpers detect and repair unreadable palettes", () => {
  const good = { deep: "#6e0f1f", cream: "#fbf3e4", accent: "#c8324a" };
  assert.equal(auditTheme(good).every((c) => c.pass), true);
  assert.equal(contrastRatio("#000000", "#ffffff"), 21);
  assert.equal(contrastRatio("#ffffff", "#000000"), 21);
  assert.equal(formatRatio(4.5), "4.50:1");

  const bad = { deep: "#f4c9c9", cream: "#fbf3e4", accent: "#f0b6c0" };
  const audit = auditTheme(bad);
  assert.ok(audit.some((c) => !c.pass));
  const fixed = suggestFix(bad);
  assert.equal(auditTheme(fixed).every((c) => c.pass), true, JSON.stringify(auditTheme(fixed)));
  assert.equal(fixed.cream, bad.cream);
  // ensureContrast leaves passing colours untouched and reaches the target otherwise.
  assert.equal(ensureContrast("#6e0f1f", "#fbf3e4", 4.5), "#6e0f1f");
  const nudged = ensureContrast("#f0b6c0", "#fbf3e4", 4.5);
  assert.ok(contrastRatio(nudged, "#fbf3e4") >= 4.5);
  assert.match(nudged, /^#[0-9a-f]{6}$/);
});

test("publicAppearance exposes only theme, fonts and effect", () => {
  const config = GiftConfig.parse({ ...legacyConfig, fonts: "modern", effect: "hearts" });
  const appearance = publicAppearance(config);
  assert.deepEqual(Object.keys(appearance).sort(), ["effect", "fonts", "theme"]);
  assert.equal(appearance.fonts, "modern");
  assert.equal(appearance.effect, "hearts");
  assert.equal(appearance.theme.deep, legacyConfig.theme.deep);
  assert.equal(DEFAULT_APPEARANCE.fonts, "romantic");
});

test("normalizeConfig fills missing ids and helpers describe sections", () => {
  const sections = defaultSections();
  assert.deepEqual(
    sections.map((s) => s.type),
    ["hero", "letter", "songs", "finale"],
  );
  const fixed = normalizeConfig({ ...blankConfig(), sections: [{ ...sections[0], id: "" }] });
  assert.equal(fixed.sections[0].id, "hero-0");
  assert.match(newId("countdown"), /^countdown-[a-z0-9-]+$/);
  const blankGreeting = { ...sections[1], greeting: "  " } as (typeof sections)[number];
  assert.equal(sectionTitle(blankGreeting), "A letter");
  assert.equal(sectionTitle(sections[0]), "Our story starts here");
});

test("frame statistics summarise fps, p95, max and long frames", () => {
  const stats = summarizeFrames([10, 10, 10, 40, 0, Number.NaN, -5]);
  assert.equal(stats.frames, 4);
  assert.equal(stats.durationMs, 70);
  assert.equal(stats.max, 40);
  assert.equal(stats.p95, 40);
  assert.equal(stats.longFrames, 1);
  assert.ok(Math.abs(stats.fps - 1000 / 17.5) < 1e-9);
  const empty = summarizeFrames([]);
  assert.deepEqual(empty, { frames: 0, durationMs: 0, fps: 0, avg: 0, p95: 0, max: 0, longFrames: 0 });
  assert.equal(formatStats(empty), "Collecting frames…");
  assert.match(formatStats(stats), /fps/);
  // p95 of 20 evenly spaced frames picks the 19th value.
  const steady = summarizeFrames(Array.from({ length: 20 }, (_, i) => i + 1));
  assert.equal(steady.p95, 19);
});

test("in-app browser detection recognises common webviews", () => {
  assert.equal(inAppBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148 Instagram 300.0"), "Instagram");
  assert.equal(inAppBrowser("Mozilla/5.0 [FBAN/FBIOS;FBAV/400.0]"), "Facebook");
  assert.equal(inAppBrowser("Mozilla/5.0 (Linux; Android 14) WhatsApp/2.23"), "WhatsApp");
  assert.equal(inAppBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Version/17.0 Mobile/15E148 Safari/604.1"), null);
  assert.equal(isInAppBrowser("Mozilla/5.0 ... TikTok 30.0"), true);
  assert.equal(isInAppBrowser("Mozilla/5.0 Chrome/126.0 Safari/537.36"), false);
});

test("datetime helpers round-trip local input and reject invalid values", () => {
  const iso = "2027-02-14T12:00:00.000Z";
  const local = toLocalInput(iso);
  assert.match(local, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  assert.equal(fromLocalInput(local), iso);
  assert.equal(toLocalInput("not a date"), "");
  assert.equal(toLocalInput(null), "");
  assert.equal(fromLocalInput(""), null);
  assert.equal(toLocalInput("2027-05-01T09:30:00.000Z").length, 16);
});

test("photo output sizing keeps aspect ratio and caps the longest edge", () => {
  assert.deepEqual(outputSize(2400, 1200, 1200), { width: 1200, height: 600 });
  assert.deepEqual(outputSize(600, 300, 1200), { width: 600, height: 300 });
  assert.deepEqual(outputSize(1000, 2000, 1200), { width: 600, height: 1200 });
  assert.deepEqual(outputSize(0, -10), { width: 1, height: 1 });
});

test("email and password validation gate the sign-in form", () => {
  assert.equal(isValidEmail("someone@example.com"), true);
  assert.equal(isValidEmail("  someone@example.com  "), true);
  assert.equal(isValidEmail("not-an-email"), false);
  assert.equal(isValidEmail("a@b"), false);
  assert.equal(isValidEmail(""), false);

  assert.equal(PASSWORD_MIN, 8);
  assert.equal(passwordError("", "signin"), "Enter your password.");
  assert.equal(passwordError("x", "signin"), null);
  assert.equal(passwordError("short", "signup"), "Use at least 8 characters.");
  assert.equal(passwordError("12345678", "signup"), null);
  assert.equal(passwordError("x".repeat(PASSWORD_MAX), "signup"), null);
  assert.equal(passwordError("x".repeat(PASSWORD_MAX + 1), "signup"), "Use 72 characters or fewer.");

  assert.equal(canSubmit("someone@example.com", "secret", "signin"), true);
  assert.equal(canSubmit("someone@example.com", "secret", "signup"), false);
  assert.equal(canSubmit("someone@example.com", "long-enough", "signup"), true);
  assert.equal(canSubmit("bad-email", "long-enough", "signup"), false);
});

test("auth errors map to specific, friendly messages", () => {
  assert.match(authErrorMessage({ code: "invalid_credentials" }, "signin"), /don’t match/);
  assert.match(authErrorMessage({ message: "Invalid login credentials" }, "signin"), /don’t match/);
  assert.match(authErrorMessage({ code: "email_not_confirmed" }, "signin"), /Confirm your email/);
  assert.match(authErrorMessage({ code: "user_already_exists" }, "signup"), /already exists\. Sign in/);
  assert.match(authErrorMessage({ code: "weak_password" }, "signup"), /at least 8 characters/);
  assert.match(authErrorMessage({ code: "signup_disabled" }, "signup"), /disabled/);
  assert.match(authErrorMessage({ code: "email_address_invalid" }, "signup"), /doesn’t look right/);
  assert.match(authErrorMessage({ message: "over_email_send_rate_limit" }, "signin"), /Too many attempts/);
  assert.match(authErrorMessage({ message: "provider is not enabled" }, "google"), /Google sign-in isn’t available/);
  assert.match(authErrorMessage({}, "google"), /Couldn’t start Google sign-in/);
  assert.equal(authErrorMessage({}, "signin"), "Couldn’t sign you in. Try again.");
  assert.equal(authErrorMessage({}, "signup"), "Couldn’t create your account. Try again.");
  assert.equal(authErrorMessage(null, "signin"), "Couldn’t sign you in. Try again.");
});
