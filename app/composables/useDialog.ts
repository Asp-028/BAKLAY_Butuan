import type { Ref } from "vue";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keyboard support for a modal dialog: moves focus into it, keeps Tab inside
 * it, closes on Escape, and returns focus to where it was when it closes.
 */
export function useDialog(dialog: Ref<HTMLElement | null>, onClose: () => void) {
  let returnFocusTo: HTMLElement | null = null;

  const focusableItems = () =>
    Array.from(dialog.value?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter(
      (element) => element.getClientRects().length > 0,
    );

  function onKeydown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    const items = focusableItems();
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === dialog.value)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  onMounted(() => {
    returnFocusTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.addEventListener("keydown", onKeydown);
    nextTick(() => dialog.value?.focus({ preventScroll: true }));
  });

  onBeforeUnmount(() => {
    document.removeEventListener("keydown", onKeydown);
    returnFocusTo?.focus({ preventScroll: true });
  });
}
