import type { Nullable } from "@/types";

/**
 * @file Contratos de datos para las metricas globales del dashboard de administracion (KAN-187).
 */

/**
 * @typedef {Object} BusinessStatusBreakdown
 * @property {number} active - Cantidad de negocios activos.
 * @property {number} inactive - Cantidad de negocios inactivos.
 * @property {number} pending - Cantidad de negocios pendientes de aprobacion.
 * @property {number} rejected - Cantidad de negocios rechazados.
 * @property {number} suspended - Cantidad de negocios suspendidos.
 * @property {number} total - Total de negocios registrados.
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
 * @property {number} noShow - Reservas con inasistencia.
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
 * @property {number} bookingsCount - Cantidad de reservas del mes.
 * @property {string} monthKey - Clave ISO de mes YYYY-MM.
 * @property {number} newBusinessesCount - Negocios creados en el mes.
 * @property {number} revenueInCents - Ingresos simulados exitosos en centavos.
 */
export interface MonthlyTrendPoint {
  readonly bookingsCount: number;
  readonly monthKey: string;
  readonly newBusinessesCount: number;
  readonly revenueInCents: number;
}

/**
 * @typedef {Object} PlanPerformanceMetric
 * @property {number} activeBusinessesCount - Negocios activos en el plan.
 * @property {number} bookingsCount - Reservas generadas por negocios del plan.
 * @property {string} planId - Identificador del plan.
 * @property {string} planName - Nombre comercial del plan.
 * @property {number} revenueInCents - Ingresos simulados en centavos del plan.
 * @property {number} totalBusinessesCount - Total de negocios en el plan.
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
 * @property {number} bookingsCount - Reservas totales del negocio.
 * @property {string} businessId - Identificador del negocio.
 * @property {string} businessName - Nombre del negocio.
 * @property {Nullable<string>} planId - Identificador del plan actual.
 * @property {string} planName - Nombre comercial del plan.
 * @property {number} revenueInCents - Ingresos simulados en centavos.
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
 * @typedef {Object} PlatformMetrics
 * @property {number} activeBusinessesCount - Total de negocios activos.
 * @property {BookingStatusBreakdown} bookingStatusBreakdown - Reservas por estado.
 * @property {BusinessStatusBreakdown} businessStatusBreakdown - Negocios por estado.
 * @property {string} computedAt - Marca ISO 8601 de calculo en servidor.
 * @property {string} currency - Codigo de moneda ISO (ej. USD).
 * @property {MonthlyTrendPoint[]} monthlySeries - Serie temporal mensual.
 * @property {PlanPerformanceMetric[]} planPerformance - Rendimiento por plan.
 * @property {TopBusinessMetric[]} topBusinesses - Negocios con mayor rendimiento.
 * @property {number} totalBookingsCount - Reservas globales acumuladas.
 * @property {number} totalRevenueInCents - Ingresos simulados totales en centavos.
 */
export interface PlatformMetrics {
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

export type GetPlatformMetricsPayload = Record<string, never>;
