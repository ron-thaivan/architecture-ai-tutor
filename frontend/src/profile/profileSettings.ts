export type PageBackgroundId = "default" | "mint" | "dark" | "warm" | "white" | "black";

const STORAGE_KEY = "ai_tutor_profile_settings";

/** Page and grouped-item colors, shown as a preview. SiteTheme.css holds the full palette of each choice. */
const THEME: Record<PageBackgroundId, { page: string; chat: string }> = {
  default: { page: "#f6f3ec", chat: "#ece6da" },
  mint: { page: "#edf3ee", chat: "#dce8df" },
  dark: { page: "#38332e", chat: "#443e38" },
  warm: { page: "#f3e8d8", chat: "#e8d9c3" },
  white: { page: "#ffffff", chat: "#f3f1ed" },
  black: { page: "#131110", chat: "#22201e" },
};

const LABELS: Record<PageBackgroundId, string> = {
  default: "Default",
  mint: "Mint",
  dark: "Dark",
  warm: "Warm",
  white: "White",
  black: "Black",
};

export const PAGE_BACKGROUND_OPTIONS: {
  id: PageBackgroundId;
  label: string;
  /** Two-color preview: page and grouped items */
  page: string;
  chat: string;
}[] = (Object.keys(THEME) as PageBackgroundId[]).map((id) => ({
  id,
  label: LABELS[id],
  page: THEME[id].page,
  chat: THEME[id].chat,
}));

export function applyPageBackground(id: PageBackgroundId): void {
  const root = document.documentElement;
  root.dataset.pageBackground = id;
  root.style.setProperty("--app-page-bg", (THEME[id] ?? THEME.default).page);
}

export function readPageBackground(): PageBackgroundId {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return "default";
    const j = JSON.parse(raw) as { pageBackground?: string };
    const id = j.pageBackground as PageBackgroundId | undefined;
    if (id && id in THEME) return id;
  } catch {
    /* ignore */
  }
  return "default";
}

export function writePageBackground(id: PageBackgroundId): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ pageBackground: id }));
  } catch {
    /* ignore */
  }
}
