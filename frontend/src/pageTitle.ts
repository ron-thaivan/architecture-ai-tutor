import type { MessageKey } from "./i18n/messages";

const PAGE_NAMES: Record<string, MessageKey> = {
  "/studio": "sidebar.studio",
  "/learning": "sidebar.learningMode",
  "/learning-bar": "sidebar.learningProgress",
  "/profile": "sidebar.profile",
};

/** The browser-tab name for an address. */
export function pageTitle(pathname: string, search: string, t: (key: MessageKey) => string): string {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/") return `AI Tutor · ${t("page.home")}`;
  const exercises = path === "/learning" && new URLSearchParams(search).get("course") === "architecture";
  return `${t(exercises ? "page.exercises" : PAGE_NAMES[path] ?? "page.notFound")} · AI Tutor`;
}
