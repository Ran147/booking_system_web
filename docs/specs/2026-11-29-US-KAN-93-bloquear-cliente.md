# Spec técnica — KAN-93: bloquear un cliente con un motivo interno

| Campo | Valor |
| --- | --- |
| Épica / Historia | KAN-87 / KAN-93 |
| Portal | business (`src/modules/business/features/customers/`) + `functions/src/customers/` + `api/callFunction.ts` + `firestore.rules` |
| Fecha | 2026-11-29 |
| Estado | Borrador para revisión |
| SPEC de la feature | `src/modules/business/features/customers/specs/SPEC.md` (AC-KAN-93-01 … AC-KAN-93-07, AS-8, AS-9) |
| Depende de | #113 (KAN-88: carpeta `functions/src/customers/`, `assertHasBusinessPermission`, regla de `customers`) y #114 (KAN-90: la página del perfil, donde va la acción). El código se escribe cuando los dos estén en `develop`. Ninguna pregunta abierta la bloquea |

---

## 1. Resumen

Hoy el negocio no tiene forma de impedir que una persona problemática le reserve. Este PR agrega:

1. **La acción "Bloquear"** en el perfil del cliente (KAN-90), solo si el cliente está `active` y el negocio puede escribir.
2. **Un diálogo de confirmación** con un motivo interno obligatorio (AC-KAN-93-03).
3. **Una función del servidor** que cambia el estado a `blocked` y guarda el motivo y la fecha en `statusHistory`, en una sola escritura (AC-KAN-93-01).
4. **Una regla** que impide que el cliente web cambie `status` o `statusHistory` directamente, para que nadie bloquee sin motivo.

**Lo que ya existe y no se toca:**
- La reserva ya rechaza a un cliente `blocked` (`handleCreateBooking`, KAN-148). El portal del cliente muestra `customer:bookingCheckout.confirm.customerBlockedError`, que no dice el motivo. Esto cubre AC-KAN-93-02 y AC-KAN-93-06.
- El bloqueo es solo para este negocio. El `User` y los `Customer` de otros negocios no cambian, porque la función escribe un solo documento.

## 2. Fuera de alcance

| Tema | Dónde |
| --- | --- |
| Desbloquear | KAN-94 (PR aparte). La función de este PR está pensada para que KAN-94 solo agregue la transición inversa |
| Mostrar el historial de estados en el perfil | KAN-94 (AC-KAN-94-05) |
| Cancelar las reservas futuras del cliente bloqueado | No se hace (AS-9, AC-KAN-93-07): el dueño las maneja desde la agenda (KAN-72) |
| Notas internas del cliente | KAN-92 |

## 3. Diseño

### 3.1 Por qué una función del servidor y no una escritura directa (**D1**)

| Opción | Problema |
| --- | --- |
| Escribir desde el navegador | La regla de `customers` solo deja escribir al dueño: el colaborador con `manage_customers` no podría bloquear, y el SPEC dice que puede lo mismo que el dueño. Además, validar en reglas que el motivo existe y que el historial solo crece es frágil |
| **Función con handler compartido** (como KAN-88) | Revisa el permiso (dueño o `manage_customers`), el estado del negocio y la transición en el servidor, y escribe estado + historial en una transacción |

Sigue el mismo camino que `createCustomer` (KAN-88): handler compartido entre la función `onCall` (emulador) y el despachador de Vercel `api/callFunction.ts` (Q8).

### 3.2 La función `changeCustomerStatus`

**Payload** (`ChangeCustomerStatus.schema.ts`, Zod):

| Campo | Regla |
| --- | --- |
| `businessId` | string no vacío. El servidor lo compara con el negocio del que llama (`assertHasBusinessPermission`); nunca se confía en él solo |
| `customerId` | string no vacío |
| `note` | texto recortado, 1 … 1000 caracteres (**D3**) |
| `status` | en este PR solo `blocked` (**D2**) |

**Pasos** (en una transacción):

1. Permiso: dueño del negocio o colaborador con `manage_customers` (igual que `createCustomer`). Si no → `permission-denied`.
2. Lee el negocio. No existe → `not-found`. No está `active` → `failed-precondition` con `reason: businessReadOnly` (AC-KAN-93-04).
3. Lee el cliente. No existe → `not-found`.
4. Transición: solo `active → blocked`. Si ya está `blocked` → `failed-precondition` con `reason: invalidTransition`. Pasa si dos personas bloquean a la vez.
5. Escribe `status: blocked` y agrega `{ changedAt: now, changedBy: caller.uid, note, status: blocked }` al final de `statusHistory`.

`changedAt` es un `Date` (`now`) y no `FieldValue.serverTimestamp()`. Es la misma lección de KAN-88: el despachador usa otra copia de `firebase-admin`, y un `FieldValue` de la copia de `functions/` falla allí (#113, commit a0df085). El historial se arma leyendo el arreglo dentro de la transacción y escribiéndolo completo, sin `arrayUnion` de la otra copia.

`changedBy` no lo pide el SPEC. Se agrega porque bloquear es una acción delicada y sirve para saber quién la hizo (**D4**).

**Respuesta:** `{ customerId, status }`.

**Errores** (`ChangeCustomerStatusError.constants.ts`):

| Código | `reason` | Mensaje en el cliente |
| --- | --- | --- |
| `invalid-argument` | — | `validation:required` / `validation:tooLong` (el formulario lo ataja antes) |
| `permission-denied` | — | `common:errors.permissionDenied` |
| `not-found` | — | `common:errors.notFound` |
| `failed-precondition` | `businessReadOnly` | `business:errors.readOnly` |
| `failed-precondition` | `invalidTransition` | `business:customers.block.alreadyBlockedError`, y se refresca el perfil |
| `functions/internal`, `functions/unavailable` | — | `common:errors.network` (AC-KAN-93-05), como en KAN-88 |

**Registro:** export en `functions/src/index.ts`, `CHANGE_CUSTOMER_STATUS` en `FunctionName.constants.ts` (las dos copias), bloque en `checkCallerAccess` y en el despacho de `api/callFunction.ts`.

### 3.3 Regla (**D5**)

En `match /customers/{customerId}`, el `update` del dueño deja de poder tocar `status` y `statusHistory`:

```
allow update: if ownsBusiness(businessId) && businessIsWritable(businessId)
  && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['status', 'statusHistory']);
```

Así el único camino para bloquear es la función, que exige el motivo. Editar nombre y teléfono (KAN-91) sigue funcionando. Pruebas en `tests/rules/businessCustomers.rules.test.ts`.

### 3.4 Interfaz

| Archivo | Qué hace |
| --- | --- |
| `components/CustomerProfileActions.tsx` | Botón "Bloquear" en las acciones del perfil. Solo si el cliente está `active`; deshabilitado si el negocio está en solo lectura (`useIsCustomerBusinessReadOnly`, de KAN-88) |
| `components/CustomerBlockDialog.tsx` | `Modal` con `TextareaField` del motivo, contador de caracteres, "Cancelar" y "Bloquear" (con `isLoading`) |
| `hooks/useCustomerBlockViewModel.ts` | React Hook Form + Zod (`CustomerStatusNote.schema.ts`), abrir y cerrar, enviar, mapear errores |
| `api/changeCustomerStatus.ts`, `api/useChangeCustomerStatusMutation.ts`, `api/mapChangeCustomerStatusError.ts` | Llamada a la función (`httpsCallable`), errores e invalidación de `customerQueryKeys.all(businessId)`: perfil y listado muestran `blocked` al instante (AC-KAN-93-01) |
| `models/customer.model.ts` | Contratos del payload, la respuesta y el ViewModel del diálogo |

**Comportamiento:**

| Caso | Qué pasa |
| --- | --- |
| Éxito | Se cierra el diálogo, toast `business:customers.block.success`, el perfil y el listado muestran el badge `blocked` |
| Motivo vacío (AC-KAN-93-03) | No se llama a la función; `validation:required` bajo el campo |
| Más de 1000 caracteres | `validation:tooLong` |
| Solo lectura (AC-KAN-93-04) | El botón está deshabilitado. Si el estado cambia mientras el diálogo está abierto, el servidor responde `businessReadOnly` y se muestra `business:errors.readOnly` dentro del diálogo |
| Red (AC-KAN-93-05) | El diálogo sigue abierto con el texto, y se muestra `common:errors.network`. El cliente sigue `active` |
| Cancelar | No se llama a nada |

**Textos** en `business.json` bajo `customers.block.*`: acción, título, descripción (aclara que el cliente no verá el motivo y que sus reservas futuras se mantienen, AS-8 y AS-9), etiqueta del motivo, confirmar, cancelar, éxito, `alreadyBlockedError`.

## 4. Tests

| Archivo | Cubre |
| --- | --- |
| `functions/src/customers/tests/changeCustomerStatus.test.ts` | Dueño y colaborador con permiso bloquean; sin permiso u otro negocio → `permission-denied`; motivo vacío o largo → `invalid-argument`; negocio `inactive` o `suspended` → `businessReadOnly`; cliente inexistente → `not-found`; ya bloqueado → `invalidTransition`; el historial guarda motivo, fecha y autor y conserva lo anterior; no toca reservas (AC-KAN-93-07) ni el `User`; handler con el Firestore de la raíz (copia del despachador) |
| `functions/src/bookings/tests/createBooking.test.ts` | Ya existe la prueba del cliente `blocked` (AC-KAN-93-02); solo se le agrega la referencia a AC-KAN-93-02 y 06 |
| `customers/tests/CustomerProfileScreen.test.tsx` + Page Object | AC-KAN-93-01, 03, 04, 05 y cancelar |
| `tests/rules/businessCustomers.rules.test.ts` | §3.3: el dueño no puede cambiar `status` ni `statusHistory` directamente, pero sí el nombre |

## 5. Decisiones para revisar

| Id | Decisión | Por qué |
| --- | --- | --- |
| D1 | Función con handler compartido, no escritura desde el navegador | Permiso del colaborador, motivo obligatorio y transición validados en el servidor (§3.1) |
| D2 | Una sola función `changeCustomerStatus` con `status` en el payload; en este PR solo acepta `blocked` | KAN-94 (desbloquear) agrega `active` al enum y su prueba, sin otra función |
| D3 | Motivo de 1 a 1000 caracteres | El SPEC no da límite para el motivo; se usa el mismo de las notas internas (AS-7) |
| D4 | `changedBy` en cada entrada del historial | Saber quién bloqueó; no cambia ningún criterio |
| D5 | La regla impide cambiar `status` y `statusHistory` desde el navegador | Sin eso, el dueño podría bloquear sin motivo saltándose la función |
| D6 | `statusHistory` como arreglo dentro del `Customer`, como propone el SPEC | Bloquear y desbloquear son raros; el arreglo queda chico y se lee junto con el perfil (KAN-94) |

## 6. División en PRs

Un solo PR (`KAN-93-bloquear-cliente` → `develop`), estimado en ~1500 líneas con tests. Primero solo este spec. El código llega cuando #113 y #114 estén en `develop` (se hace merge de `develop` en esta rama). Después: KAN-94 (desbloquear e historial).
