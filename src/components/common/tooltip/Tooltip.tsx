import { Tooltip as TooltipPrimitive } from "radix-ui";
import type { ReactElement } from "react";
import { TOOLTIP_SIDE, TOOLTIP_TIMING } from "./constants/tooltip.constants";
import type { TooltipProps } from "./models/tooltip.model";

// Opens on hover and on keyboard focus, closes with Escape, and links its text
// to the trigger with aria-describedby (Radix). Icon-only buttons still need
// their own accessible name (ariaLabel): the tooltip only describes them.
export const Tooltip = ({
  children,
  content,
  side = TOOLTIP_SIDE.TOP,
}: TooltipProps): ReactElement => (
  <TooltipPrimitive.Provider delayDuration={TOOLTIP_TIMING.OPEN_DELAY_MS}>
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          className="z-50 max-w-xs rounded-md border border-border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-md"
          side={side}
          sideOffset={TOOLTIP_TIMING.SIDE_OFFSET_PX}
        >
          {content}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  </TooltipPrimitive.Provider>
);
