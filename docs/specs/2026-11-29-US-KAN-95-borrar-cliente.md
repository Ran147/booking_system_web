# Spec técnica — KAN-95: borrar un cliente sin reservas

| Campo | Valor |
| --- | --- |
| Épica / Historia | KAN-87 / KAN-95 |
| Portal | business (`src/modules/business/features/customers/`) + `functions/src/customers/` + `api/callFunction.ts` + `firestore.rules` |
| Fecha | 2026-11-29 |
| Estado | Borrador para revisión |
| SPEC de la feature | `src/modules/business/features/customers/specs/SPEC.md` (AC-KAN-95-01 … AC-KAN-95-06) |
| Depende de | #113 (KAN-88) y #114 (KAN-90), ya en `develop`. Ninguna pregunta abierta la bloquea |

---

## 1. Resumen

A veces un cliente se registra por error o queda repetido. Este PR permite borrarlo, **solo si no tiene ninguna reserva** en el negocio. Si tiene reservas, se borraría historia que usan los reportes y las métricas; para esos casos está anonimizar (KAN-98).

Agrega:

1. **La acción "Eliminar"** en el perfil del cliente, con un diálogo de confirmación (AC-KAN-95-06).
2. **Una función del servidor `deleteCustomer`** que comprueba que no haya reservas y borra el cliente, sus notas internas (KAN-92) y su bloqueo de teléfono (KAN-88).
3. **Una regla** que impide borrar un `Customer` desde el navegador, para que nadie se salte la comprobación de reservas.

## 2. Fuera de alcance

| Tema | Dónde |
| --- | --- |
| Anonimizar un cliente con reservas | KAN-98. El error de este PR solo apunta hacia allí (AC-KAN-95-02) |
| Borrar la cuenta `User` del cliente | Nunca: es de la persona, no del negocio (AC-KAN-95-05) |

## 3. Diseño

### 3.1 Por qué una función del servidor (**D1**)

"No tiene reservas" no se puede comprobar en una regla: habría que consultar `bookings`, y las reglas solo leen documentos por id. Además, hay que borrar varios documentos (el cliente, sus notas, el bloqueo del teléfono) que el navegador no debe tocar. Se usa el mismo camino que `createCustomer` (KAN-88): handler compartido entre la función `onCall` y el despachador de Vercel (Q8).

### 3.2 La función `deleteCustomer`

**Payload** (`DeleteCustomer.schema.ts`, Zod): `businessId` y `customerId`, strings no vacíos.

**Pasos:**

1. Permiso: dueño del negocio o colaborador con `manage_customers` (`assertHasBusinessPermission`). Si no → `permission-denied`.
2. **Transacción:**
   1. Lee el negocio. No existe → `not-found`. No está `active` → `failed-precondition` con `reason: businessReadOnly` (AC-KAN-95-03).
   2. Lee el cliente. No existe → `not-found`. Antes de responder, borra lo que haya quedado en `notes` de un intento anterior (**D2**).
   3. Consulta `bookings where customerId == id limit 1`. Si hay una, en cualquier estado → `failed-precondition` con `reason: hasBookings` (AC-KAN-95-02).
   4. Lee el bloqueo `customerPhones/{dígitos del teléfono}` y lo borra **solo si** su `customerId` es este cliente. Un cliente creado por una reserva no tiene bloqueo, y el de otro cliente no se toca.
   5. Borra el `Customer`.
3. **Después de la transacción**, borra la subcolección `notes` con `firestore.recursiveDelete` (**D2**).

**Una reserva al mismo tiempo:** `handleCreateBooking` lee el `Customer` dentro de su transacción. Si el borrado gana, la reserva se reintenta y ya no encuentra el registro; si la reserva gana, la consulta del paso 2.3 la ve. Nunca queda una reserva apuntando a un cliente borrado sin que se haya comprobado. Hay prueba de concurrencia.

**Respuesta:** `{ customerId }`.

**Errores** (`DeleteCustomerError.constants.ts`):

| Código | `reason` | Mensaje en el cliente |
| --- | --- | --- |
| `permission-denied` | — | `common:errors.permissionDenied` |
| `not-found` | — | `common:errors.notFound` (ya estaba borrado: se vuelve al listado) |
| `failed-precondition` | `businessReadOnly` | `business:errors.readOnly` |
| `failed-precondition` | `hasBookings` | `business:customers.delete.hasBookingsError` (AC-KAN-95-02) |
| `functions/internal`, `functions/unavailable` | — | `common:errors.network` (AC-KAN-95-04), como en KAN-88 |

**Registro:** export en `functions/src/index.ts`, `DELETE_CUSTOMER` en `FunctionName.constants.ts` (las dos copias), bloque en `checkCallerAccess` y en el despacho de `api/callFunction.ts`.

### 3.3 Regla (**D3**)

En `match /customers/{customerId}`, el `delete` pasa a `false`. El dueño sigue pudiendo **editar** (KAN-91) desde el navegador. Pruebas en `tests/rules/businessCustomers.rules.test.ts`: el dueño ya no puede borrar un `Customer` directamente, pero sí editarlo.

### 3.4 Interfaz

| Archivo | Qué hace |
| --- | --- |
| `components/CustomerDeleteAction.tsx` | Botón "Eliminar" (contorno; el rojo queda para confirmar en el diálogo) en las acciones del perfil. Deshabilitado si el negocio está en solo lectura. Es un componente propio y no se agrega a `CustomerProfileActions` porque ese archivo es de #115 (KAN-93), todavía sin merge (**D5**) |
| `components/CustomerDeleteDialog.tsx` | `Modal` de confirmación: qué se borra (datos y notas internas) y que no se puede deshacer. Botones "Cancelar" y "Eliminar" (con `isLoading`) |
| `hooks/useCustomerDeleteViewModel.ts` | Abrir y cerrar, confirmar, mapear errores, navegar al listado |
| `api/deleteCustomer.ts`, `api/useDeleteCustomerMutation.ts`, `api/mapDeleteCustomerError.ts` | Llamada a la función, errores. Al terminar (o con `not-found`) quita del caché el detalle (`removeQueries`) e invalida `customerQueryKeys.all(businessId)` |
| `api/readCustomerCallableError.ts`, `api/mapCreateCustomerError.ts` | Iguales a los de #115: lectura común de `details`, red y permiso. Mismo contenido, así el merge no choca |

**Comportamiento:**

| Caso | Qué pasa |
| --- | --- |
| Éxito (AC-KAN-95-01) | Toast `business:customers.delete.success` y vuelve al listado, donde el cliente ya no aparece ni en la búsqueda |
| Tiene reservas (AC-KAN-95-02) | El diálogo muestra `business:customers.delete.hasBookingsError`, que explica que se puede anonimizar (KAN-98). No se borra nada |
| Solo lectura (AC-KAN-95-03) | Botón deshabilitado. Si cambia con el diálogo abierto, `business:errors.readOnly` |
| Red (AC-KAN-95-04) | El diálogo sigue abierto con `common:errors.network`; el registro sigue |
| Cancelar (AC-KAN-95-06) | Se cierra sin llamar a nada |

**Por qué no se esconde el botón cuando hay reservas:** el perfil ya sabe el total de reservas (KAN-90), pero la comprobación que vale es la del servidor. Se muestra el botón y, si hay reservas, el error explica qué hacer. Así el dueño entiende por qué no puede borrar (**D4**).

**Textos** en `business.json` bajo `customers.delete.*`: acción, título, descripción, confirmar, cancelar, éxito, `hasBookingsError`.

## 4. Tests

| Archivo | Cubre |
| --- | --- |
| `functions/src/customers/tests/deleteCustomer.test.ts` | Dueño y colaborador con permiso borran; sin permiso u otro negocio → `permission-denied`; payload inválido; negocio `inactive` o `suspended` → `businessReadOnly`; inexistente → `not-found`; una reserva en cualquier estado → `hasBookings` y no se borra nada; borra las notas; borra su bloqueo de teléfono y no el de otro cliente; no toca el `User` ni el `Customer` de otro negocio (AC-KAN-95-05); concurrencia con `handleCreateBooking`; handler con el Firestore de la raíz (copia del despachador) |
| `customers/tests/CustomerDeleteScreen.test.tsx` + `CustomerDeleteScreen.page.ts` | AC-KAN-95-01 … 04 y 06, permiso y ya borrado. Archivo propio para no chocar con #115 y #116 |
| `tests/rules/businessCustomers.rules.test.ts` | §3.3 |

## 5. Decisiones para revisar

| Id | Decisión | Por qué |
| --- | --- | --- |
| D1 | Función del servidor `deleteCustomer` | La comprobación de reservas y el borrado de notas y bloqueo no se pueden hacer seguros desde el navegador (§3.1) |
| D2 | Las notas se borran después de la transacción, con `recursiveDelete` | Una transacción admite como máximo 500 escrituras y las notas no tienen tope. Si el borrado de notas falla, el error sube (el handler no escribe logs: corre también en Vercel y el lint prohíbe `console`); el registro ya no existe, así que al volver a intentar la función responde `not-found` después de limpiar las notas, y la app vuelve al listado. Plan gratuito: borra lo que haya (una escritura por nota) y entra en el tiempo de Vercel Hobby |
| D3 | La regla deja de permitir borrar un `Customer` desde el navegador | Hoy el dueño puede borrar directo y saltarse la comprobación de reservas |
| D4 | El botón se muestra aunque haya reservas; el servidor responde con el error que lleva a anonimizar | Explica al dueño qué hacer, y la regla de negocio vive en un solo lugar |
| D5 | `CustomerDeleteAction` propio en vez de agregar a `CustomerProfileActions` | #115 todavía no entró; así cada PR merge por separado y la página solo une dos líneas |
| D6 | `toPhoneDigits` pasa a `functions/src/shared/` | Lo usan `createCustomer` y `deleteCustomer` para el id del bloqueo; una sola copia |

## 6. División en PRs

Un solo PR (`KAN-95-borrar-cliente` → `develop`), estimado en ~1400 líneas con tests. Primero solo este spec; el código cuando #113 y #114 estén en `develop`. Después: KAN-98 (anonimizar), que reutiliza la comprobación y el borrado de notas.
