import { useEffect, useRef, type RefObject } from "react";
import type { NullableRef } from "@/types";
import { PUBLIC_SERVICE_DETAIL } from "../constants";

/** Scope focus management to this story without changing the shared Modal. */
export const usePublicServiceDialogFocus = (
  isOpen: boolean,
): RefObject<NullableRef<HTMLDivElement>> => {
  const contentReference = useRef<NullableRef<HTMLDivElement>>(null);
  useEffect(() => {
    if (!isOpen) return;
    const dialog = contentReference.current?.closest<HTMLElement>(
      PUBLIC_SERVICE_DETAIL.DIALOG_SELECTOR,
    );
    if (!dialog) return;
    const trigger =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const focusableElements = (): HTMLElement[] =>
      Array.from(
        dialog.querySelectorAll<HTMLElement>(
          PUBLIC_SERVICE_DETAIL.FOCUSABLE_SELECTOR,
        ),
      );
    const focusFirst = (): void => {
      focusableElements().at(0)?.focus();
    };
    const containFocus = (event: FocusEvent): void => {
      if (event.target instanceof Node && !dialog.contains(event.target))
        focusFirst();
    };
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== PUBLIC_SERVICE_DETAIL.KEYBOARD_TAB) return;
      const elements = focusableElements();
      const firstElement = elements.at(0);
      const lastElement = elements.at(-1);
      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement?.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement?.focus();
      }
    };
    focusFirst();
    document.addEventListener("focusin", containFocus);
    document.addEventListener("keydown", handleKeyDown, true);
    return (): void => {
      document.removeEventListener("focusin", containFocus);
      document.removeEventListener("keydown", handleKeyDown, true);
      if (trigger?.isConnected) trigger.focus();
      else
        document
          .querySelector<HTMLElement>(
            PUBLIC_SERVICE_DETAIL.CATALOG_HEADING_SELECTOR,
          )
          ?.focus();
    };
  }, [isOpen]);
  return contentReference;
};
