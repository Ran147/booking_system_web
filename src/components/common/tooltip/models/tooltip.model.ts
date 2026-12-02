import type { ReactElement } from "react";
import type { TOOLTIP_SIDE } from "../constants/tooltip.constants";

export type TooltipSide = (typeof TOOLTIP_SIDE)[keyof typeof TOOLTIP_SIDE];

/**
 * Propiedades del átomo Tooltip: un texto corto que aparece al pasar el
 * cursor o al enfocar con el teclado el elemento que envuelve.
 * @property children - Elemento que dispara el tooltip; debe aceptar ref
 *   (por ejemplo, `Button` de `@/components/common`).
 * @property content - Texto ya traducido que se muestra.
 * @property side - Lado donde aparece; por defecto, arriba.
 */
export interface TooltipProps {
  readonly children: ReactElement;
  readonly content: string;
  readonly side?: TooltipSide;
}
