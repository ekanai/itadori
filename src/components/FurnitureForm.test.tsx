import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DEFAULT_FURNITURE, FURNITURE_PRESETS } from "../domain/constants";
import { FurnitureForm } from "./FurnitureForm";

const noop = () => {};

describe("FurnitureForm（見本エリアと基本の形のUI分離）", () => {
  const [monitor] = FURNITURE_PRESETS;

  it("上段見本エリアは aria-pressed を持たず、下段「基本の形」のみ aria-pressed を持つ", () => {
    const html = renderToStaticMarkup(
      createElement(FurnitureForm, {
        f: { ...monitor.furniture },
        basePresetId: monitor.id,
        change: noop,
      }),
    );

    const presetSection = html.match(
      /<fieldset class="preset-box">[\s\S]*?<\/fieldset>/,
    )?.[0];
    const shapeSection = html.match(
      /<fieldset class="shape-group">[\s\S]*?<\/fieldset>/,
    )?.[0];

    expect(presetSection).toBeDefined();
    expect(shapeSection).toBeDefined();

    // 上段（見本）：aria-pressed 不在、type="button" 明示、形予告の副表記あり
    expect(presetSection).toContain("まずは見本から試す（1タップ入力）");
    expect(presetSection).not.toContain("aria-pressed");
    expect(presetSection).toContain('type="button"');
    expect(presetSection).toContain("コの字ラック・幅600");
    expect(presetSection).toContain("オープンシェルフ・幅600");
    expect(presetSection).toContain("オープンシェルフ・幅700");
    expect(presetSection).toContain("preset-chip-applied");
    expect(presetSection).toContain("「モニター台」の見本を適用中");
    expect(presetSection).toContain('role="status"');
    expect(presetSection).not.toContain("style=");

    // 下段（基本の形）：legend あり、コの字ラックのみ aria-pressed="true"
    expect(shapeSection).toContain("<legend>基本の形</legend>");
    expect(shapeSection).toContain(
      'type="button" aria-pressed="true">コの字ラック</button>',
    );
    expect(shapeSection).toContain(
      'type="button" aria-pressed="false">オープンシェルフ</button>',
    );
  });

  it("モニター台読込後にオープンシェルフへ変更すると「ベースに調整中」と「見本に戻す」を表示する", () => {
    const html = renderToStaticMarkup(
      createElement(FurnitureForm, {
        f: { ...monitor.furniture, templateId: "open-shelf" },
        basePresetId: monitor.id,
        change: noop,
      }),
    );

    expect(html).toContain("「モニター台」をベースに調整中");
    expect(html).toContain("見本に戻す");
    expect(html).not.toContain("preset-chip-applied");
    expect(html).toContain(
      'type="button" aria-pressed="true">オープンシェルフ</button>',
    );
    expect(html).toContain(
      'type="button" aria-pressed="false">コの字ラック</button>',
    );
  });

  it("未適用状態では role=\"status\" は常時マウントしつつ中身は空にする", () => {
    const html = renderToStaticMarkup(
      createElement(FurnitureForm, {
        f: DEFAULT_FURNITURE,
        basePresetId: null,
        change: noop,
      }),
    );

    expect(html).toContain('<p class="preset-status" role="status"></p>');
    expect(html).not.toContain("見本を適用中");
    expect(html).not.toContain("ベースに調整中");
    expect(html).not.toContain("見本に戻す");
  });
});
