# Spec técnica — KAN-90: perfil del cliente con historial y métricas

| Campo | Valor |
| --- | --- |
| Épica / Historia | KAN-87 / KAN-90 |
| Portal | business (`src/modules/business/features/customers/`) + `firestore.rules` + `firestore.indexes.json` |
| Fecha | 2026-11-29 |
| Estado | Borrador para revisión |
| SPEC de la feature | `src/modules/business/features/customers/specs/SPEC.md` (AC-KAN-90-01 … AC-KAN-90-06, AS-4) |
| Depende de | #112 (KAN-89, listado), ya en `develop`. No depende de #113 (KAN-88). Ninguna pregunta abierta la bloquea |

---

## 1. Resumen

El listado de clientes (KAN-89) muestra quiénes son, pero el dueño no puede ver **qué hizo cada uno** en su negocio. Este PR agrega:

1. **La página del perfil** en `/business/customers/:customerId`: nombre, teléfono, correo, estado y si tiene cuenta (AC-KAN-90-01).
2. **El historial de reservas** de ese cliente en este negocio, paginado en el servidor y del más nuevo al más viejo: fecha y hora en la zona del negocio, servicio y precio de `serviceSnapshot`, estado (AC-KAN-90-01, AC-KAN-90-06).
3. **Las métricas:** total de reservas, canceladas, no asistió y última visita (AC-KAN-90-02, AS-4), contadas en el servidor sobre **todas** las reservas, no solo la página.
4. **Los estados** de no encontrado, error con reintentar y sin reservas (AC-KAN-90-03 … 05).
5. **El acceso desde el listado:** el nombre de cada fila abre el perfil.

Es la página donde después se agregan editar (KAN-91), notas (KAN-92), bloquear y desbloquear (KAN-93/94), borrar (KAN-95) y anonimizar (KAN-98).

## 2. Fuera de alcance

| Tema | Dónde |
| --- | --- |
| Acciones de editar, notas, bloquear, desbloquear, borrar, invitar, anonimizar | KAN-91, 92, 93, 94, 95, 97, 98 (PR aparte cada una) |
| Historial de cambios de estado | KAN-94 (AC-KAN-94-05) |
| Que "Ver cliente" de KAN-88 abra este perfil | Se cambia cuando #113 y este PR estén los dos en `develop` (cambio de una línea, spec KAN-88 D4) |
| Abrir el detalle de una reserva desde el historial | La agenda ya lo tiene (KAN-63); no lo pide KAN-90 |

## 3. Diseño

### 3.1 Datos que se leen

| Qué | Dónde | Cómo |
| --- | --- | --- |
| El cliente | `businesses/{businessId}/customers/{customerId}` | `getDoc`. Si no existe → no encontrado (AC-KAN-90-03). Como la ruta sale del negocio de la sesión, un `customerId` de otro negocio tampoco existe aquí |
| Sus reservas | `businesses/{businessId}/bookings` | `where customerId == id`, `orderBy startsAt desc`, cursor, `PAGINATION.DEFAULT_PAGE_SIZE` |
| Total | Igual, sin página | `getCountFromServer(where customerId == id)` |
| Canceladas / no asistió | Igual | `getCountFromServer(where customerId == id, status == cancelled)` y `== no_show` |
| Última visita | Igual | `where customerId == id, status == completed, orderBy startsAt desc, limit 1` (AS-4) |

`Booking.customerId` es el id del registro `Customer` del negocio (lo escribe la reserva, KAN-148). Para mostrar cada fila se usan `startsAt`, `status` y `serviceSnapshot.{name, priceInCents}`.

Las cuatro métricas son consultas de conteo o de un documento: no se leen todas las reservas del cliente (**D2**).

**Índices** en `firestore.indexes.json` (en este PR, `cloud-functions-standards` §6): `bookings` con `customerId` + `startsAt` desc, y `customerId` + `status` + `startsAt` desc.

### 3.2 Regla: el colaborador con `manage_customers` lee las reservas (**D1**)

Hoy un colaborador lee las reservas solo si son suyas o si tiene `manage_bookings`. Uno con `manage_customers` pero **sin** `manage_bookings` abriría el perfil y el historial fallaría por permisos. El SPEC de la feature dice que ese colaborador puede lo mismo que el dueño con los clientes, y AC-KAN-90-01 incluye el historial.

Propuesta: agregar `|| collaboratorCan(businessId, 'manage_customers')` a la **lectura** de `bookings` (la escritura sigue en `false`). Lo que se abre es leer las reservas del propio negocio, no las de otro. **Alcance real:** la regla le deja leer **todas** las reservas del negocio, no solo las del cliente cuyo perfil abre; Firestore no puede limitarlo al perfil sin duplicar datos. Se acepta porque es el dueño quien le da `manage_customers` (revisión del #114). Pruebas en `tests/rules/` para el colaborador con y sin el permiso.

**Si el equipo prefiere no abrirlo**, la alternativa es que ese colaborador vea el perfil sin historial ni métricas, con un aviso. Es un cambio chico en la vista; se decide en la revisión.

### 3.3 Interfaz

| Archivo | Qué hace |
| --- | --- |
| `pages/CustomerProfilePage.tsx` | Vista con `PageTemplate` y volver al listado |
| `hooks/useCustomerProfileViewModel.ts` | `customerId` de la ruta, negocio de la sesión, estado de las tres consultas, paginación del historial |
| `api/fetchCustomerDetail.ts`, `api/useCustomerDetailQuery.ts` | El cliente (`mapCustomerDetail`: el esquema del documento de #112 + `userId`) |
| `api/fetchCustomerBookingsPage.ts`, `api/useCustomerBookingsQuery.ts` | Una página del historial, con `keepPreviousData` |
| `api/fetchCustomerMetrics.ts`, `api/useCustomerMetricsQuery.ts` | Los cuatro números |
| `api/CustomerBookingDocument.schema.ts` | Adaptador Zod con solo los campos que se muestran (`api-query-standards`) |
| `components/CustomerProfileDetails.tsx` | Datos básicos, `StatusBadge` del estado y "Tiene cuenta" / "Sin cuenta" |
| `components/CustomerMetricsCards.tsx` | Las cuatro métricas |
| `components/CustomerBookingHistory.tsx`, `CustomerBookingHistoryTable.tsx` | Métricas, `Table` con `StatusBadge` (`BOOKING_STATUS_TONE`, como la agenda) y `CursorPagination`, o el vacío |
| `components/CustomerListTable.tsx` (de #112) | El nombre pasa a ser un enlace (`AppLink`) al perfil |
| `customerQueryKeys` | `detail`, `bookings`, `metrics` bajo `all(businessId)` |

**Qué se reutiliza:** `PageTemplate`, `Card`, `Table*`, `StatusBadge`, `CursorPagination`, `EmptyState`, `ErrorState`, `Spinner`, `AppLink` (`@/components/common`); `useCursorPagination`; `formatDateTime`, `formatPrice`, `resolveViewState` (`@/utils`); `mapFirebaseError`; `useBusinessGateQuery` (zona horaria del negocio, ya en caché); `CUSTOMER_STATUS_TONE`, el esquema del documento `Customer`, `customerQueryKeys` (de #112); `RequireCollaboratorPermission` con `manage_customers` (el mismo que el listado).

**Fechas y precios:** `formatDateTime(startsAt, timeZone del negocio, idioma)` y `formatPrice(priceInCents, business.currency ?? CURRENCY_CODE.CRC, idioma)`, como el resumen de la reserva del portal del cliente; `currency` sale de `useBusinessGateQuery`, que ya se lee para la zona horaria. Sin `timeZone` en el negocio se usa la zona por defecto de la agenda.

**Estados:**

| Caso | Qué se ve |
| --- | --- |
| Cargando el cliente | `Spinner` |
| El cliente no existe (AC-KAN-90-03) | `ErrorState` con `common:errors.notFound` y volver al listado |
| Falla al cargar el cliente o el historial (AC-KAN-90-04) | `ErrorState` con `common:errors.network` (o `unknown`) y reintentar; cada bloque reintenta solo lo suyo |
| Sin reservas (AC-KAN-90-05) | `business:customers.profile.noBookings`, contadores en 0 y `business:customers.profile.noVisits` |
| Negocio en solo lectura | El perfil se lee igual (no hay acciones todavía) |

**Ruta:** `ROUTE_PATH.BUSINESS.CUSTOMER_DETAIL` (`customers/:customerId`) en `business.routes.tsx`, dentro del mismo `RequireCollaboratorPermission` que el listado. Si #113 entra antes, `customers/new` queda declarada antes que `:customerId` para que no la tome como id.

**Textos** en `src/i18n/locales/{es,en}/business.json` bajo `customers.profile.*` (título, volver, datos, cuenta, métricas, historial, columnas, vacíos).

## 4. Tests

| Archivo | Cubre |
| --- | --- |
| `customers/tests/CustomerProfileScreen.test.tsx` + `CustomerProfileScreen.page.ts` | AC-KAN-90-01 … 06 (Page Object, `renderRoutesWithProviders`, `api/` simulada) |
| `customers/tests/fetchCustomerProfileData.test.ts` | Historial: filtro por `customerId`, orden, cursor. Métricas: las cuatro consultas y la última visita sin reservas completadas |
| `customers/tests/CustomerListScreen.test.tsx` | El nombre abre el perfil |
| `tests/rules/businessCustomers.rules.test.ts` | §3.2: colaborador con `manage_customers` lee reservas; sin el permiso, no; nadie escribe |

## 5. Decisiones para revisar

| Id | Decisión | Por qué |
| --- | --- | --- |
| D1 | El colaborador con `manage_customers` puede **leer** las reservas del negocio | Sin eso su perfil del cliente no tiene historial (AC-KAN-90-01). Alternativa en §3.2 si el equipo no lo quiere |
| D2 | Métricas con `getCountFromServer` y una consulta de un documento | Cuentan todas las reservas sin descargarlas (AC-KAN-90-06); cuestan una lectura por cada 1000 reservas contadas |
| D3 | Adaptador propio de la reserva con solo los campos que se muestran | El de la agenda (`schedule/api`) es de otra feature y trae campos que aquí no se usan; importar entre features rompe la separación de módulos |
| D4 | Moneda del negocio, `CRC` si no tiene | `Business.currency` es opcional; el portal del cliente ya usa `business.currency ?? CRC`. Se agrega `currency` a `BusinessGate` para no pedir el negocio dos veces (revisión del #114) |
| D5 | El nombre de la fila es un enlace, no toda la fila | Accesible con teclado sin trucos y sin pelear con futuras acciones por fila |

## 6. División en PRs

Un solo PR (`KAN-90-perfil-cliente` → `develop`), estimado en ~1500 líneas con tests. Después, desde `develop`: KAN-91 (editar), KAN-92 (notas), KAN-93/94 (bloquear, desbloquear), KAN-95 (borrar), KAN-98 (anonimizar), cada uno en su PR.
