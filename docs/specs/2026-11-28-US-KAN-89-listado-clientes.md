# Spec técnica — KAN-89: listado de clientes del negocio

| Campo | Valor |
| --- | --- |
| Épica / Historia | KAN-87 / KAN-89 |
| Portal | business (`src/modules/business/features/customers/`) + `firestore.rules` + `firestore.indexes.json` + `functions/src/bookings/` |
| Fecha | 2026-11-28 |
| Estado | Borrador para revisión |
| SPEC de la feature | `src/modules/business/features/customers/specs/SPEC.md` (AC-KAN-89-01 … AC-KAN-89-06, AS-3) |
| Depende de | KAN-28 (sesión del suscriptor), KAN-148 (la primera reserva crea el `Customer`, ya en `develop`). Ninguna pregunta abierta la bloquea |

---

## 1. Resumen

Hoy el dueño del negocio **no puede ver a sus clientes**. La barra lateral tiene el enlace "Clientes", pero `/business/customers` no tiene página. Los registros `Customer` ya existen: `handleCreateBooking` crea uno con la primera reserva de cada cliente (KAN-148).

Este PR agrega:

1. **La página del listado** en `/business/customers`: tabla con nombre, teléfono, correo y estado, el total y la paginación anterior / siguiente (AC-KAN-89-01).
2. **Una sola caja de búsqueda** que busca por nombre (prefijo, sin mayúsculas ni tildes), por correo o por teléfono (AC-KAN-89-02, AS-3), y **un filtro por estado** `active` / `blocked` (AC-KAN-89-03).
3. **Los estados de error, vacío y sin resultados** (AC-KAN-89-04, AC-KAN-89-05) y el **aviso de solo lectura** cuando el negocio está `inactive` o `suspended` (AC-KAN-89-06).
4. **Los campos de búsqueda** (`searchName`, `searchPhones`) que escribe la reserva al crear el `Customer`, y un script que los agrega a los registros que ya existen.
5. **La regla de lectura**: el dueño puede leer sus clientes aunque el negocio esté en solo lectura.

## 2. Fuera de alcance

| Tema | Dónde |
| --- | --- |
| Botón y formulario "Registrar cliente" | KAN-88 (PR aparte). En este PR no se muestra el botón; AC-KAN-89-06 ("la acción de crear se desactiva") se cierra en el PR de KAN-88 |
| Abrir el perfil al hacer clic en una fila | KAN-90 (PR aparte) |
| Bloquear, desbloquear, editar o borrar desde la tabla | KAN-91, KAN-93, KAN-94, KAN-95 |
| Que el colaborador con `manage_customers` **escriba** clientes | La regla de escritura no cambia aquí; la lectura ya está permitida |
| Exportar el listado | No hay historia |

## 3. Diseño

### 3.1 Datos

`businesses/{businessId}/customers/{customerId}`. Lo que el listado lee:

| Campo | Tipo | Hoy | Nota |
| --- | --- | --- | --- |
| `fullName` | `string \| null` | Lo escribe la reserva | **D1**: se usa `fullName` (como `User` y `Collaborator`), no `name` como proponía el SPEC |
| `phone` | `string \| null` | Lo escribe la reserva | Tal como lo escribió la persona (`+506 8888-8888`) |
| `email` | `string \| null` | Lo escribe la reserva | En minúsculas (viene de Firebase Auth) |
| `status` | `active \| blocked` | Lo escribe la reserva | |
| `createdAt` | `Timestamp` | Lo escribe la reserva | Orden por defecto |
| `searchName` | `string` | **Nuevo** | `normalizeSearchTerm(fullName)`: minúsculas, sin tildes |
| `searchPhones` | `string[]` | **Nuevo** | Los finales de los dígitos del teléfono desde 7 dígitos (`50688882222`, `0688882222`, …, `88882222`, `8882222`) |

`handleCreateBooking` agrega `searchName` y `searchPhones` cuando crea el `Customer`. KAN-88 y KAN-91 los escribirán igual al crear o editar.

### 3.2 Consulta (`api/fetchCustomerListPage.ts`)

Una consulta por página, siempre en el servidor, con cursor y `getCountFromServer` sobre la misma consulta filtrada (`api-query-standards` §5). **No** se lee la colección entera para filtrar en el navegador (**D4**).

El término de búsqueda decide qué campo se consulta (**D2**, concreta AS-3):

| Término | Consulta | Orden |
| --- | --- | --- |
| Vacío | Sin filtro de búsqueda | `createdAt` descendente (los más nuevos primero) |
| Contiene `@` | `email == término en minúsculas` | Sin orden (como mucho un resultado) |
| Solo dígitos, espacios, `+`, `-`, `(`, `)` y al menos 7 dígitos (`PHONE_RULE.MIN_DIGITS`) | `searchPhones array-contains dígitos del término` | Sin orden |
| Cualquier otro | `searchName >= t` y `searchName <= t + ""` | `searchName` ascendente |

El filtro de estado se suma con `status == valor` en los cuatro casos. Cada combinación nueva agrega su índice compuesto a `firestore.indexes.json` en este PR: `status` + `createdAt`, `status` + `searchName` y `status` + `searchPhones` (`CONTAINS`).

El orden por defecto usa `createdAt` y no `searchName` para que los registros viejos sin `searchName` aparezcan igual en el listado: Firestore deja fuera de un `orderBy` los documentos que no tienen ese campo (**D3**).

### 3.3 Registros que ya existen (`scripts/backfill-customer-search-fields.ts`)

Script idempotente: recorre `businesses/*/customers`, calcula `searchName` y `searchPhones` y escribe solo los que faltan o cambiaron, en lotes. Imprime cuántos actualizó. Se corre una vez contra el emulador y una vez contra producción después de fusionar. Sin él, un cliente creado antes de este PR aparece en el listado pero no se encuentra por nombre ni por teléfono. Si a un cliente le falta `createdAt`, el script lo completa con la fecha en que Firestore creó el documento (`createTime`): el orden por defecto (D3) deja fuera a quien no tiene ese campo.

El cliente que crea `scripts/seedCustomerBookings.ts` pasa a tener la misma forma que el de la reserva (`status`, `createdAt` y los campos de búsqueda); sin eso el listado no lo muestra en el emulador.

### 3.4 Regla (`firestore.rules`)

Hoy:

```
match /customers/{customerId} {
  allow read, write: if ownsBusiness(businessId) && businessIsWritable(businessId);
  allow read: if collaboratorCan(businessId, 'manage_customers');
}
```

Con eso el dueño de un negocio `inactive` o `suspended` **no puede leer** sus clientes, y AC-KAN-89-06 (y el SPEC: "reads stay available") no se cumple. Cambio (**D5**):

```
match /customers/{customerId} {
  allow read: if ownsBusiness(businessId)
    || collaboratorCan(businessId, 'manage_customers');
  allow write: if ownsBusiness(businessId) && businessIsWritable(businessId);
}
```

La escritura no se afloja. La lectura solo se amplía al dueño de su propio negocio, como ya pasa con `subscription`. Se agregan pruebas en `tests/rules/` para: dueño lee con negocio `active` e `inactive`; dueño de otro negocio no lee; dueño no escribe con negocio `inactive`; colaborador con y sin `manage_customers`.

### 3.5 Interfaz

Sigue el patrón del listado de colaboradores (`collaborators/`), con MVVM:

| Archivo | Qué hace |
| --- | --- |
| `pages/CustomerListPage.tsx` | Vista; usa `PageTemplate` |
| `hooks/useCustomerListViewModel.ts` | Filtros en la URL (`state-management`), `useCursorPagination`, estado del negocio |
| `api/customerQueryKeys.ts`, `api/CustomerDocument.schema.ts`, `api/fetchCustomerListPage.ts`, `api/useCustomerListQuery.ts` | Lectura (`api-query-standards` §1) |
| `components/CustomerListToolbar.tsx` | `SearchInput` + `SelectField` de estado |
| `components/CustomerListTable.tsx` | `Table` + `StatusBadge`; un dato que falta se muestra como "—" |
| `constants/CustomerList.constants.ts` | Campos, tamaño de página desde `PAGINATION` |
| `models/customer.model.ts` | Contratos JSDoc |

**Qué se reutiliza (no se crea nada paralelo):**

| Pieza | De dónde |
| --- | --- |
| `PageTemplate`, `Alert`, `SearchInput`, `SelectField`, `Table*`, `StatusBadge`, `CursorPagination`, `EmptyState`, `ErrorState`, `Spinner`, `Button` | `@/components/common` |
| `useCursorPagination` | `@/hooks` |
| `normalizeSearchTerm`, `resolveViewState` | `@/utils` |
| `mapFirebaseError` (código → `common:errors.network` / `common:errors.unknown`) | `@/services/firebase` |
| `CUSTOMER_STATUS` | `@/domain` (ya existe). Se agrega `CUSTOMER_STATUS_TONE` al lado, como `COLLABORATOR_STATUS_TONE` |
| `useBusinessGateQuery` (estado del negocio) | `@/modules/business/layout/api`. Ya lo carga `BusinessStatusGate` en cada página, así que leerlo aquí no hace otra lectura a Firestore (**D6**) |
| `SEARCH_PARAM`, `PAGINATION`, `FIRESTORE_OPERATOR`, `FIRESTORE_QUERY` | `@/constants` |
| `useCurrentBusiness`, `RequireCollaboratorPermission` | `@/modules/auth`, `layout/components` |

Estados: cargando (`Spinner`), error (`ErrorState` con reintentar y la clave que da `mapFirebaseError`), vacío (`EmptyState` con `business:customers.list.empty`), sin resultados (`business:customers.list.noResults` y "Limpiar filtros"). Al cambiar de página se mantiene la anterior mientras carga (`keepPreviousData`); si falla, se muestra el error en lugar de la tabla, nunca datos de otra búsqueda (AC-KAN-89-04).

Solo lectura: si el estado del negocio es `inactive` o `suspended` se muestra `Alert` con `business:errors.readOnly`.

Ruta: `/business/customers` en `business.routes.tsx`. La entrada "Clientes" de la barra lateral pasa a disponible con su enlace (hoy abre el aviso "en construcción"); la prueba AC-KAN-29-04 de ese aviso usa ahora "Reportes". La página es para `subscriber` y para `collaborator` con `manage_customers` (el mismo permiso que ya usa la barra lateral). `businessId` sale siempre de `useCurrentBusiness()`.

Textos nuevos en `src/i18n/locales/{es,en}/business.json` bajo `customers.list.*` (título, columnas, búsqueda, filtro, total, vacío, sin resultados).

## 4. Tests

| Archivo | Cubre |
| --- | --- |
| `customers/tests/CustomerListScreen.test.tsx` + `CustomerListScreen.page.ts` | AC-KAN-89-01 … 06 (Page Object, `renderWithProviders`) |
| `customers/tests/fetchCustomerListPage.test.ts` | Qué campo consulta cada tipo de término (tabla de §3.2), filtro de estado, cursor, total |
| `customers/tests/resolveCustomerSearch.test.ts` | Correo, teléfono (con y sin código de país, menos de 7 dígitos), nombre con tildes |
| `tests/rules/customers.rules.test.ts` | Los casos de §3.4 |
| `functions/src/bookings/tests/createBooking.test.ts` | La primera reserva escribe `searchName` y `searchPhones` |
| `scripts/` (prueba del script contra el emulador) | Agrega los campos que faltan y no toca los que ya están bien |

## 5. Decisiones para revisar

| Id | Decisión | Por qué |
| --- | --- | --- |
| D1 | El nombre del cliente es `fullName`, no `name` | Es lo que ya escribe la reserva y lo que usan `User` y `Collaborator`. Se corrige la sección *Data* del SPEC de la feature en este PR |
| D2 | Una caja; el contenido decide si busca por correo, teléfono o nombre | Firestore no tiene búsqueda de texto ni `OR` entre campos con rango. Así cada búsqueda es una sola consulta paginable con total exacto |
| D3 | Orden por defecto: los más nuevos primero (`createdAt`) | Los registros sin `searchName` no se pierden del listado. Al buscar por nombre el orden es alfabético |
| D4 | Nada de leer la colección entera como respaldo | `services/` y `collaborators/` lo hacen cuando falta un índice; rompe la paginación y el total con muchos clientes. Aquí los índices van en el PR |
| D5 | Regla: lectura del dueño separada de la escritura | AC-KAN-89-06 y el SPEC piden leer en solo lectura. La escritura sigue igual |
| D6 | El estado del negocio sale de `useBusinessGateQuery` del layout | Ya está en caché (lo usa la puerta de estado). `services/` tiene su propio `fetchBusinessStatus`, pero copiarlo sería un patrón paralelo; tampoco se toca `services/` (cero refactors de paso) |
| D7 | `searchPhones` guarda los finales del número desde 7 dígitos | Firestore no busca por sufijo. Así `+506 8888-2222` se encuentra escribiendo `50688882222`, `8888 2222` o `888-2222`. Son como mucho 9 valores por cliente (15 dígitos de E.164) |

## 6. División en PRs

Un solo PR (`KAN-89-listado-clientes` → `develop`), estimado en ~1500 líneas con tests. Si pasa de ~2000, el script de §3.3 y su prueba salen a un segundo PR de la misma historia.

Después, cada historia en su PR y su rama desde `develop`: KAN-88 (registrar), KAN-91 (editar), KAN-93/94 (bloquear y desbloquear, una historia por PR), KAN-95, KAN-90, KAN-92, KAN-98 y KAN-97 (este último cuando se decida Q11).
