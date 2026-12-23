// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterEach, expect, it } from "vitest";
import { applyPageBackground, PAGE_BACKGROUND_OPTIONS, readPageBackground, writePageBackground } from "./profileSettings";

afterEach(() => localStorage.clear());

it("marks the page with the chosen background, which the site's stylesheet then follows", () => {
  const css = readFileSync("src/SiteTheme.css", "utf8");
  for (const { id } of PAGE_BACKGROUND_OPTIONS) {
    applyPageBackground(id);
    expect(document.documentElement.dataset.pageBackground).toBe(id);
    if (id !== "default") expect(css).toContain(`[data-page-background="${id}"]`);
  }
});

it("shows each choice in the same colours that it applies", () => {
  const css = readFileSync("src/SiteTheme.css", "utf8");
  for (const { page, chat } of PAGE_BACKGROUND_OPTIONS) {
    expect(css).toContain(`--site-bg: ${page}`);
    expect(css).toContain(`--site-stone: ${chat}`);
  }
});

it("remembers the choice and falls back to the default", () => {
  writePageBackground("dark");
  expect(readPageBackground()).toBe("dark");
  localStorage.setItem("ai_tutor_profile_settings", "broken");
  expect(readPageBackground()).toBe("default");
});
