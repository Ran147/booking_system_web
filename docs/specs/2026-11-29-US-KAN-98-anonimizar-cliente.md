# Spec técnica — KAN-98: anonimizar los datos de un cliente a pedido

| Campo | Valor |
| --- | --- |
| Épica / Historia | KAN-87 / KAN-98 |
| Portal | business (`src/modules/business/features/customers/`) + `functions/src/customers/` + `api/callFunction.ts` |
| Fecha | 2026-11-29 |
| Estado | Borrador para revisión |
| SPEC de la feature | `src/modules/business/features/customers/specs/SPEC.md` (AC-KAN-98-01 … AC-KAN-98-07, AS-14, AS-15) |
| Depende de | #117 (KAN-95: `deleteCustomer`, la comprobación de reservas, el borrado de notas y del bloqueo de teléfono), #116 (KAN-92: subcolección `notes`), #115 (KAN-93: `statusHistory`) y #114 (KAN-90: el perfil). El código se escribe cuando KAN-95 esté en `develop`. Ninguna pregunta abierta la bloquea |

---

## 1. Resumen

Una persona con reservas puede pedirle al negocio que borre sus datos. Borrar el registro (KAN-95) no sirve, porque se perderían las reservas que usan los reportes y las métricas. Este PR **anonimiza**: quita los datos personales del registro y deja las reservas.

Agrega:

1. **La acción "Anonimizar"** en el perfil, con un diálogo que avisa que no se puede deshacer.
2. **Una función del servidor `anonymizeCustomer`** que borra nombre, teléfono, correo, notas internas y notas de estado, desvincula la cuenta y deja las reservas.
3. **La etiqueta "Cliente anonimizado"** en el listado y el perfil, en lugar del nombre.

La cuenta `User` de la persona, su inicio de sesión y sus registros en otros negocios no cambian (AC-KAN-98-02).

## 2. Fuera de alcance

| Tema | Dónde |
| --- | --- |
| Borrar un cliente sin reservas | KAN-95. Si no tiene reservas, el dueño usa "Eliminar" (AC-KAN-98-03); no se agrega nada |
| Borrar la cuenta de la persona en la plataforma | No es del negocio (KAN-168) |
| Deshacer la anonimización | Nunca (AC-KAN-98-07) |
| Cancelar las reservas futuras | Lo hace el dueño desde la agenda antes de anonimizar (AS-15, KAN-72) |

## 3. Diseño

### 3.1 Qué cambia en cada documento

| Documento | Cambio |
| --- | --- |
| `customers/{id}` | `fullName`, `phone`, `email` → `null`; `searchName` → `null`; `searchPhones` → `[]`; `userId` → `null`; `statusHistory` → `[]`; `anonymizedAt` → `now`. Se quedan `status`, `createdAt` y `createdBy` (no son datos de la persona) |
| `customers/{id}/notes/*` | Se borran (AC-KAN-98-01) |
| `customerPhones/{dígitos}` | Se borra si es de este cliente; así el número queda libre para otro registro |
| `bookings` del cliente | Se quedan, con su `customerId`, `status` y `serviceSnapshot`, así que los reportes y las métricas los siguen contando. Solo `customerUserId` → `null` (§3.3) |

`statusHistory` se vacía entero en lugar de borrar solo las notas: cada entrada sin nota no dice nada útil, y así el adaptador no tiene que aceptar notas vacías (**D3**).

### 3.2 La función `anonymizeCustomer`

**Payload** (`AnonymizeCustomer.schema.ts`, Zod): `businessId` y `customerId`, strings no vacíos.

**Pasos:**

1. Permiso: dueño o colaborador con `manage_customers` (`assertHasBusinessPermission`). Si no → `permission-denied`.
2. **Transacción** (los datos del registro: todo o nada, AC-KAN-98-06):
   1. Lee el negocio. No existe → `not-found`. No está `active` → `failed-precondition` con `reason: businessReadOnly` (AC-KAN-98-05).
   2. Lee el cliente. No existe → `not-found`.
   3. Si ya tiene `anonymizedAt`, no escribe nada y sigue al paso 3: es un reintento (**D2**).
   4. Consulta `bookings where customerId == id, status in [pending, confirmed], startsAt >= now, orderBy startsAt desc, limit 1`. Usa el índice `customerId + status + startsAt desc` que agrega KAN-90; no hace falta uno nuevo. Si hay una → `failed-precondition` con `reason: hasUpcomingBookings` (AC-KAN-98-04, AS-15).
   5. Borra el bloqueo de teléfono si es de este cliente (lo mismo que KAN-95).
   6. Escribe los cambios de §3.1 en el `Customer`.
3. **Después de la transacción** (no tienen tope de documentos, así que no caben en una transacción de 500 escrituras):
   1. Borra la subcolección `notes` con `firestore.recursiveDelete` (el mismo ayudante de KAN-95).
   2. Si el cliente tenía `userId`, pone `customerUserId: null` en sus reservas, con un `BulkWriter` (§3.3).

**Reintento (D2):** si el paso 3 falla, la función responde con error. El registro ya quedó anonimizado (lo que ve el dueño está completo), y al reintentar la función salta el paso 2 y repite el 3. Como el `userId` ya se borró, la función guarda `pendingUnlinkUserId` en el mismo `set` del paso 2.6 y lo borra al terminar el paso 3.2. Con eso sabe qué reservas falta desvincular. Así nunca queda un resultado a medias que no se pueda terminar.

**Una reserva al mismo tiempo:** `handleCreateBooking` busca el `Customer` por `userId` dentro de su transacción. Si la anonimización gana, la reserva nueva ya no encuentra el registro y crea uno nuevo con los datos de la cuenta. Es una relación nueva que la persona inició, no una vuelta atrás. Si la reserva gana, la consulta del paso 2.4 la ve y se rechaza con `hasUpcomingBookings`. Hay prueba de concurrencia.

**Respuesta:** `{ customerId }`.

**Errores** (`AnonymizeCustomerError.constants.ts`):

| Código | `reason` | Mensaje en el cliente |
| --- | --- | --- |
| `permission-denied` | — | `common:errors.permissionDenied` |
| `not-found` | — | `common:errors.notFound` |
| `failed-precondition` | `businessReadOnly` | `business:errors.readOnly` |
| `failed-precondition` | `hasUpcomingBookings` | `business:customers.anonymize.hasUpcomingBookingsError` |
| `functions/internal`, `functions/unavailable` | — | `common:errors.network` |
| otro | — | `common:errors.unknown` |

**Registro:** export en `functions/src/index.ts`, `ANONYMIZE_CUSTOMER` en `FunctionName.constants.ts` (las dos copias), bloque en `checkCallerAccess` y en el despacho de `api/callFunction.ts`.

### 3.3 "Mis reservas" del cliente (AS-14)

El cliente ve sus reservas en todos los negocios con una consulta de grupo por `customerUserId` (KAN-150, regla `/{path=**}/bookings`). Para que deje de ver las de este negocio, la función pone `customerUserId: null` en esas reservas. El `customerId` se queda, así que el negocio las sigue viendo en el perfil y la agenda.

`resolveBookingResource` usa `customerUserId` para no dar dos turnos a la misma persona a la misma hora. Como no puede haber reservas futuras activas (paso 2.4), quitarlo de las pasadas no cambia nada.

### 3.4 Reglas

No cambian. KAN-91 cierra la edición del `Customer` desde el navegador, así que nadie puede escribir `anonymizedAt` ni volver a poner datos. La regla de notas de KAN-92 agrega una condición: no se crean notas si el cliente tiene `anonymizedAt`. Pruebas en `tests/rules/businessCustomers.rules.test.ts`.

### 3.5 Interfaz

| Archivo | Qué hace |
| --- | --- |
| `components/CustomerProfileActions.tsx` | Botón "Anonimizar" (variante destructiva). No aparece si ya está anonimizado; deshabilitado en solo lectura |
| `components/CustomerAnonymizeDialog.tsx` | `Modal` de confirmación: qué se borra, que las reservas se quedan y que no se puede deshacer. Botones "Cancelar" y "Anonimizar" (con `isLoading`) |
| `hooks/useCustomerAnonymizeViewModel.ts` | Abrir y cerrar, confirmar, mapear errores |
| `api/anonymizeCustomer.ts`, `api/useAnonymizeCustomerMutation.ts`, `api/mapAnonymizeCustomerError.ts` | Llamada, errores e invalidación de `customerQueryKeys.all(businessId)` |
| `api/CustomerDocument.schema.ts` | Lee `anonymizedAt` |
| `models/customer.model.ts` | `isAnonymized` en `CustomerListItem` y `CustomerDetail` |
| `components/CustomerListTable.tsx`, `components/CustomerProfileDetails.tsx` | Si `isAnonymized`, muestran `business:customers.anonymized.label` en lugar del nombre, y guiones en teléfono y correo |

**El perfil de un cliente anonimizado** muestra la etiqueta, el historial de reservas y las métricas. Esconde "Editar" (AC-KAN-91-06), "Bloquear", "Desbloquear", "Invitar", "Eliminar", "Anonimizar" y la tarjeta de notas.

**Comportamiento:**

| Caso | Qué pasa |
| --- | --- |
| Éxito (AC-KAN-98-01, 02) | Toast `business:customers.anonymize.success`; el perfil queda como arriba y el listado muestra la etiqueta |
| Sin reservas (AC-KAN-98-03) | El perfil también muestra "Eliminar" (KAN-95); el diálogo de anonimizar lo sugiere si el total de reservas es 0 |
| Reservas futuras (AC-KAN-98-04) | El diálogo muestra `business:customers.anonymize.hasUpcomingBookingsError` (explica que hay que cancelarlas primero). No cambia nada |
| Solo lectura (AC-KAN-98-05) | Botón deshabilitado. Si cambia con el diálogo abierto, `business:errors.readOnly` |
| Falla (AC-KAN-98-06) | El diálogo sigue abierto con `common:errors.network` o `common:errors.unknown`. Si el registro ya quedó anonimizado, confirmar otra vez termina el resto (D2) |
| Buscar el nombre, teléfono o correo viejo (AC-KAN-98-07) | No aparece: los campos de búsqueda quedaron vacíos |
| Cancelar | No se llama a nada |

**Textos** en `business.json` bajo `customers.anonymize.*` (acción, título, descripción, confirmar, cancelar, éxito, `hasUpcomingBookingsError`, `suggestDelete`) y `customers.anonymized.label`.

## 4. Tests

| Archivo | Cubre |
| --- | --- |
| `functions/src/customers/tests/anonymizeCustomer.test.ts` | Dueño y colaborador con permiso anonimizan; sin permiso u otro negocio → `permission-denied`; payload inválido; solo lectura; inexistente → `not-found`; reserva futura `pending` o `confirmed` → `hasUpcomingBookings` y no cambia nada; una reserva futura `cancelled` o una pasada no lo impiden; borra datos, notas, notas de estado y bloqueo de teléfono, y no el bloqueo de otro cliente; las reservas se quedan con su `customerId` y pierden `customerUserId`; el `User` y el `Customer` de otro negocio no cambian (AC-KAN-98-02); reintento después de una falla del paso 3 (D2); concurrencia con `handleCreateBooking`; handler con el Firestore de la raíz (copia del despachador) |
| `customers/tests/CustomerProfileScreen.test.tsx` + Page Object | AC-KAN-98-01, 03 … 06 en la interfaz, y lo que el perfil esconde |
| `customers/tests/CustomerListScreen.test.tsx` | La etiqueta en el listado; la búsqueda por el dato viejo no lo encuentra (AC-KAN-98-07) |
| `tests/rules/businessCustomers.rules.test.ts` | No se crean notas de un cliente anonimizado; el cliente ya no lee las reservas desvinculadas (AS-14) |

## 5. Decisiones para revisar

| Id | Decisión | Por qué |
| --- | --- | --- |
| D1 | Función del servidor `anonymizeCustomer` | Toca varios documentos y colecciones (el SPEC lo pide en *Non-functional*) |
| D2 | El registro se anonimiza en una transacción; notas y reservas se limpian después, y un reintento termina lo que falte | Las notas y las reservas no tienen tope y no caben en una transacción. Lo que ve el dueño nunca queda a medias, y la limpieza se puede repetir sin efectos dobles |
| D3 | `statusHistory` se vacía entero | Una entrada sin nota no aporta; el estado actual se queda |
| D4 | Se quita `customerUserId` de las reservas del cliente | Es lo que pide AS-14 ("Mis reservas" deja de mostrarlas) sin tocar lo que el negocio ve |
| D5 | Se puede anonimizar a un cliente sin cuenta | El problema del backlog lo anota: KAN-98 habla de clientes registrados, pero cualquiera puede pedir que lo olviden. Solo AC-KAN-98-02 depende de `userId` |
| D6 | Si la persona reserva otra vez con su cuenta, nace un registro nuevo | Es una relación nueva que inicia la persona; no se recupera nada de lo anonimizado |

## 6. División en PRs

Un solo PR (`KAN-98-anonimizar-cliente` → `develop`), estimado en ~1700 líneas con tests. Primero solo este spec; el código cuando KAN-95 esté en `develop`. Si pasa de ~2000, la interfaz del listado (etiqueta y búsqueda) sale a un segundo PR de la misma historia.
