import { useEffect, type RefObject } from "react";

/* Panels that reveal as they scroll into view, plus anything marked data-reveal. */
const targets = [
  ".pinup-title", ".pinup-study", ".studio-card", ".lesson-practice",
  ".learning-course-switch", ".chat-example-prompts",
  ".autograder-hero", ".autograder-panel", ".autograder-result",
  ".gr-head", ".gr-fr-card", ".gr-card", ".gr-goal",
  ".profile-page-header", ".profile-card",
  ".my-learning-bar-page:not(.my-learning-bar-page--embed) > header",
  ".my-learning-bar-page:not(.my-learning-bar-page--embed) > ul > li",
  "[data-reveal]",
].join(", ");

const STATE = "revealState";
const STAGGER_MS = 90;
const MAX_STAGGER = 5;

/**
 * Scroll motion in the manner of a Squarespace template: blocks fade up as they
 * enter, photographs unclip, headline lines rise, a photo drifts (parallax) and
 * the home header steps aside while reading down. Content is only ever hidden
 * after this runs, never by default, and reduced motion turns all of it off.
 * Elements that appear because of a click are never delayed.
 */
export default function WorkspaceAtmosphere({ content, route }: {
  content: RefObject<HTMLElement | null>;
  route: string;
}) {
  useEffect(() => {
    const root = content.current;
    const shell = root?.parentElement;
    if (!root || !shell) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches || typeof IntersectionObserver === "undefined") return;

    const seen = new WeakSet<Element>();
    const reveal = (element: HTMLElement, order = 0) => {
      element.style.setProperty("--reveal-delay", `${Math.min(order, MAX_STAGGER) * STAGGER_MS}ms`);
      element.dataset[STATE] = "in";
    };

    const observer = new IntersectionObserver(entries => {
      const entering = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      entering.forEach((entry, order) => {
        observer.unobserve(entry.target);
        reveal(entry.target as HTMLElement, order);
      });
    }, { threshold: 0, rootMargin: "0px 0px -8% 0px" });

    const fold = () => window.innerHeight * .92;
    const prepare = (nodes: Element[], onLoad: boolean) => {
      let loadOrder = 0;
      for (const node of nodes) {
        if (!(node instanceof HTMLElement) || seen.has(node)) continue;
        seen.add(node);
        if (node.contains(document.activeElement)) continue;
        const box = node.getBoundingClientRect();
        if (box.width === 0 && box.height === 0) continue;
        if (box.top < fold()) {
          // Already on screen: animate only on arrival at the page, never after a click.
          if (onLoad) {
            node.style.setProperty("--reveal-delay", `${Math.min(loadOrder++, MAX_STAGGER) * STAGGER_MS}ms`);
            node.dataset[STATE] = "load";
          }
          continue;
        }
        node.dataset[STATE] = "pending";
        observer.observe(node);
      }
    };
    const collect = (node: Element) => [...(node.matches(targets) ? [node] : []), ...node.querySelectorAll(targets)];
    prepare(collect(root), true);
    // A page that is still downloading arrives a moment later, and still counts as arrival.
    let arriving = root.querySelector("[data-page-loading]") !== null;

    const mutations = new MutationObserver(records => {
      const added: Element[] = [];
      for (const record of records) for (const node of record.addedNodes) {
        if (node instanceof Element) added.push(...collect(node));
      }
      if (added.length) prepare(added, arriving);
      if (!root.querySelector("[data-page-loading]")) arriving = false;
    });
    mutations.observe(root, { childList: true, subtree: true });

    // Keyboard users never land inside something still hidden.
    const onFocus = (event: FocusEvent) => {
      const pending = (event.target as Element | null)?.closest?.(`[data-reveal-state="pending"]`);
      if (pending instanceof HTMLElement) { observer.unobserve(pending); reveal(pending); }
    };
    document.addEventListener("focusin", onFocus);

    // Parallax photographs and the hide-on-scroll header.
    let frame = 0;
    let lastY = 0;
    const scrollY = () => Math.max(root.scrollTop, window.scrollY);
    const update = () => {
      frame = 0;
      const y = scrollY();
      if (Math.abs(y - lastY) > 6) {
        shell.dataset.scrollDir = y > lastY ? "down" : "up";
        lastY = y;
      }
      shell.dataset.scrolled = y > 80 ? "true" : "false";
      const height = window.innerHeight;
      for (const image of root.querySelectorAll<HTMLElement>("[data-parallax]")) {
        const box = (image.parentElement ?? image).getBoundingClientRect();
        if (box.bottom < -200 || box.top > height + 200) continue;
        const speed = Number(image.dataset.parallax) || .12;
        const offset = (box.top + box.height / 2 - height / 2) * -speed;
        image.style.setProperty("--parallax", `${offset.toFixed(1)}px`);
      }
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    root.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    // If the visitor switches to reduced motion mid-visit, show everything at once.
    const preferenceChanged = () => {
      if (!reduced.matches) return;
      for (const element of root.querySelectorAll<HTMLElement>("[data-reveal-state]")) element.dataset[STATE] = "in";
    };
    reduced.addEventListener("change", preferenceChanged);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      mutations.disconnect();
      document.removeEventListener("focusin", onFocus);
      root.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      reduced.removeEventListener("change", preferenceChanged);
      delete shell.dataset.scrollDir;
      delete shell.dataset.scrolled;
    };
  }, [content, route]);

  return null;
}
