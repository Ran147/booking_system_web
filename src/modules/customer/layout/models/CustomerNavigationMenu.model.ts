import type { ReactNode, RefObject } from "react";
import type { NullableRef } from "@/types";

/** Shared accessible mobile container; callers own destinations and session actions. */
export interface CustomerNavigationMenuProps {
  readonly children: (closeMenu: () => void) => ReactNode;
}

export interface CustomerNavigationMenuViewModel {
  readonly isOpen: boolean;
  readonly menuId: string;
  readonly closeMenu: () => void;
  readonly openMenu: () => void;
  readonly triggerReference: RefObject<NullableRef<HTMLButtonElement>>;
  readonly closeReference: RefObject<NullableRef<HTMLButtonElement>>;
  readonly panelReference: RefObject<NullableRef<HTMLDivElement>>;
}
