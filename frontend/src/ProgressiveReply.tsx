import { useEffect, useLayoutEffect, useState } from "react";
import MarkdownMessage, { type MarkdownMessageProps } from "./MarkdownMessage";

/** The conversation keeps the full answer while this bubble reveals it. */
export default function ProgressiveReply({
  children: text, onReveal, ...props
}: MarkdownMessageProps & { onReveal: () => void }) {
  const [length, setLength] = useState(() =>
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? text.length : 0
  );

  useEffect(() => {
    const preference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (preference?.matches) {
      setLength(text.length);
      return;
    }
    // Reveal short phrases at a steady pace, with a time cap on long answers.
    const duration = Math.max(1, Math.min(8000, text.length * 9));
    const start = performance.now();
    const timer = window.setInterval(() => {
      const target = Math.min(text.length, Math.ceil(text.length * (performance.now() - start) / duration));
      let end = target;
      while (end < text.length && end < target + 12 && !/\s/u.test(text[end])) end++;
      setLength(end);
      if (end >= text.length) window.clearInterval(timer);
    }, 45);
    const finish = () => {
      if (preference?.matches) {
        window.clearInterval(timer);
        setLength(text.length);
      }
    };
    preference?.addEventListener("change", finish);
    return () => {
      window.clearInterval(timer);
      preference?.removeEventListener("change", finish);
    };
  }, [text]);

  useLayoutEffect(onReveal, [length, onReveal]);
  return <MarkdownMessage {...props}>{text.slice(0, length)}</MarkdownMessage>;
}
