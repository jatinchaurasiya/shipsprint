import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  clampNumericInput,
  generatePageId,
  mergePageLists,
  upsertPage,
} from "@/lib/editor";
import type { SitePage } from "@/types/database";

/**
 * M2 regression guard — editor data loss, synthetic pages, and perf.
 *
 * The audit found: a save race that marked newer edits clean, unguarded
 * in-app navigation, fabricated default pages being persisted, colliding page
 * ids, a subscriber refetch loop, a full preview re-render per keystroke,
 * stale create-dialog state, and unclamped rating inputs.
 */

const ROOT = process.cwd();
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");

const page = (overrides: Partial<SitePage> & { id: string }): SitePage => ({
  slug: overrides.id,
  title: overrides.id,
  page_type: "custom",
  is_system: false,
  is_published: true,
  content_markdown: "",
  updated_at: "2026-01-01T00:00:00.000Z",
  ...overrides,
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("M2c — page ids cannot collide", () => {
  it("generates different ids in the same millisecond", () => {
    vi.spyOn(Date, "now").mockReturnValue(1_700_000_000_000);
    expect(generatePageId("page")).not.toBe(generatePageId("page"));
  });

  it("never returns an id that already exists", () => {
    const existing = ["page-fixed"];
    vi.spyOn(Date, "now").mockReturnValue(1_700_000_000_000);
    const id = generatePageId("page", existing);
    expect(existing).not.toContain(id);
  });

  it("keeps the prefix meaningful", () => {
    expect(generatePageId("blog")).toMatch(/^blog-/);
  });
});

describe("M2b — synthetic defaults are never persisted", () => {
  const defaults = [
    page({ id: "page-home", slug: "", page_type: "home", is_system: true }),
    page({ id: "page-privacy", slug: "privacy", page_type: "privacy", is_system: true }),
  ];

  it("merges a saved override onto its default by id", () => {
    const saved = [page({ id: "page-privacy", slug: "privacy", content_markdown: "edited" })];
    const merged = mergePageLists(defaults, saved);
    expect(merged).toHaveLength(2);
    expect(merged[1]?.content_markdown).toBe("edited");
  });

  it("merges a saved system page onto its default by slug", () => {
    const saved = [page({ id: "legacy-privacy", slug: "privacy", is_system: true })];
    const merged = mergePageLists(defaults, saved);
    expect(merged).toHaveLength(2);
    expect(merged[1]?.id).toBe("legacy-privacy");
  });

  it("appends custom pages", () => {
    const saved = [page({ id: "page-press", slug: "press" })];
    expect(mergePageLists(defaults, saved)).toHaveLength(3);
  });

  it("upserts without duplicating or touching the defaults", () => {
    const saved = [page({ id: "page-press", title: "Press" })];
    const first = saved[0]!;
    const updated = upsertPage(saved, { ...first, title: "Press Kit" });
    expect(updated).toHaveLength(1);
    expect(updated[0]?.title).toBe("Press Kit");
    expect(upsertPage(updated, page({ id: "page-changelog" }))).toHaveLength(2);
  });

  it("the editor no longer persists the fabricated display list", () => {
    const panel = read("components/editor/editor-panel.tsx");
    expect(panel).not.toMatch(/prev\.pages && prev\.pages\.length > 0 \? prev\.pages : appPages/);
    expect(panel).toMatch(/mergePageLists\(defaultPages, savedPages\)/);
    expect(panel).toMatch(/upsertPage\(prev\.pages \?\? \[\], updatedPage\)/);
  });

  it("the editor no longer builds ids from a bare timestamp", () => {
    const panel = read("components/editor/editor-panel.tsx");
    expect(panel).not.toMatch(/id: `page-\$\{Date\.now\(\)\}`/);
    expect(panel).not.toMatch(/id: `blog-\$\{Date\.now\(\)\}`/);
    expect(panel).toMatch(/generatePageId\("page"/);
    expect(panel).toMatch(/generatePageId\("blog"/);
  });
});

describe("M2a — save race and navigation guards", () => {
  const view = read("components/editor/editor-view.tsx");

  it("only clears dirty when nothing changed during the request", () => {
    expect(view).toMatch(/const snapshot = content;/);
    expect(view).toMatch(/if \(contentRef\.current === snapshot\) \{/);
    expect(view).toMatch(/setIsDirty\(false\)/);
  });

  it("guards the logo link and browser back/forward", () => {
    expect(view).toMatch(/onClickCapture=\{handleGuardedNav\}/);
    expect(view).toMatch(/addEventListener\("popstate", onPopState\)/);
    expect(view).toMatch(/window\.history\.pushState/);
  });

  it("validates with the shared schema before sending", () => {
    expect(view).toMatch(/siteContentSchema\.safeParse\(snapshot\)/);
    expect(view).toMatch(/MAX_CONTENT_BYTES/);
  });
});

describe("M2d — no subscriber refetch loop", () => {
  const dialog = read("components/editor/subscribers-dialog.tsx");
  const panel = read("components/editor/editor-panel.tsx");

  it("does not depend on the callback prop in the fetch effect", () => {
    expect(dialog).toMatch(/\}, \[isOpen, siteId\]\);/);
    expect(dialog).toMatch(/onCountChangeRef\.current/);
  });

  it("passes a stable setter from the parent", () => {
    expect(panel).toMatch(/onCountChange=\{setSubscribersCount\}/);
    expect(panel).not.toMatch(/onCountChange=\{\(count\) => setSubscribersCount\(count\)\}/);
  });
});

describe("M2e — preview work is deferred and memoized", () => {
  it("defers the preview content and memoizes the renderer", () => {
    expect(read("components/editor/live-preview.tsx")).toMatch(/useDeferredValue\(content\)/);
    expect(read("components/renderer/site-renderer.tsx")).toMatch(
      /export const SiteRenderer = React\.memo\(/
    );
  });
});

describe("M2f — create dialog reopens clean", () => {
  const dialog = read("components/dashboard/create-site-dialog.tsx");

  it("resets every field and the error on close", () => {
    expect(dialog).toMatch(/const closeDialog = \(\) => \{/);
    expect(dialog).toMatch(/setName\(""\)/);
    expect(dialog).toMatch(/setSlug\(""\)/);
    expect(dialog).toMatch(/setIsSlugCustomized\(false\)/);
    expect(dialog).toMatch(/setError\(null\)/);
    expect(dialog).not.toMatch(/onClick=\{\(\) => setIsOpen\(false\)\}/);
  });
});

describe("M2g — inputs are bounded", () => {
  it("clamps ratings and allows clearing them", () => {
    expect(clampNumericInput("", 1, 5)).toBeUndefined();
    expect(clampNumericInput("9", 1, 5)).toBe(5);
    expect(clampNumericInput("0", 1, 5)).toBe(1);
    expect(clampNumericInput("-3", 0, 5)).toBe(0);
    expect(clampNumericInput("4.5", 0, 5)).toBe(4.5);
    expect(clampNumericInput("abc", 0, 5)).toBeUndefined();
  });

  it("adds maxLength to the editor and page-manager inputs", () => {
    expect(read("components/editor/editor-panel.tsx")).toMatch(/maxLength=\{500\}/);
    expect(read("components/editor/page-manager.tsx")).toMatch(/maxLength=\{65536\}/);
  });

  it("names the failing field in API validation errors", () => {
    expect(read("lib/validation.ts")).toMatch(/path \? `\$\{path\}: \$\{issue\.message\}`/);
  });
});
