# Especificacion Tecnica — KAN-187: Dashboard Global de Metricas SaaS y Data Storytelling

| Campo | Valor |
| --- | --- |
| Epic | KAN-186 — [Admin] Dashboard y Panel de control Global |
| User Story | KAN-187 — Como super administrador, quiero visualizar un dashboard con metricas generales de la plataforma, como el total de negocios activos, ingresos simulados totales generados por suscripciones y cantidad de reservas globales, para medir el rendimiento del SaaS |
| Rama | `US-KAN-187-dashboard-metricas-globales` |
| Portal | `admin` (`/admin`, `/admin/dashboard`) |
| Fecha | 2026-12-02 |
| Estado | En implementacion |
| Spec de modulo | `src/modules/admin/features/dashboard/specs/SPEC.md` |

---

## 1. Objetivo y Enfoque Analitico

Construir el centro de control ejecutivo del Super Administrador en `/admin`, cumpliendo al 100% con los criterios de aceptacion de **KAN-187** y elevando la experiencia con visualizaciones analiticas interactivas, filtros multidimensionales y un motor de **Data Storytelling** que transforma las metricas crudas de Firestore en diagnosticos narrativos accionables.

---

## 2. Arquitectura Dual-Runtime (Decision Q8)

Siguiendo la decision **Q8** (`docs/decisions/open-questions.md`), el calculo de metricas corre exclusivamente en el servidor mediante Firebase Admin SDK (nunca leyendo colecciones globales desde el navegador) y expone un unico handler compartido:

1. **Handler compartido (`functions/src/dashboard/handlers/handleGetPlatformMetrics.ts`)**:
   - Valida que el llamador este autenticado (`unauthenticated`) y tenga claim `role === "super_admin"` (`permission-denied`).
   - Lee `businesses`, `plans`, y para cada negocio sus subcolecciones `payments` y `bookings`.
   - Calcula metricas canonicas:
     - `activeBusinessesCount`: negocios con `status === "active"` (excluye `pending`, `inactive`, `suspended`, `rejected`).
     - `totalRevenueInCents`: suma de `amountInCents` de pagos exitosos (`result === "succeeded"` o `status === "succeeded"`) sin reembolso (`refundedAt == null`) en todos los negocios (incluye pagos de negocios `pending`, `inactive` y `suspended`; excluye pagos reembolsados de negocios `rejected`).
     - `totalBookingsCount`: conteo total de `bookings` de todos los negocios en cualquier estado.
     - `currency`: divisa de la plataforma (`USD`).
     - `computedAt`: marca ISO 8601 de calculo.
   - Calcula agregaciones analiticas adicionales en la misma pasada de servidor:
     - `businessStatusBreakdown`: conteo por estado (`active`, `pending`, `suspended`, `inactive`, `rejected`).
     - `bookingStatusBreakdown`: conteo por estado de reserva (`pending`, `confirmed`, `completed`, `cancelled`, `no_show`).
     - `planPerformance`: distribucion de negocios activos, ingresos y reservas por plan de suscripcion.
     - `monthlySeries`: serie temporal de los ultimos 6 meses (`monthKey`, `revenueInCents`, `bookingsCount`, `newBusinessesCount`).
     - `topBusinesses`: top 5 negocios por volumen de reservas e ingresos.
2. **Callable de emulador (`functions/src/dashboard/getPlatformMetrics.ts`)**: envuelve el handler con `onCall` y `toHttpsError`, exportado en `functions/src/index.ts`.
3. **Dispatcher de produccion (`api/callFunction.ts`)**: despacha `FUNCTION_NAME.GET_PLATFORM_METRICS` verificando el ID Token del caller y ejecutando `handleGetPlatformMetrics`.

---

## 3. Arquitectura Frontend (MVVM + Data Storytelling)

Ubicacion: `src/modules/admin/features/dashboard/`

- `api/`:
  - `dashboardQueryKeys.ts`: fabrica de query keys basadas en `FIRESTORE_COLLECTION`.
  - `PlatformMetricsResponse.schema.ts`: validacion estricta con Zod.
  - `fetchPlatformMetrics.ts`: invocacion tipada mediante `callFunction(FUNCTION_NAME.GET_PLATFORM_METRICS, {})`.
  - `usePlatformMetricsQuery.ts`: TanStack Query hook con `staleTime` de 5 minutos (AS-4).
- `constants/AdminDashboard.constants.ts`: constantes congeladas (`Object.freeze`) ordenadas alfabeticamente A-Z (ventanas de tiempo, filtros, umbrales de salud, tamanos de graficos).
- `models/`: contratos TypeScript + JSDoc `@typedef` exportados en barrel `index.ts`.
- `utils/buildDashboardStorytelling.ts`: motor puro de Data Storytelling que calcula:
  - Pulso de salud de la plataforma (`healthy`, `attention`, `critical`, `emerging`).
  - Indicadores derivados: ARPU (ingreso promedio por negocio activo), promedio de reservas por negocio activo, tasa de aprobacion pendiente y tasa de cancelacion/inasistencia.
  - Titular narrativo, resumen ejecutivo y lista de hallazgos accionables 100% traducibles via `react-i18next`.
- `hooks/useAdminDashboardViewModel.ts`: gestiona query, filtros interactivos (ventana temporal `all | 30d | 90d | 180d` y plan), formateo localizado (`formatPrice`, `Intl.NumberFormat`, `formatDateTime`), estado de vista (`loading | error | ready`), y reintento/actualizacion manual.
- `components/` (100% presentacionales, tokens semanticos Tailwind v4, cero controles HTML crudos):
  - `DashboardHeader.tsx`: cabecera, marca temporal de calculo, filtros (`SelectField`) y boton de actualizacion (`Button`).
  - `PlatformStorytellingBanner.tsx`: narrativa ejecutiva y hallazgos de Data Storytelling.
  - `PlatformKpiGrid.tsx`: los 3 mosaicos canonicos de KAN-187 + tarjeta de eficiencia SaaS (ARPU / reservas por negocio), placeholders de carga accesibles y estado de error con `common:errors.network` y reintento.
  - `RevenueBookingsTrendChart.tsx`: grafico SVG responsivo e interactivo de evolucion mensual (ingresos y reservas) usando tokens `--chart-1` y `--chart-2`.
  - `BusinessHealthDistributionChart.tsx`: grafico Donut SVG de salud del portafolio de negocios + barras de rendimiento por plan y embudo de reservas.
  - `TopBusinessesTable.tsx`: tabla responsiva accesible (`role="region"`, `tabIndex={0}`, `aria-labelledby`) de negocios lideres.
  - `AdminDashboardPage.tsx`: pagina principal montada en `/admin` y `/admin/dashboard` con contencion CSS (`content-visibility: auto`).

---

## 4. Criterios de Aceptacion (Trazabilidad)

- **AC-KAN-187-01**: Mosaicos de negocios activos, ingresos simulados totales formateados desde centavos y reservas globales.
- **AC-KAN-187-02**: Actualizacion al recargar tras nuevos negocios activos o pagos exitosos + marca de ultima actualizacion (AS-4).
- **AC-KAN-187-03**: Plataforma sin datos muestra `0` (y `$0.00`) en cada mosaico sin estado vacio bloqueante ni error.
- **AC-KAN-187-04**: Negocios `inactive` y `suspended` no cuentan como activos pero sus pagos y reservas si suman en ingresos y reservas.
- **AC-KAN-187-05**: Estado de carga con placeholders accesibles (`role="status"` y etiqueta accesible).
- **AC-KAN-187-06**: Error de red muestra `common:errors.network` con accion de reintentar, sin numeros obsoletos ni parciales.
- **AC-KAN-187-07**: Llamador sin rol `super_admin` recibe `permission-denied` desde el servidor sin filtrar numeros.
- **AC-KAN-187-08**: Negocios `pending` y `rejected` no cuentan como activos; pago de `pending` suma en ingresos; pago con `refundedAt` no suma.

---

## 5. Plan de Pruebas

1. `tests/api/platformMetrics.test.ts`: pruebas de integracion del handler y dispatcher (`AC-KAN-187-01`, `03`, `04`, `07`, `08`).
2. `functions/src/dashboard/tests/getPlatformMetrics.test.ts`: pruebas del handler en el paquete `functions/`.
3. `src/modules/admin/features/dashboard/tests/AdminDashboardScreen.test.tsx` + Page Object `AdminDashboardScreen.page.ts`: pruebas de UI, estados de carga/error/cero, filtros y Data Storytelling (`AC-KAN-187-01` a `AC-KAN-187-08`).
4. `src/app/router/tests/appRoutes.test.tsx`: actualizacion para el nuevo home de `/admin`.
