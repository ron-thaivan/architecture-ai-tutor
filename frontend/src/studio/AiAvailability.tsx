import { useEffect, useRef, useState } from "react";
import { apiUrl } from "../apiBase";

export default function AiAvailability() {
  const [message, setMessage] = useState("Analysis, tutor answers and images use AI. Check whether it is ready before you start.");
  const [busy, setBusy] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  async function check() {
    if (active.current) return;
    const controller = new AbortController(); active.current = controller; setBusy(true);
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(apiUrl("/api/studio/availability"), { signal: controller.signal });
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (typeof data.configured !== "boolean") throw new Error();
      setMessage(data.configured
        ? "AI is set up on this site. There is a daily limit on requests and images."
        : "AI is not set up on this site yet, so analysis, tutor answers and images will not work.");
    } catch {
      setMessage("Could not reach the site's server. Check your connection, then try again.");
    } finally { clearTimeout(timer); active.current = null; setBusy(false); }
  }
  return <aside className="studio-ai-availability" aria-label="AI availability">
    <p aria-live="polite">{message}</p>
    <p className="studio-small">You can still use exercises, lessons, concept cards, checklists, and exports without AI.</p>
    <button type="button" disabled={busy} onClick={() => void check()}>{busy ? "Checking connection…" : "Check AI connection"}</button>
  </aside>;
}
