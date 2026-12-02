import { useEffect, useId, useRef, useState } from "react";
import { useLocation } from "react-router";
import { SESSION_STATUS, useSession } from "@/modules/auth";
import type { NullableRef } from "@/types";
import { CUSTOMER_NAVIGATION_MENU } from "../constants/CustomerNavigationMenu.constants";
import type { CustomerNavigationMenuViewModel } from "../models/CustomerNavigationMenu.model";

/** Owns the mobile menu scope, keyboard containment and focus restoration. */
export const useCustomerNavigationMenuViewModel =
  (): CustomerNavigationMenuViewModel => {
    const location = useLocation();
    const session = useSession();
    const menuId = useId();
    const scope = JSON.stringify([
      location.key,
      session.status,
      session.status === SESSION_STATUS.SIGNED_IN ? session.userId : null,
      session.status === SESSION_STATUS.SIGNED_IN ? session.role : null,
    ]);
    const [openScope, setOpenScope] = useState<NullableRef<string>>(null);
    const isOpen = openScope === scope;
    const triggerReference = useRef<NullableRef<HTMLButtonElement>>(null);
    const closeReference = useRef<NullableRef<HTMLButtonElement>>(null);
    const panelReference = useRef<NullableRef<HTMLDivElement>>(null);
    const closeMenu = (): void => setOpenScope(null);
    useEffect(() => {
      if (!isOpen) return;
      const trigger = triggerReference.current;
      const panel = panelReference.current;
      const handleKeyboard = (event: KeyboardEvent): void => {
        if (event.key !== CUSTOMER_NAVIGATION_MENU.TAB) return;
        const controls = panel?.querySelectorAll<HTMLElement>(
          CUSTOMER_NAVIGATION_MENU.FOCUSABLE_SELECTOR,
        );
        const first = controls?.[0];
        const last = controls?.[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      };
      closeReference.current?.focus();
      panel?.addEventListener(CUSTOMER_NAVIGATION_MENU.EVENT, handleKeyboard);
      return (): void => {
        panel?.removeEventListener(
          CUSTOMER_NAVIGATION_MENU.EVENT,
          handleKeyboard,
        );
        setOpenScope(null);
        trigger?.focus();
      };
    }, [isOpen]);
    return {
      isOpen,
      menuId,
      triggerReference,
      closeReference,
      panelReference,
      closeMenu,
      openMenu: (): void => setOpenScope(scope),
    };
  };
