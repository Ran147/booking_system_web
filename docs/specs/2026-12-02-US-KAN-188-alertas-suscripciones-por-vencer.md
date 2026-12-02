# Especificacion Tecnica — KAN-188: Alertas de Suscripciones a Punto de Vencer

| Campo | Valor |
| --- | --- |
| Epic | KAN-186 — [Admin] Dashboard y Panel de control Global |
| User Story | KAN-188 — Como super administrador, quiero ver notificaciones o alertas de negocios con suscripciones a punto de vencer para hacer seguimiento proactivo |
| Rama | `US-KAN-188-alertas-suscripciones-por-vencer` (apilada sobre PR #131 — KAN-187) |
| Portal | `admin` (`/admin`, `/admin/dashboard`) |
| Fecha | 2026-12-02 |
| Estado | En implementacion |
| Spec de modulo | `src/modules/admin/features/dashboard/specs/SPEC.md` |

---

## 1. Objetivo

Incorporar en el Dashboard Global del Super Administrador un panel proactivo e independiente de **Alertas de Suscripciones en Riesgo**, permitiendo identificar de inmediato los negocios en mora (`past_due`) y los negocios con cancelacion programada (`active` con `cancelAtPeriodEnd: true`) cuyo periodo vence en los proximos 7 dias, con navegacion directa al perfil de cada negocio, paginacion en servidor y calculo de ingresos en riesgo.

---

## 2. Arquitectura Backend (Dual-Runtime Q8)

- **Handler compartido (`functions/src/dashboard/handlers/handleGetSubscriptionAlerts.ts`)**:
  - Valida sesion y rol `super_admin` (`assertSuperAdminCaller`).
  - Valida parametros de paginacion y ventana (`offset`, `pageSize`, `windowDays`, `urgencyFilter`) con Zod (`GetSubscriptionAlerts.schema.ts`).
  - Evalua `businesses/{businessId}/subscription/current`:
    - Incluye `status === "past_due"` primero, sin fecha de expiracion (AS-6, AC-KAN-188-02).
    - Incluye `status === "active"` con `cancelAtPeriodEnd === true` y `currentPeriodEndsAt` dentro de los proximos 7 dias (AS-5, AC-KAN-188-01), ordenados por vencimiento mas proximo.
    - Excluye suscripciones `active` con `cancelAtPeriodEnd === false` porque renuevan automaticamente (AS-7, AC-KAN-188-04).
  - Pagina en servidor devolviendo `{ currency, expiringSoonCount, hasMore, items, nextOffset, pastDueCount, revenueAtRiskInCents, totalCount }` (AS-8, AC-KAN-188-06).
- **Callable (`functions/src/dashboard/getSubscriptionAlerts.ts`)** y **Dispatcher Vercel (`api/callFunction.ts`)** con validacion `super_admin` en `checkCallerAccess`.

---

## 3. Arquitectura Frontend (Independiente de Metricas)

- Query independiente (`useSubscriptionAlertsQuery`): si falla, la seccion de alertas muestra `common:errors.network` con boton de reintentar sin afectar los mosaicos KPI de KAN-187 (AC-KAN-188-07).
- Vista previa inicial de 5 alertas con conteo total y modo paginado pagina a pagina usando `PAGINATION.DEFAULT_PAGE_SIZE` (AS-8, AC-KAN-188-06).
- Fechas de vencimiento formateadas en la zona horaria (`timeZone`) propia de cada negocio (AC-KAN-188-01).
- Etiqueta textual explicita `admin:dashboard.alerts.pastDue` para suscripciones vencidas (accesibilidad + AC-KAN-188-02).
- Enlace directo al perfil del negocio `/admin/businesses/:businessId` (AC-KAN-188-03).
- Estado vacio `admin:dashboard.alerts.empty` cuando no hay suscripciones en riesgo (AC-KAN-188-05).

---

## 4. Plan de Pruebas

1. `tests/api/subscriptionAlerts.test.ts`: pruebas de servidor cubriendo `AC-KAN-188-01`, `02`, `04`, `06` y proteccion de rol `super_admin`.
2. `src/modules/admin/features/dashboard/tests/AdminDashboardScreen.test.tsx`: ampliacion con `AC-KAN-188-01` hasta `AC-KAN-188-07` (incluyendo independencia ante fallo de alertas mientras los mosaicos KPI permanecen visibles).
