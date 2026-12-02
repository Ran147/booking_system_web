import type { TabItem } from "@/components/common";
import type { ErrorMessageKey, Tone, ViewState } from "@/constants";
import type { Nullable } from "@/types";
import type {
  SubscriptionAlertFilter,
  SubscriptionAlertKind,
} from "../constants/SubscriptionAlerts.constants";

/**
 * @file Contratos de datos y ViewModel para alertas de suscripciones a punto de vencer (KAN-188).
 */

/**
 * @typedef {Object} GetSubscriptionAlertsPayload
 * @property {number} offset - Desplazamiento de registros en servidor.
 * @property {number} pageSize - Cantidad maxima de alertas por pagina.
 * @property {SubscriptionAlertFilter} urgencyFilter - Filtro por tipo de urgencia.
 * @property {number} windowDays - Ventana de dias hacia adelante para alertas de vencimiento.
 */
export interface GetSubscriptionAlertsPayload {
  readonly offset: number;
  readonly pageSize: number;
  readonly urgencyFilter: SubscriptionAlertFilter;
  readonly windowDays: number;
}

/**
 * @typedef {Object} SubscriptionAlert
 * @property {SubscriptionAlertKind} alertKind - Tipo de alerta (past_due o expiring_soon).
 * @property {string} businessId - ID del negocio.
 * @property {string} businessName - Nombre del negocio.
 * @property {Nullable<string>} currentPeriodEndsAt - Fecha ISO de vencimiento o null si es past_due.
 * @property {Nullable<number>} daysRemaining - Dias restantes o null si es past_due.
 * @property {number} monthlyRevenueAtRiskInCents - Ingreso mensual del plan en riesgo.
 * @property {string} planId - ID del plan.
 * @property {string} planName - Nombre comercial del plan.
 * @property {string} status - Estado de suscripcion.
 * @property {string} timeZone - Zona horaria IANA del negocio.
 */
export interface SubscriptionAlert {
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
 * @typedef {Object} SubscriptionAlertsPage
 * @property {string} currency - Moneda de la plataforma.
 * @property {number} expiringSoonCount - Total de suscripciones por vencer.
 * @property {boolean} hasMore - Indica si hay mas alertas en paginas siguientes.
 * @property {SubscriptionAlert[]} items - Alertas de la pagina actual.
 * @property {Nullable<number>} nextOffset - Siguiente offset si hasMore es verdadero.
 * @property {number} pastDueCount - Total de suscripciones con pago vencido.
 * @property {number} revenueAtRiskInCents - Ingresos mensuales totales en riesgo.
 * @property {number} totalCount - Total de alertas que cumplen el filtro.
 */
export interface SubscriptionAlertsPage {
  readonly currency: string;
  readonly expiringSoonCount: number;
  readonly hasMore: boolean;
  readonly items: readonly SubscriptionAlert[];
  readonly nextOffset: Nullable<number>;
  readonly pastDueCount: number;
  readonly revenueAtRiskInCents: number;
  readonly totalCount: number;
}

/**
 * @typedef {Object} FormattedSubscriptionAlertItem
 * @property {SubscriptionAlertKind} alertKind - Tipo de alerta.
 * @property {string} businessId - ID del negocio.
 * @property {string} businessName - Nombre del negocio.
 * @property {Nullable<string>} daysRemainingLabel - Texto localizado de dias restantes.
 * @property {Nullable<string>} formattedEndDate - Fecha de fin en la zona horaria del negocio.
 * @property {string} formattedRevenueAtRisk - Ingreso mensual del plan formateado.
 * @property {string} planName - Nombre comercial del plan.
 * @property {string} profilePath - Ruta al perfil del negocio en el portal admin.
 * @property {string} statusBadgeLabel - Etiqueta accesible de estado (incluye pastDue).
 * @property {Tone} statusBadgeTone - Tono semantico de la alerta.
 */
export interface FormattedSubscriptionAlertItem {
  readonly alertKind: SubscriptionAlertKind;
  readonly businessId: string;
  readonly businessName: string;
  readonly daysRemainingLabel: Nullable<string>;
  readonly formattedEndDate: Nullable<string>;
  readonly formattedRevenueAtRisk: string;
  readonly planName: string;
  readonly profilePath: string;
  readonly statusBadgeLabel: string;
  readonly statusBadgeTone: Tone;
}

/**
 * @typedef {Object} UseSubscriptionAlertsViewModelReturn
 * @property {FormattedSubscriptionAlertItem[]} alerts - Lista de alertas formateadas.
 * @property {number} currentPageNumber - Numero de pagina actual (1-indexed).
 * @property {ErrorMessageKey} errorMessageKey - Clave de error traducible.
 * @property {number} expiringSoonCount - Cantidad de alertas proximas a vencer.
 * @property {TabItem[]} filterTabs - Pestanas de filtro por urgencia.
 * @property {Nullable<string>} formattedRevenueAtRisk - Ingreso mensual total en riesgo.
 * @property {boolean} hasNextPage - Indica si existe pagina siguiente.
 * @property {boolean} hasPreviousPage - Indica si existe pagina anterior.
 * @property {boolean} isExpanded - Indica si el usuario activo la vista paginada completa.
 * @property {boolean} isFetching - Indica recarga activa.
 * @property {number} pastDueCount - Cantidad de alertas con pago vencido.
 * @property {SubscriptionAlertFilter} selectedFilter - Filtro activo.
 * @property {boolean} showExpandAction - Indica si mostrar boton para expandir mas de 5 alertas.
 * @property {number} totalCount - Cantidad total de alertas para el filtro actual.
 * @property {number} totalPages - Total de paginas en vista paginada.
 * @property {ViewState} viewState - Estado de la vista de alertas.
 * @property {() => void} handleCollapsePreview - Vuelve a la vista previa de 5 alertas.
 * @property {() => void} handleExpandAll - Abre la vista paginada con PAGINATION.DEFAULT_PAGE_SIZE.
 * @property {(tabId: string) => void} handleFilterChange - Cambia el filtro de urgencia.
 * @property {() => void} handleNextPage - Avanza a la siguiente pagina.
 * @property {() => void} handlePreviousPage - Retrocede a la pagina anterior.
 * @property {() => void} handleRetry - Reintenta la carga de alertas.
 */
export interface UseSubscriptionAlertsViewModelReturn {
  readonly alerts: readonly FormattedSubscriptionAlertItem[];
  readonly currentPageNumber: number;
  readonly errorMessageKey: ErrorMessageKey;
  readonly expiringSoonCount: number;
  readonly filterTabs: readonly TabItem[];
  readonly formattedRevenueAtRisk: Nullable<string>;
  readonly handleCollapsePreview: () => void;
  readonly handleExpandAll: () => void;
  readonly handleFilterChange: (tabId: string) => void;
  readonly handleNextPage: () => void;
  readonly handlePreviousPage: () => void;
  readonly handleRetry: () => void;
  readonly hasNextPage: boolean;
  readonly hasPreviousPage: boolean;
  readonly isExpanded: boolean;
  readonly isFetching: boolean;
  readonly pastDueCount: number;
  readonly selectedFilter: SubscriptionAlertFilter;
  readonly showExpandAction: boolean;
  readonly totalCount: number;
  readonly totalPages: number;
  readonly viewState: ViewState;
}
