import type { SelectFieldOption, TabItem } from "@/components/common";
import type { ErrorMessageKey, Tone, ViewState } from "@/constants";
import type { Nullable } from "@/types";
import type {
  ChartMetric,
  DashboardStoryPulse,
  DashboardTimeframe,
} from "../constants/AdminDashboard.constants";

/**
 * @file Contratos de presentacion y ViewModel para el Dashboard Global (KAN-187).
 */

/**
 * @typedef {Object} FormattedKpiTile
 * @property {string} id - Identificador estable del mosaico.
 * @property {string} label - Etiqueta visible del KPI.
 * @property {string} helperText - Contexto analitico corto bajo el valor.
 * @property {string} formattedValue - Valor formateado segun idioma y divisa.
 * @property {Tone} tone - Tono semantico del indicador.
 */
export interface FormattedKpiTile {
  readonly formattedValue: string;
  readonly helperText: string;
  readonly id: string;
  readonly label: string;
  readonly tone: Tone;
}

/**
 * @typedef {Object} StorytellingHighlight
 * @property {string} description - Explicacion ejecutiva traducida.
 * @property {string} id - Identificador unico del hallazgo.
 * @property {string} metricLabel - Dato clave resaltado.
 * @property {string} title - Titulo breve del hallazgo.
 * @property {Tone} tone - Tono semantico de severidad o salud.
 */
export interface StorytellingHighlight {
  readonly description: string;
  readonly id: string;
  readonly metricLabel: string;
  readonly title: string;
  readonly tone: Tone;
}

/**
 * @typedef {Object} DashboardStorytellingView
 * @property {string} headline - Titular narrativo principal del estado del SaaS.
 * @property {StorytellingHighlight[]} highlights - Hallazgos clave accionables.
 * @property {string} narrative - Parrafo interpretativo de los datos.
 * @property {DashboardStoryPulse} pulse - Clasificacion de salud de la plataforma.
 * @property {string} pulseLabel - Etiqueta traducida del pulso de salud.
 * @property {Tone} pulseTone - Tono semantico del pulso de salud.
 */
export interface DashboardStorytellingView {
  readonly headline: string;
  readonly highlights: readonly StorytellingHighlight[];
  readonly narrative: string;
  readonly pulse: DashboardStoryPulse;
  readonly pulseLabel: string;
  readonly pulseTone: Tone;
}

/**
 * @typedef {Object} FormattedTrendPoint
 * @property {number} bookingsCount - Cantidad de reservas del mes.
 * @property {string} formattedBookings - Reservas formateadas.
 * @property {string} formattedRevenue - Ingresos formateados en divisa.
 * @property {string} label - Etiqueta localizada del mes (ej. Nov).
 * @property {string} monthKey - Clave ISO YYYY-MM.
 * @property {number} newBusinessesCount - Negocios nuevos del mes.
 * @property {number} revenueInCents - Ingresos en centavos.
 */
export interface FormattedTrendPoint {
  readonly bookingsCount: number;
  readonly formattedBookings: string;
  readonly formattedRevenue: string;
  readonly label: string;
  readonly monthKey: string;
  readonly newBusinessesCount: number;
  readonly revenueInCents: number;
}

/**
 * @typedef {Object} StatusDistributionSegment
 * @property {number} count - Cantidad en este segmento.
 * @property {string} id - Clave tecnica del estado.
 * @property {string} label - Etiqueta traducida del estado.
 * @property {number} percentage - Porcentaje redondeado sobre el total.
 * @property {string} strokeToken - Variable CSS semantica para el trazo SVG.
 * @property {Tone} tone - Tono semantico del estado.
 */
export interface StatusDistributionSegment {
  readonly count: number;
  readonly id: string;
  readonly label: string;
  readonly percentage: number;
  readonly strokeToken: string;
  readonly tone: Tone;
}

/**
 * @typedef {Object} FormattedPlanPerformanceRow
 * @property {number} activeBusinessesCount - Negocios activos en el plan.
 * @property {string} formattedBookings - Reservas formateadas.
 * @property {string} formattedRevenue - Ingresos formateados.
 * @property {string} planId - ID del plan.
 * @property {string} planName - Nombre del plan.
 * @property {number} revenueSharePercent - Participacion porcentual de ingresos.
 */
export interface FormattedPlanPerformanceRow {
  readonly activeBusinessesCount: number;
  readonly formattedBookings: string;
  readonly formattedRevenue: string;
  readonly planId: string;
  readonly planName: string;
  readonly revenueSharePercent: number;
}

/**
 * @typedef {Object} FormattedTopBusinessRow
 * @property {string} businessId - ID del negocio.
 * @property {string} businessName - Nombre del negocio.
 * @property {string} formattedBookings - Reservas formateadas.
 * @property {string} formattedRevenue - Ingresos formateados.
 * @property {string} planName - Nombre del plan.
 * @property {string} profilePath - Ruta hacia el perfil del negocio en admin.
 * @property {string} statusLabel - Etiqueta traducida del estado del negocio.
 * @property {Tone} statusTone - Tono semantico del estado.
 */
export interface FormattedTopBusinessRow {
  readonly businessId: string;
  readonly businessName: string;
  readonly formattedBookings: string;
  readonly formattedRevenue: string;
  readonly planName: string;
  readonly profilePath: string;
  readonly statusLabel: string;
  readonly statusTone: Tone;
}

/**
 * @typedef {Object} UseAdminDashboardViewModelReturn
 * @property {Nullable<FormattedTrendPoint>} activeTrendPoint - Punto mensual inspeccionado.
 * @property {StatusDistributionSegment[]} bookingFunnelSegments - Distribucion de reservas por estado.
 * @property {StatusDistributionSegment[]} businessStatusSegments - Distribucion de negocios por estado.
 * @property {TabItem[]} chartMetricTabs - Pestanas de metrica para el grafico de tendencia.
 * @property {Nullable<string>} computedAtLabel - Marca temporal formateada de ultimo calculo.
 * @property {ErrorMessageKey} errorMessageKey - Clave de error traducible para ErrorState.
 * @property {boolean} hasActiveFilters - Indica si hay filtros de plan o periodo activos.
 * @property {boolean} isFetching - Indica recarga en segundo plano.
 * @property {FormattedKpiTile[]} kpiTiles - Mosaicos principales del dashboard.
 * @property {SelectFieldOption[]} planOptions - Opciones de filtro por plan.
 * @property {FormattedPlanPerformanceRow[]} planPerformanceRows - Desglose por plan.
 * @property {ChartMetric} selectedChartMetric - Metrica activa en el grafico de tendencia.
 * @property {string} selectedPlanId - Plan seleccionado o "all".
 * @property {DashboardTimeframe} selectedTimeframe - Ventana temporal seleccionada.
 * @property {Nullable<DashboardStorytellingView>} storytelling - Resumen narrativo Data Storytelling.
 * @property {SelectFieldOption[]} timeframeOptions - Opciones de ventana temporal.
 * @property {FormattedTopBusinessRow[]} topBusinessRows - Filas de negocios destacados.
 * @property {number} totalBusinessesCount - Total de negocios registrados.
 * @property {FormattedTrendPoint[]} trendPoints - Puntos mensuales para el grafico.
 * @property {ViewState} viewState - Estado de la vista (loading, error, ready).
 * @property {(tabId: string) => void} handleChartMetricChange - Cambia la metrica del grafico.
 * @property {(monthKey: string) => void} handleInspectMonth - Selecciona un mes del grafico.
 * @property {(planId: string) => void} handlePlanFilterChange - Cambia el filtro de plan.
 * @property {() => void} handleRefresh - Recarga metricas desde servidor.
 * @property {() => void} handleResetFilters - Restablece filtros a vista global.
 * @property {(timeframe: string) => void} handleTimeframeChange - Cambia el filtro de periodo.
 */
export interface UseAdminDashboardViewModelReturn {
  readonly activeTrendPoint: Nullable<FormattedTrendPoint>;
  readonly bookingFunnelSegments: readonly StatusDistributionSegment[];
  readonly businessStatusSegments: readonly StatusDistributionSegment[];
  readonly chartMetricTabs: readonly TabItem[];
  readonly computedAtLabel: Nullable<string>;
  readonly errorMessageKey: ErrorMessageKey;
  readonly handleChartMetricChange: (tabId: string) => void;
  readonly handleInspectMonth: (monthKey: string) => void;
  readonly handlePlanFilterChange: (planId: string) => void;
  readonly handleRefresh: () => void;
  readonly handleResetFilters: () => void;
  readonly handleTimeframeChange: (timeframe: string) => void;
  readonly hasActiveFilters: boolean;
  readonly isFetching: boolean;
  readonly kpiTiles: readonly FormattedKpiTile[];
  readonly planOptions: readonly SelectFieldOption[];
  readonly planPerformanceRows: readonly FormattedPlanPerformanceRow[];
  readonly selectedChartMetric: ChartMetric;
  readonly selectedPlanId: string;
  readonly selectedTimeframe: DashboardTimeframe;
  readonly storytelling: Nullable<DashboardStorytellingView>;
  readonly timeframeOptions: readonly SelectFieldOption[];
  readonly topBusinessRows: readonly FormattedTopBusinessRow[];
  readonly totalBusinessesCount: number;
  readonly trendPoints: readonly FormattedTrendPoint[];
  readonly viewState: ViewState;
}
