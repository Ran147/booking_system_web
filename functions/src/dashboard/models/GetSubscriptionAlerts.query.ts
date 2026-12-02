import type { Nullable } from "../../shared/types/Nullable.js";

/**
 * @file Contratos de consulta para las alertas de suscripciones a punto de vencer (KAN-188).
 */

export type SubscriptionAlertKind = "expiring_soon" | "past_due";

export type SubscriptionAlertUrgencyFilter =
  "all" | "expiring_soon" | "past_due";

/**
 * @typedef {Object} GetSubscriptionAlertsPayload
 * @property {number} [offset] - Desplazamiento de registros para paginacion en servidor.
 * @property {number} [pageSize] - Tamano de pagina solicitado.
 * @property {SubscriptionAlertUrgencyFilter} [urgencyFilter] - Filtro opcional por urgencia.
 * @property {number} [windowDays] - Ventana de dias hacia adelante para vencimientos (default 7).
 */
export interface GetSubscriptionAlertsPayload {
  readonly offset?: number;
  readonly pageSize?: number;
  readonly urgencyFilter?: SubscriptionAlertUrgencyFilter;
  readonly windowDays?: number;
}

/**
 * @typedef {Object} SubscriptionAlertItem
 * @property {SubscriptionAlertKind} alertKind - Tipo de alerta (past_due o expiring_soon).
 * @property {string} businessId - Identificador del negocio.
 * @property {string} businessName - Nombre del negocio.
 * @property {Nullable<string>} currentPeriodEndsAt - Fecha ISO de fin de periodo (null en past_due).
 * @property {Nullable<number>} daysRemaining - Dias restantes hasta el vencimiento (null en past_due).
 * @property {number} monthlyRevenueAtRiskInCents - Ingreso mensual del plan en riesgo.
 * @property {string} planId - Identificador del plan.
 * @property {string} planName - Nombre comercial del plan.
 * @property {string} status - Estado canonico de la suscripcion.
 * @property {string} timeZone - Zona horaria IANA del negocio.
 */
export interface SubscriptionAlertItem {
  readonly alertKind: SubscriptionAlertKind;
  readonly businessId: string;
  readonly businessName: string;
  readonly currentPeriodEndsAt: Nullable<string>;
  readonly daysRemaining: Nullable<number>;
  readonly monthlyRevenueAtRiskInCents: number;
  readonly planId: string;
  readonly planName: string;
  readonly status: string;
  readonly timeZone: string;
}

/**
 * @typedef {Object} GetSubscriptionAlertsResponse
 * @property {string} currency - Moneda de plataforma.
 * @property {number} expiringSoonCount - Total global de suscripciones por vencer.
 * @property {boolean} hasMore - Indica si existen paginas adicionales.
 * @property {SubscriptionAlertItem[]} items - Alertas de la pagina solicitada.
 * @property {Nullable<number>} nextOffset - Siguiente offset si hasMore es verdadero.
 * @property {number} pastDueCount - Total global de suscripciones con pago vencido.
 * @property {number} revenueAtRiskInCents - Ingresos mensuales acumulados en riesgo.
 * @property {number} totalCount - Total de alertas que cumplen el filtro actual.
 */
export interface GetSubscriptionAlertsResponse {
  readonly currency: string;
  readonly expiringSoonCount: number;
  readonly hasMore: boolean;
  readonly items: readonly SubscriptionAlertItem[];
  readonly nextOffset: Nullable<number>;
  readonly pastDueCount: number;
  readonly revenueAtRiskInCents: number;
  readonly totalCount: number;
}
