import { useLayoutEffect, useRef } from "react";

/**
 * Opens a <dialog> as soon as it is on the page. The browser then keeps the keyboard inside it,
 * blocks the page behind it, and returns focus to where it was afterwards.
 */
export function useModalDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", ""); // Test environment.
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => dialog.close?.();
  }, []);
  return ref;
}
