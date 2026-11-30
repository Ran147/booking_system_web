# Spec técnica — KAN-91: editar los datos básicos de un cliente

| Campo | Valor |
| --- | --- |
| Épica / Historia | KAN-87 / KAN-91 |
| Portal | business (`src/modules/business/features/customers/`) + `functions/src/customers/` + `api/callFunction.ts` + `firestore.rules` |
| Fecha | 2026-11-29 |
| Estado | Borrador para revisión |
| SPEC de la feature | `src/modules/business/features/customers/specs/SPEC.md` (AC-KAN-91-01 … AC-KAN-91-06, AS-1, AS-2, AS-6) |
| Depende de | #113 (KAN-88) y #114 (KAN-90), ya en `develop`. Ninguna pregunta abierta la bloquea |

---

## 1. Resumen

Hoy un cliente queda con los datos con los que se creó: el dueño no puede corregir un nombre mal escrito, cambiar el teléfono ni agregar el correo. Este PR agrega:

1. **La acción "Editar"** en el perfil (KAN-90), que abre el formulario de KAN-88 con los datos actuales.
2. **El campo de correo** (opcional) en ese formulario, solo al editar. KAN-88 D5 dejó el correo para esta historia.
3. **Una función del servidor `updateCustomer`** que guarda los cambios y, si cambia el teléfono, mantiene el teléfono único y el bloqueo `customerPhones` (revisión del #113).
4. **Una regla** que cierra la edición directa desde el navegador.

Solo cambia el `Customer` de este negocio. La cuenta `User` del cliente y sus registros en otros negocios no se tocan (AC-KAN-91-02, AS-6).

## 2. Fuera de alcance

| Tema | Dónde |
| --- | --- |
| Cambiar el estado (bloquear o desbloquear) | KAN-93 y KAN-94 |
| Editar un cliente anonimizado | Nunca (AC-KAN-91-06, KAN-98) |
| Copiar los cambios a la cuenta del cliente o al revés | No se hace: la cuenta es de la persona (KAN-170, AS-6) |
| Correo único dentro del negocio | El SPEC no lo pide; solo el teléfono es único (AS-2) |

## 3. Diseño

### 3.1 Por qué una función del servidor (**D1**)

Al cambiar el teléfono hay que comprobar que no esté repetido y mover el bloqueo `customerPhones` en la misma transacción, igual que al crear (KAN-88 §3.4). El navegador no puede leer ni escribir `customerPhones`. Además, `searchName` y `searchPhones` salen de `buildCustomerSearchFields`, que vive en el servidor, y el colaborador con `manage_customers` también puede editar (SPEC, *Actors*). Se usa el mismo camino que `createCustomer`: handler compartido entre la función `onCall` y el despachador de Vercel (Q8).

### 3.2 La función `updateCustomer`

**Payload** (`UpdateCustomer.schema.ts`, Zod):

| Campo | Regla |
| --- | --- |
| `businessId` | string no vacío; el servidor lo compara con el negocio del que llama |
| `customerId` | string no vacío |
| `fullName` | recortado, `FULL_NAME_RULE` (2 … 80), como al crear |
| `phone` | recortado, `PhoneField.schema.ts` de KAN-88 (7 … 15 dígitos, `+` opcional) |
| `email` | `null`, o recortado, en minúsculas y con formato de correo. El listado busca el correo exacto y en minúsculas (`resolveCustomerSearch`), así lo encuentra (**D3**) |

Se manda el registro completo, no solo lo que cambió: el formulario siempre tiene los tres campos y es más fácil de validar.

**Pasos** (en una transacción):

| Paso | Qué hace | Error |
| --- | --- | --- |
| 1 | Payload con Zod | `invalid-argument` |
| 2 | Permiso: dueño o colaborador con `manage_customers` (antes del handler, como `createCustomer`) | `unauthenticated` / `permission-denied` |
| 3 | El negocio existe y está `active` | `not-found` / `failed-precondition` (`reason: businessReadOnly`) |
| 4 | El cliente existe | `not-found` |
| 5 | El cliente no está anonimizado (`anonymizedAt` vacío) | `failed-precondition` (`reason: customerAnonymized`) |
| 6 | Si los dígitos del teléfono cambiaron: el nuevo no está repetido (§3.3) | `already-exists` (`reason: duplicatePhone`, `details.existingCustomerId`, `details.existingPhone`) |
| 7 | Escribe `fullName`, `phone`, `email`, `buildCustomerSearchFields(...)` y `updatedAt: now`. Si cambió el teléfono, mueve el bloqueo (§3.3) | — |

`updatedAt` es un `Date` (`now`) y no `FieldValue.serverTimestamp()`, por la misma razón que en KAN-88 y KAN-93: el despachador carga otra copia de `firebase-admin`.

**Respuesta:** `{ customerId }`.

### 3.3 Teléfono al editar (AS-2)

Misma comparación que al crear (KAN-88 D2): mismos dígitos, o uno termina con el otro (al menos 7).

1. Si los dígitos no cambiaron (solo cambió el formato, por ejemplo `8888-2222` → `8888 2222`), no se comprueba nada y el bloqueo se queda.
2. Si cambiaron:
   1. Lee el bloqueo `customerPhones/{dígitos nuevos}`. Si existe y es de **otro** cliente → repetido.
   2. Consulta `customers where searchPhones array-contains-any <finales del número nuevo>`, como al crear. Es repetido el que cumple la regla y **no es este cliente**.
   3. Borra el bloqueo de los dígitos viejos **solo si** su `customerId` es este cliente (un cliente creado por una reserva no tiene bloqueo).
   4. Crea el bloqueo de los dígitos nuevos con `{ customerId, createdAt: now }`.

Dos ediciones al mismo número a la vez no pasan las dos: las dos leen el mismo bloqueo dentro de la transacción. Hay prueba de concurrencia.

### 3.4 Regla (**D2**)

En `match /customers/{customerId}`, el `update` del dueño pasa a `false`. Hoy el dueño puede editar directo y saltarse el teléfono único y los campos de búsqueda (la revisión del #113 lo anotó).

KAN-93 (D5) y KAN-95 (D3) también tocan esta regla: KAN-93 solo cierra `status` y `statusHistory`, y KAN-95 cierra `delete`. Con este PR toda escritura del navegador sobre `customers` queda cerrada; el que entre después ajusta la regla al hacer merge de `develop`.

Pruebas en `tests/rules/businessCustomers.rules.test.ts`: el dueño ya no puede editar un `Customer` directamente, pero sí leerlo.

### 3.5 Interfaz

| Archivo | Qué hace |
| --- | --- |
| `pages/CustomerEditPage.tsx` (nueva) | Carga el cliente y muestra el mismo `CustomerForm` de KAN-88 en modo editar: "Editar cliente", aviso de cuenta, solo lectura, no encontrado y anonimizado (**D5**) |
| `hooks/useCustomerEditViewModel.ts` (nuevo) | Valores iniciales del cliente (`useCustomerDetailQuery`, de KAN-90, con `values` + `keepDirtyValues`), envío a `updateCustomer` y vuelta al perfil. Mientras carga, `Spinner`; si no existe, `common:errors.notFound`. `useCustomerFormViewModel` de KAN-88 solo suma `isEditing: false` |
| `components/CustomerFormFields.tsx` (de KAN-88) | Agrega `InputField` de correo, opcional, solo en modo editar |
| `models/CustomerForm.schema.ts` (de KAN-88) | `customerEditFormSchema` = el de crear + `email` opcional: vacío se guarda como `null`; si tiene texto, `emailFieldSchema` de `@/modules/auth` (`validation:emailInvalid`) |
| `pages/CustomerProfilePage.tsx` + `useCustomerProfileViewModel.ts` | Botón "Editar" (`canEdit`, `handleEditClick`, `isReadOnly`). No aparece si el cliente está anonimizado (AC-KAN-91-06); deshabilitado en solo lectura. `CustomerDetail.isAnonymized` sale de `anonymizedAt` y es opcional, así los PRs en revisión que arman `CustomerDetail` en sus pruebas siguen compilando |
| `api/updateCustomer.ts`, `api/useUpdateCustomerMutation.ts`, `api/mapUpdateCustomerError.ts` | Llamada por `FUNCTION_NAME.UPDATE_CUSTOMER`. Al terminar invalida `customerQueryKeys.all(businessId)` (perfil y listado) |

**Ruta:** `ROUTE_PATH.BUSINESS.CUSTOMER_EDIT` (`customers/:customerId/edit`) en `business.routes.tsx`, con el mismo permiso que el listado.

**Comportamiento:**

| Caso | Qué pasa |
| --- | --- |
| Éxito (AC-KAN-91-01) | Toast `business:customers.edit.success`, vuelve al perfil con los datos nuevos; el listado también los muestra |
| Cliente con cuenta (AC-KAN-91-02) | Igual que sin cuenta. Una línea bajo el título aclara que solo cambian los datos de este negocio (`business:customers.edit.accountNotice`) |
| Nombre o teléfono vacío, correo inválido (AC-KAN-91-03) | No se llama a la función; `validation:required` o `validation:emailInvalid` junto al campo |
| Solo lectura (AC-KAN-91-04) | Aviso `business:errors.readOnly` y Guardar desactivado, como al crear. Si cambia con la página abierta, el servidor responde `businessReadOnly` |
| Red (AC-KAN-91-05) | El formulario conserva lo escrito y muestra `common:errors.network`; el registro no cambia |
| Teléfono repetido | `CustomerDuplicatePhoneAlert` de KAN-88, con "Ver cliente" hacia el otro registro |
| Anonimizado (AC-KAN-91-06) | El perfil no muestra "Editar". Si se abre la ruta a mano, se muestra `business:customers.edit.anonymizedError` sin formulario |

**Textos** en `business.json` bajo `customers.edit.*`: título, acción, campo correo, guardar, éxito, `accountNotice`, `anonymizedError`.

## 4. Tests

| Archivo | Cubre |
| --- | --- |
| `functions/src/customers/tests/updateCustomer.test.ts` | Dueño y colaborador con permiso editan; sin permiso u otro negocio → `permission-denied`; payload inválido; solo lectura; inexistente → `not-found`; anonimizado → `customerAnonymized`; actualiza `searchName` y `searchPhones`; mismo número con otro formato no cambia el bloqueo; teléfono de otro cliente (bloqueo, registro de reserva sin bloqueo, con y sin código de país) → `duplicatePhone`; mueve el bloqueo y no borra el de otro cliente; **concurrencia** (dos ediciones al mismo número); no toca el `User` ni el `Customer` de otro negocio (AC-KAN-91-02); handler con el Firestore de la raíz (copia del despachador) |
| `customers/tests/CustomerEditScreen.test.tsx` + `CustomerEditScreen.page.ts` (nuevos) | AC-KAN-91-01 … 06: edición, correo vacío → `null`, aviso de cuenta, validación, solo lectura, red, teléfono repetido, anonimizado, acción del perfil y `anonymizedAt` |
| `tests/rules/businessCustomers.rules.test.ts` | §3.4 |

## 5. Decisiones para revisar

| Id | Decisión | Por qué |
| --- | --- | --- |
| D1 | Editar con una función del servidor, no con una escritura directa | Teléfono único y bloqueo en transacción, campos de búsqueda de una sola fuente y permiso del colaborador, como `createCustomer` (§3.1) |
| D2 | La regla cierra el `update` del dueño | Sin eso, una escritura directa salta el teléfono único. Endurece la regla, no la afloja |
| D3 | El correo se guarda en minúsculas | El listado busca el correo exacto en minúsculas (AS-3); si no, un correo con mayúsculas no se encontraría |
| D4 | Se puede editar a un cliente bloqueado | El SPEC no lo impide y corregir un teléfono no cambia el bloqueo |
| D5 | Se reutiliza el formulario de KAN-88 (`CustomerForm`, `CustomerFormFields`, `customerFormSchema`) con una página y un ViewModel de edición propios | Mismos campos y reglas sin mezclar dos flujos en un ViewModel; además #124 cambia `useCustomerFormViewModel` y así no chocan |
| D6 | `isSamePhone` y `toPhoneDigits` pasan a `functions/src/shared/` | Los usan crear, editar y borrar (KAN-95 movió `toPhoneDigits` igual) |

**Para el equipo (problema del backlog):** la frase de KAN-91 "si el cliente ya tiene una cuenta registrada" está cortada. Este spec sigue AS-6: se puede editar en todos los casos y solo cambia la copia del negocio. Si el equipo quería otra cosa (por ejemplo, no dejar editar a quien tiene cuenta), cambia solo la condición del botón y un caso de la función.

## 6. División en PRs

Un solo PR (`KAN-91-editar-cliente` → `develop`), estimado en ~1500 líneas con tests. Primero solo este spec; el código cuando #113 y #114 estén en `develop`. Si pasa de ~2000, la regla y sus pruebas (§3.4) salen a un segundo PR de la misma historia.
