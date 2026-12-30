import { useEffect } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const visible = (el: HTMLElement) => el.tabIndex >= 0 && el.getClientRects().length > 0;

/** The dialog on top, found by its shade. Later in the document means opened later, unless z-index says otherwise. */
const topDialog = (): HTMLElement | null => {
  const layers = [...document.querySelectorAll<HTMLElement>(".scrim")]
    .map((shade) => (shade.matches(".fixed") ? (shade.querySelector(FOCUSABLE) ? shade : (shade.nextElementSibling as HTMLElement | null)) : shade.closest<HTMLElement>(".fixed")))
    .filter((layer): layer is HTMLElement => !!layer && layer !== document.body);
  const depth = (el: HTMLElement) => parseInt(getComputedStyle(el).zIndex, 10) || 0;
  return layers.reduce<HTMLElement | null>((top, el) => (!top || depth(el) >= depth(top) ? el : top), null);
};

/**
 * One keyboard contract for every dialog and drawer in the app: Escape presses its
 * close button, and Tab stays inside it. Dialogs without a labelled close button
 * (for example a required choice) ignore Escape.
 */
export const useDialogKeys = () => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || (e.key !== "Escape" && e.key !== "Tab")) return;
      const dialog = topDialog();
      if (!dialog) return;

      if (e.key === "Escape") {
        dialog.querySelector<HTMLElement>('button[aria-label^="Close"]')?.click();
        return;
      }

      const stops = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(visible);
      if (!stops.length) return;
      const first = stops[0];
      const last = stops[stops.length - 1];
      const inside = dialog.contains(document.activeElement);
      if (e.shiftKey ? !inside || document.activeElement === first : !inside || document.activeElement === last) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
};
