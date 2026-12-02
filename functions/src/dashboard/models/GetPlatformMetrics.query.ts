import type { Nullable } from "../../shared/types/Nullable.js";

/**
 * @file Contratos de consulta para las metricas globales de la plataforma (KAN-187).
 */

/**
 * @typedef {Object} GetPlatformMetricsPayload
 */
export type GetPlatformMetricsPayload = Record<string, never>;

/**
 * @typedef {Object} BusinessStatusBreakdown
 * @property {number} active - Cantidad de negocios activos.
 * @property {number} inactive - Cantidad de negocios inactivos.
 * @property {number} pending - Cantidad de negocios pendientes de aprobacion.
 * @property {number} rejected - Cantidad de negocios rechazados.
 * @property {number} suspended - Cantidad de negocios suspendidos.
 * @property {number} total - Cantidad total de negocios registrados.
 */
export interface BusinessStatusBreakdown {
  readonly active: number;
  readonly inactive: number;
  readonly pending: number;
  readonly rejected: number;
  readonly suspended: number;
  readonly total: number;
}

/**
 * @typedef {Object} BookingStatusBreakdown
 * @property {number} cancelled - Reservas canceladas.
 * @property {number} completed - Reservas completadas.
 * @property {number} confirmed - Reservas confirmadas.
 * @property {number} noShow - Reservas marcadas como inasistencia.
 * @property {number} pending - Reservas pendientes.
 */
export interface BookingStatusBreakdown {
  readonly cancelled: number;
  readonly completed: number;
  readonly confirmed: number;
  readonly noShow: number;
  readonly pending: number;
}

/**
 * @typedef {Object} MonthlyTrendPoint
 * @property {number} bookingsCount - Cantidad de reservas registradas en el mes.
 * @property {string} monthKey - Clave ISO del mes (YYYY-MM).
 * @property {number} newBusinessesCount - Negocios creados o activados en el mes.
 * @property {number} revenueInCents - Ingresos simulados exitosos en centavos del mes.
 */
export interface MonthlyTrendPoint {
  readonly bookingsCount: number;
  readonly monthKey: string;
  readonly newBusinessesCount: number;
  readonly revenueInCents: number;
}

/**
 * @typedef {Object} PlanPerformanceMetric
 * @property {number} activeBusinessesCount - Negocios activos suscritos a este plan.
 * @property {number} bookingsCount - Reservas acumuladas por negocios en este plan.
 * @property {string} planId - Identificador del plan.
 * @property {string} planName - Nombre comercial del plan.
 * @property {number} revenueInCents - Ingresos simulados exitosos en centavos del plan.
 * @property {number} totalBusinessesCount - Total de negocios vinculados a este plan.
 */
export interface PlanPerformanceMetric {
  readonly activeBusinessesCount: number;
  readonly bookingsCount: number;
  readonly planId: string;
  readonly planName: string;
  readonly revenueInCents: number;
  readonly totalBusinessesCount: number;
}

/**
 * @typedef {Object} TopBusinessMetric
 * @property {number} bookingsCount - Cantidad total de reservas del negocio.
 * @property {string} businessId - Identificador del negocio.
 * @property {string} businessName - Nombre del negocio.
 * @property {Nullable<string>} planId - Identificador del plan actual.
 * @property {string} planName - Nombre comercial del plan.
 * @property {number} revenueInCents - Ingresos simulados netos generados por el negocio.
 * @property {string} status - Estado operativo del negocio.
 */
export interface TopBusinessMetric {
  readonly bookingsCount: number;
  readonly businessId: string;
  readonly businessName: string;
  readonly planId: Nullable<string>;
  readonly planName: string;
  readonly revenueInCents: number;
  readonly status: string;
}

/**
 * @typedef {Object} GetPlatformMetricsResponse
 * @property {number} activeBusinessesCount - Total de negocios con estado active.
 * @property {BookingStatusBreakdown} bookingStatusBreakdown - Distribucion de reservas por estado.
 * @property {BusinessStatusBreakdown} businessStatusBreakdown - Distribucion de negocios por estado.
 * @property {string} computedAt - Marca temporal ISO 8601 del calculo en servidor.
 * @property {string} currency - Moneda de la plataforma (ej. USD).
 * @property {MonthlyTrendPoint[]} monthlySeries - Serie mensual de los ultimos 6 meses.
 * @property {PlanPerformanceMetric[]} planPerformance - Metricas desagregadas por plan.
 * @property {TopBusinessMetric[]} topBusinesses - Negocios con mayor rendimiento en la plataforma.
 * @property {number} totalBookingsCount - Total de reservas globales en todos los negocios.
 * @property {number} totalRevenueInCents - Ingresos simulados totales en centavos.
 */
export interface GetPlatformMetricsResponse {
  readonly activeBusinessesCount: number;
  readonly bookingStatusBreakdown: BookingStatusBreakdown;
  readonly businessStatusBreakdown: BusinessStatusBreakdown;
  readonly computedAt: string;
  readonly currency: string;
  readonly monthlySeries: readonly MonthlyTrendPoint[];
  readonly planPerformance: readonly PlanPerformanceMetric[];
  readonly topBusinesses: readonly TopBusinessMetric[];
  readonly totalBookingsCount: number;
  readonly totalRevenueInCents: number;
}
