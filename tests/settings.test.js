import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SETTINGS, normalizeSettings } from "../src/lib/settings.js";

describe("normalizeSettings", () => {
  it("fills defaults", () => {
    const s = normalizeSettings({});
    assert.equal(s.enabled, DEFAULT_SETTINGS.enabled);
    assert.equal(s.mode, "ai-only");
    assert.equal(s.action, "blur");
  });

  it("clamps invalid enums", () => {
    const s = normalizeSettings({ mode: "nope", action: "explode" });
    assert.equal(s.mode, "ai-only");
    assert.equal(s.action, "blur");
  });

  it("accepts all-cr and hide", () => {
    const s = normalizeSettings({ mode: "all-cr", action: "hide" });
    assert.equal(s.mode, "all-cr");
    assert.equal(s.action, "hide");
  });
});
