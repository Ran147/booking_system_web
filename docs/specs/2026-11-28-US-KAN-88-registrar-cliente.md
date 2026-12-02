# Spec técnica — KAN-88: registrar un cliente con nombre y teléfono

| Campo | Valor |
| --- | --- |
| Épica / Historia | KAN-87 / KAN-88 |
| Portal | business (`src/modules/business/features/customers/`) + `functions/src/customers/` + `api/callFunction.ts` + `firestore.rules` |
| Fecha | 2026-11-28 |
| Estado | Borrador para revisión |
| SPEC de la feature | `src/modules/business/features/customers/specs/SPEC.md` (AC-KAN-88-01 … AC-KAN-88-06, AS-1, AS-2; cierra AC-KAN-89-06) |
| Depende de | **#112 (KAN-89, listado de clientes)**: este PR usa su carpeta, su modelo `Customer`, `buildCustomerSearchFields` y la página del listado. Se programa y se fusiona después de #112. Ninguna pregunta abierta lo bloquea |

---

## 1. Resumen

Hoy un `Customer` solo nace con la primera reserva de una persona con cuenta (KAN-148). El dueño **no puede anotar a alguien que llama por teléfono** o llega sin cuenta.

Este PR agrega:

1. **El botón "Registrar cliente"** en el listado. Abre `/business/customers/new`; queda desactivado cuando el negocio está en solo lectura (cierra AC-KAN-89-06).
2. **El formulario** con nombre y teléfono, validado con las reglas que ya existen (`FULL_NAME_RULE`, `isValidPhone`) (AC-KAN-88-02, AC-KAN-88-03).
3. **La función `createCustomer`**: crea el `Customer` en una transacción, rechaza un teléfono repetido en el mismo negocio (AC-KAN-88-06) y rechaza el negocio en solo lectura (AC-KAN-88-04).
4. **Los errores** de red y de teléfono repetido, este último con un acceso al cliente que ya existe (AC-KAN-88-05, AC-KAN-88-06).

## 2. Fuera de alcance

| Tema | Dónde |
| --- | --- |
| Correo del cliente al registrarlo | KAN-91 (editar). La historia pide "datos mínimos (nombre y teléfono)"; `email` queda `null` (**D5**) |
| Unir este registro con la cuenta que la persona cree después | KAN-97 (invitación). Si esa persona reserva con su cuenta sin invitación, la reserva crea otro registro (comportamiento de KAN-148, sin cambios) |
| Reservar para el cliente recién creado | KAN-69 |

## 3. Diseño

### 3.1 Dónde se escribe: función, no escritura directa (**D1**)

`createCustomer` es una función compartida (`functions/src/customers/handlers/handleCreateCustomer.ts`), como `handleCreateBooking`. La usan la callable de `functions/` y `api/callFunction.ts` en Vercel (Q8). Va en el servidor porque:

- El teléfono único necesita leer otros registros y un documento de bloqueo en la misma transacción (`cloud-functions-standards` §6); el navegador no es confiable para eso.
- El colaborador con `manage_customers` puede crear (SPEC, *Actors*), pero la regla de escritura de `customers` es solo del dueño.
- `searchName` y `searchPhones` salen de `buildCustomerSearchFields`, la misma función que usa la reserva. No se copia en el cliente.

### 3.2 Payload y respuesta

```ts
// functions/src/customers/models/CreateCustomer.schema.ts (Zod)
{ businessId: string; fullName: string; phone: string }
// Respuesta
{ customerId: string }
```

`fullName` y `phone` se recortan (`trim`). Se validan otra vez en el servidor con las mismas reglas que el formulario: `FULL_NAME_RULE` (2–80) y `PHONE_RULE` (7–15 dígitos, `+` opcional al inicio), que ya tienen su espejo en `functions/src/shared/constants/`. El esquema del teléfono que tenía el alta del cliente (#107) pasa a `functions/src/shared/models/PhoneField.schema.ts` para que lo usen las dos funciones sin copiarlo.

### 3.3 Pasos del handler

| Paso | Qué hace | Error |
| --- | --- | --- |
| 1 | Payload con Zod | `invalid-argument` |
| 2 | Quien llama: `subscriber` del negocio, o `collaborator` activo con `manage_customers`. Lo revisan **antes del handler**, como en las reservas del personal: el `onCall` con `assertHasBusinessPermission` (nuevo, recibe el permiso) y Vercel con `hasCollaboratorPermission` en `checkCallerAccess`. El handler solo exige que haya sesión | `unauthenticated` / `permission-denied` |
| 3 | Transacción: el negocio existe y su estado es `active` | `not-found` / `failed-precondition` (`reason: businessReadOnly`) |
| 4 | Transacción: el teléfono no está repetido (§3.4) | `already-exists` (`reason: duplicatePhone`, `details.existingCustomerId`) |
| 5 | Transacción: crea `customers/{id nuevo}` y el bloqueo `customerPhones/{dígitos}` | — |

El `Customer` nuevo:

| Campo | Valor |
| --- | --- |
| `fullName`, `phone` | Los del payload, recortados |
| `email` | `null` |
| `status` | `active` |
| `userId` | `null` |
| `searchName`, `searchPhones` | `buildCustomerSearchFields(...)` |
| `createdAt` | `FieldValue.serverTimestamp()` |
| `createdBy` | `uid` de quien lo registró (**D6**) |

### 3.4 Teléfono repetido (AS-2, **D2**, **D3**)

"El mismo teléfono" se compara por los **dígitos**, sin formato: `+506 8888-2222` y `50688882222` son iguales. También se considera igual el número con y sin código de país (`8888 2222` y `+506 8888 2222`): uno termina con el otro, como en la búsqueda del listado (spec KAN-89, D7).

Dentro de la transacción:

1. **Bloqueo** `businesses/{businessId}/customerPhones/{dígitos}` (`cloud-functions-standards` §6): si existe, es repetido. Si no, se crea junto con el `Customer`, con `{ customerId, createdAt }`. Así dos registros simultáneos del mismo número no pasan los dos (prueba de concurrencia).
2. **Registros que ya existen sin bloqueo** (los de las reservas y los anteriores a este PR): consulta `customers where searchPhones array-contains-any <finales del número nuevo>` (como mucho 9 valores; el límite de Firestore es 30). De los resultados es repetido el que cumple que sus dígitos terminan con los del nuevo, o al revés. No hace falta índice compuesto: es un solo filtro sobre un campo.

La respuesta de error lleva `existingCustomerId` para el acceso del formulario.

KAN-91 (editar teléfono) y KAN-95/KAN-98 (borrar, anonimizar) deberán mover o borrar el bloqueo; se anota en esos specs.

### 3.5 Regla (`firestore.rules`)

- `customerPhones/{phoneDigits}`: sin lectura ni escritura desde el cliente (solo la función).
- `customers/{customerId}`: el dueño ya no puede **crear** directo desde el navegador (la creación pasa por la función o por la reserva, las dos con Admin SDK). Editar y borrar siguen igual hasta que KAN-91 y KAN-95 decidan su camino. Esto cierra el atajo que saltaría el teléfono único y no afloja nada.

Pruebas en `tests/rules/businessCustomers.rules.test.ts` (el archivo de #112): el dueño no crea un `Customer`; nadie lee ni escribe `customerPhones`; el dueño sigue leyendo y editando.

### 3.6 Interfaz

| Archivo | Qué hace |
| --- | --- |
| `pages/CustomerFormPage.tsx` | Vista en `/business/customers/new`, con `PageTemplate` y volver al listado |
| `hooks/useCustomerFormViewModel.ts` | React Hook Form + Zod, envío, errores del servidor, solo lectura |
| `components/CustomerFormFields.tsx` | `InputField` nombre y teléfono, errores ligados al campo |
| `components/CustomerDuplicatePhoneAlert.tsx` | `Alert` con `business:customers.create.duplicatePhoneError` y el botón "Ver cliente" |
| `models/CustomerForm.schema.ts` | Reusa `fullNameFieldSchema` y `phoneFieldSchema` de `@/modules/auth` (los mismos de colaboradores y registro); mensajes `validation:required`, `validation:tooShort`, `validation:tooLong` y `validation:phoneInvalid` (AC-KAN-88-02/03, **D8**) |
| `api/createCustomer.ts`, `api/useCreateCustomerMutation.ts` | Llamada por `FUNCTION_NAME.CREATE_CUSTOMER`; al terminar invalida `customerQueryKeys.all(businessId)` y muestra `business:customers.create.success` |
| `CustomerListPage.tsx` (de #112) | Botón "Registrar cliente" en la cabecera; desactivado en solo lectura |
| `hooks/useIsCustomerBusinessReadOnly.ts` | El cálculo de solo lectura que tenía el ViewModel del listado, ahora compartido con el formulario |
| `models/customer.model.ts` | Contratos JSDoc nuevos |

**Qué se reutiliza:** `PageTemplate`, `InputField`, `Button`, `Alert` (`@/components/common`); `FULL_NAME_RULE`, `isValidPhone`, `CUSTOMER_STATUS` (`@/domain`); `mapFirebaseError`, `callFunction` (`@/services/firebase`); `useCurrentBusiness`; `useBusinessGateQuery` (estado del negocio, ya en caché, spec KAN-89 D6); `RequireCollaboratorPermission` con `manage_customers`. Los formularios de colaborador y servicio son el modelo de página y ViewModel.

**Comportamiento:**

- Guardar desactiva el botón mientras envía (sin doble clic).
- Éxito: toast, vuelve a `/business/customers` y el cliente aparece primero (orden por `createdAt`) (AC-KAN-88-01).
- Error de red u otro: aviso en el formulario con `common:errors.network` o `common:errors.unknown`; el formulario **conserva** lo escrito (AC-KAN-88-05). Como en el pago de la reserva, `functions/internal` y `functions/unavailable` cuentan como red: el SDK no distingue un pedido que no llegó.
- `failed-precondition` con `businessReadOnly`: `business:errors.readOnly` (AC-KAN-88-04). Si el negocio ya está en solo lectura al abrir la página, se muestra el aviso y Guardar queda desactivado.
- `already-exists` con `duplicatePhone`: `CustomerDuplicatePhoneAlert` sobre el formulario; "Ver cliente" abre el perfil del cliente que ya existe (`details.existingCustomerId`, KAN-90). Si el error no trae el id, abre el listado buscando el teléfono **tal como lo tiene ese cliente** (`details.existingPhone`, en `?q=`, `SEARCH_PARAM.SEARCH`), que lo encuentra aunque solo uno de los dos tenga el código de país (AC-KAN-88-06, **D4**).

**Rutas:** `ROUTE_PATH.BUSINESS.CUSTOMER_NEW` (`customers/new`) en `business.routes.tsx`, con el mismo permiso que el listado.

**Textos** en `src/i18n/locales/{es,en}/business.json` bajo `customers.create.*` (título, campos, guardar, éxito, teléfono repetido, ver cliente) y `customers.list.createAction`. El texto del listado vacío (`customers.list.empty`) agrega "o cuando registres uno".

### 3.7 Registro de la función (`cloud-functions-standards` §8)

1. `functions/src/customers/createCustomer.ts` (callable) y su export en `functions/src/index.ts`.
2. `CREATE_CUSTOMER: "createCustomer"` en `src/constants/firebase/FunctionName.constants.ts` y en el espejo de `api/callFunction.ts`.
3. `api/callFunction.ts` corre `handleCreateCustomer` con `runSharedHandler`, como `handleCreateBooking`. El permiso lo revisa el handler (paso 2), no el stub.
4. Las interfaces de payload y respuesta del cliente coinciden con las del servidor.

## 4. Tests

| Archivo | Cubre |
| --- | --- |
| `customers/tests/CustomerFormScreen.test.tsx` + `CustomerFormScreen.page.ts` | AC-KAN-88-01 … 06 en la interfaz (Page Object, `renderWithProviders`, función simulada) |
| `customers/tests/CustomerListScreen.test.tsx` (de #112) | AC-KAN-89-06: el botón crear se desactiva en solo lectura |
| `functions/src/customers/tests/createCustomer.test.ts` | Éxito, `invalid-argument`, quien llama sin permiso, colaborador con y sin `manage_customers`, negocio `inactive` / `suspended`, teléfono repetido (bloqueo, registro de una reserva sin bloqueo, con y sin código de país), **concurrencia** (dos llamadas con el mismo número: una crea y otra recibe `already-exists`) |
| `tests/rules/businessCustomers.rules.test.ts` | Los casos de §3.5 |

## 5. Decisiones para revisar

| Id | Decisión | Por qué |
| --- | --- | --- |
| D1 | Crear con función compartida, no escritura directa | Teléfono único en transacción, colaborador con permiso, campos de búsqueda de una sola fuente (`api-mutation-standards` §1: "When in doubt, use a callable function") |
| D2 | Repetido = mismos dígitos, o uno termina con el otro (al menos 7) | Así se escribe el número a veces con código de país y a veces sin él. Dos números de países distintos con los mismos últimos 8 dígitos en un mismo negocio son muy raros; el dueño puede ajustar el teléfono |
| D3 | Documento de bloqueo `customerPhones/{dígitos}` + consulta para los registros sin bloqueo | El bloqueo es el patrón del proyecto para valores únicos (`businessSlugs`); la consulta cubre lo que crearon las reservas sin tocar `handleCreateBooking` |
| D4 | "Ver cliente" abre el perfil (KAN-90); sin id, busca el teléfono en el listado | AC-KAN-88-06 pide "una forma de abrir el registro". Mientras KAN-90 no estaba en `develop` solo se buscaba en el listado |
| D5 | Sin correo al registrar | La historia pide solo nombre y teléfono. El correo se agrega al editar (KAN-91) |
| D6 | `createdBy` guarda quién lo registró | Saber si lo anotó el dueño o un colaborador sin una auditoría completa. Si el equipo no lo quiere, se quita sin afectar otra cosa |
| D7 | El dueño ya no crea `Customer` directo desde el navegador | Si no, el teléfono único se salta con una escritura directa. Endurece la regla, no la afloja |
| D8 | Un teléfono con formato inválido muestra `validation:phoneInvalid`, no `validation:outOfRange` como dice AC-KAN-88-03 | Es el mensaje que ya usan los demás formularios con el mismo esquema; un nombre de 1 carácter muestra `validation:tooShort`. Se corrige el texto del criterio en el SPEC de la feature |

## 6. División en PRs

Un solo PR (`KAN-88-registrar-cliente` → `develop`), estimado en ~1400 líneas con tests. Se fusiona **después de #112**. Si pasa de ~2000, la regla y sus pruebas (§3.5) salen a un segundo PR de la misma historia.
