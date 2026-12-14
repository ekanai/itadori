/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import headers from "../public/_headers?raw";
import indexHtml from "../index.html?raw";
import { STORAGE_KEY } from "./state/persistence";

const sources = import.meta.glob<string>(["./**/*.{ts,tsx}", "!./**/*.test.ts", "!./**/*.test.tsx"], {
  query: "?raw",
  import: "default",
  eager: true,
});

/** main（v1.0 本番）と同一であるべき CSP。docs/02_design.md セクション7。 */
const EXPECTED_CSP =
  "default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self'; " +
  "img-src 'self' data: blob:; font-src 'self'; connect-src 'self' https://cloudflareinsights.com; " +
  "object-src 'none'; frame-ancestors 'none'; base-uri 'self';";

function anchors(html: string): string[] {
  return html.match(/<a\b[^>]*>/gi) ?? [];
}

function stubBrowser(hash = "") {
  const setItem = vi.fn();
  vi.stubGlobal("window", {
    location: { hash, pathname: "/", search: "", origin: "https://itadori.example" },
    history: { state: null, replaceState: vi.fn() },
    localStorage: { getItem: () => null, setItem },
  });
  return { setItem };
}

async function renderApp() {
  const { default: App } = await import("./App");
  return renderToStaticMarkup(createElement(App));
}

describe("外部リンク", () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.doUnmock("./domain/constants");
  });

  it("描画される外部リンクはすべて target=_blank と rel=noopener noreferrer を持つ", async () => {
    stubBrowser();
    const external = anchors(await renderApp()).filter((a) => /href="https?:/i.test(a));
    // 結果下（エラー時は非表示）とフッター。少なくともフッターに1つ。
    expect(external.length).toBeGreaterThanOrEqual(1);
    for (const a of external) {
      expect(a).toMatch(/\btarget="_blank"/);
      expect(a).toMatch(/\brel="noopener noreferrer"/);
    }
  });

  it("FEEDBACK_FORM_URL が空文字なら導線を描画しない", async () => {
    vi.doMock("./domain/constants", async (orig) => ({
      ...(await orig<typeof import("./domain/constants")>()),
      FEEDBACK_FORM_URL: "",
    }));
    stubBrowser();
    const html = await renderApp();
    expect(html).not.toContain("feedback-link");
    expect(anchors(html)).toEqual([]);
  });

  it("共有URLで開いても描画時に localStorage へ書き込まない", async () => {
    const { encodeShareHash } = await import("./state/shareUrl");
    const { initial } = await import("./state/persistence");
    const { setItem } = stubBrowser(encodeShareHash({ ...initial, mode: "custom" })!);
    const html = await renderApp();
    expect(html).toContain("共有された設計を閲覧中です");
    expect(setItem).not.toHaveBeenCalledWith(STORAGE_KEY, expect.anything());
  });

  it("ソース中の target=\"_blank\" はすべて rel=\"noopener noreferrer\" を伴い、iframe・innerHTML を使わない", () => {
    const files = Object.entries(sources);
    expect(files.length).toBeGreaterThan(10);
    for (const [file, text] of files) {
      for (const tag of text.match(/<a\b[^>]*>/g) ?? []) {
        if (/target=/.test(tag)) expect(tag, file).toMatch(/target="_blank"[^>]*rel="noopener noreferrer"|rel="noopener noreferrer"[^>]*target="_blank"/);
      }
      expect(text, file).not.toMatch(/<iframe|dangerouslySetInnerHTML|\.innerHTML\s*=|\beval\(/);
    }
  });
});

describe("public/_headers", () => {
  const lines = headers.split(/\r?\n/);

  it("CSP は main（v1.0）から無変更で、全パスに1行だけ適用される", () => {
    expect(lines[0]).toBe("/*");
    const csp = lines.filter((l) => /^\s+Content-Security-Policy:/.test(l));
    expect(csp).toHaveLength(1);
    expect(csp[0].trim()).toBe("Content-Security-Policy: " + EXPECTED_CSP);
  });

  it("フィードバックフォームのために CSP を緩めていない（frame-src・Google ドメインなし）", () => {
    expect(headers).not.toMatch(/frame-src|child-src|google|unsafe-inline|unsafe-eval/i);
  });

  it("その他のセキュリティヘッダーも維持している", () => {
    for (const h of [
      "X-Content-Type-Options: nosniff",
      "X-Frame-Options: DENY",
      "Referrer-Policy: strict-origin-when-cross-origin",
      "Permissions-Policy: camera=(), microphone=(), geolocation=()",
    ])
      expect(lines.map((l) => l.trim())).toContain(h);
  });
});

describe("index.html", () => {
  it("OGP 画像・Twitter カードを公開URLの絶対パスで指定し、インラインスクリプトを持たない", () => {
    expect(indexHtml).toContain('<meta property="og:image" content="https://itadori-5uu.pages.dev/ogp.png" />');
    expect(indexHtml).toMatch(/<meta name="twitter:card" content="summary_large_image"/);
    for (const script of indexHtml.match(/<script\b[^>]*>/g) ?? []) expect(script).toMatch(/\bsrc=/);
  });
});
