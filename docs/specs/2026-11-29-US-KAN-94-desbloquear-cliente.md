# Spec técnica — KAN-94: desbloquear un cliente con una nota

| Campo | Valor |
| --- | --- |
| Épica / Historia | KAN-87 / KAN-94 |
| Portal | business (`src/modules/business/features/customers/`) + `functions/src/customers/` |
| Fecha | 2026-11-29 |
| Estado | Borrador para revisión |
| SPEC de la feature | `src/modules/business/features/customers/specs/SPEC.md` (AC-KAN-94-01 … AC-KAN-94-05) |
| Depende de | #115 (KAN-93: función `changeCustomerStatus`, `CustomerProfileActions`, diálogo con motivo, regla de `status` y `statusHistory`) y #114 (KAN-90: la página del perfil). El código se escribe cuando KAN-93 esté en `develop`. Ninguna pregunta abierta la bloquea |

---

## 1. Resumen

KAN-93 deja bloquear a un cliente, pero no hay vuelta atrás. Este PR agrega:

1. **La acción "Desbloquear"** en el perfil, solo si el cliente está `blocked` y el negocio puede escribir.
2. **El mismo diálogo de KAN-93**, con otros textos y una nota obligatoria (AC-KAN-94-02).
3. **La transición `blocked → active`** en la función `changeCustomerStatus` de KAN-93. No hay función nueva (KAN-93 D2).
4. **El historial de estados** en el perfil: cada bloqueo y desbloqueo con su nota y su fecha (AC-KAN-94-05).

**Lo que ya existe y no se toca:** la reserva solo rechaza a un cliente `blocked` (`handleCreateBooking`, KAN-148). Cuando vuelve a `active`, puede reservar otra vez sin ningún cambio en las reservas (AC-KAN-94-01).

## 2. Fuera de alcance

| Tema | Dónde |
| --- | --- |
| Bloquear | KAN-93 |
| Mostrar quién hizo cada cambio | No lo pide el SPEC. `changedBy` (KAN-93 D4) queda guardado, pero mostrar un nombre exige leer el usuario o el colaborador; se deja para cuando haga falta |
| Borrar las notas del historial | KAN-98 (anonimizar) |

## 3. Diseño

### 3.1 La función (`changeCustomerStatus`, de KAN-93)

| Cambio | Detalle |
| --- | --- |
| Payload | `status` pasa de aceptar solo `blocked` a aceptar `blocked` o `active` |
| Transiciones | Una tabla en `functions/src/customers/constants/CustomerStatusTransition.constants.ts`: `active → blocked` y `blocked → active` (glosario §4.5). Cualquier otra → `failed-precondition` con `reason: invalidTransition` |
| Historial | Igual que al bloquear: `{ changedAt: now, changedBy, note, status: active }` al final de `statusHistory`, en la misma transacción |
| Nota | Igual que el motivo de KAN-93: recortada, 1 … 1000 caracteres (KAN-93 D3). El SPEC dice "nota corta", pero un tope distinto no aporta y obliga a otro esquema (**D1**) |

El resto de los pasos (permiso, negocio `active`, cliente existe) no cambia. La regla de KAN-93 (D5) ya impide cambiar `status` y `statusHistory` desde el navegador, así que no hay cambio en `firestore.rules`.

**Errores nuevos en el cliente:**

| Código | `reason` | Mensaje |
| --- | --- | --- |
| `failed-precondition` | `invalidTransition` (ya está `active`) | `business:customers.unblock.alreadyActiveError`, y se refresca el perfil |

Los demás errores (permiso, no encontrado, solo lectura, red) usan el mismo mapeo de KAN-93 (AC-KAN-94-03, AC-KAN-94-04).

### 3.2 Historial de estados (AC-KAN-94-05)

`statusHistory` ya viene en el documento del cliente; no hace falta otra consulta.

| Archivo | Qué hace |
| --- | --- |
| `api/CustomerDocument.schema.ts` | Agrega `statusHistory` al adaptador del detalle: arreglo de `{ changedAt, note, status }`, opcional (los clientes que nunca cambiaron de estado no lo tienen) |
| `models/customer.model.ts` | `CustomerStatusChange` y `statusHistory` en `CustomerDetail` |
| `components/CustomerStatusHistory.tsx` | Tarjeta "Historial de estados": cada cambio con el badge del estado, la nota y la fecha y hora en la zona del negocio, del más nuevo al más viejo. Sin cambios: `business:customers.statusHistory.empty` |

No se pagina: bloquear y desbloquear son raros y el arreglo queda chico (KAN-93 D6).

### 3.3 Interfaz

| Archivo | Qué hace |
| --- | --- |
| `components/CustomerProfileActions.tsx` (de KAN-93) | Muestra "Bloquear" si el cliente está `active` y "Desbloquear" si está `blocked`. Deshabilitado en solo lectura |
| `components/CustomerBlockDialog.tsx` (de KAN-93) | Pasa a `CustomerStatusDialog.tsx` y recibe el estado de destino; elige los textos (`customers.block.*` o `customers.unblock.*`) y el botón de confirmar según ese estado (**D2**) |
| `hooks/useCustomerBlockViewModel.ts` (de KAN-93) | Pasa a `useCustomerStatusChangeViewModel.ts`; envía el `status` de destino |

**Comportamiento:**

| Caso | Qué pasa |
| --- | --- |
| Éxito (AC-KAN-94-01) | Se cierra el diálogo, toast `business:customers.unblock.success`, el perfil y el listado muestran `active` y el historial suma la entrada |
| Nota vacía (AC-KAN-94-02) | No se llama a la función; `validation:required` |
| Solo lectura (AC-KAN-94-03) | Botón deshabilitado. Si cambia con el diálogo abierto, `business:errors.readOnly` |
| Red (AC-KAN-94-04) | El diálogo sigue abierto con la nota; `common:errors.network`. El cliente sigue `blocked` |
| Cancelar | No se llama a nada |

**Textos** en `business.json`: `customers.unblock.*` (acción, título, descripción, etiqueta de la nota, confirmar, cancelar, éxito, `alreadyActiveError`) y `customers.statusHistory.*` (título, vacío).

## 4. Tests

| Archivo | Cubre |
| --- | --- |
| `functions/src/customers/tests/changeCustomerStatus.test.ts` (de KAN-93) | Desbloquear: `blocked → active` guarda la nota en el historial y conserva lo anterior; ya `active` → `invalidTransition`; nota vacía o larga → `invalid-argument`; solo lectura; permiso del colaborador. Después de desbloquear, `handleCreateBooking` deja reservar (AC-KAN-94-01) |
| `customers/tests/CustomerProfileScreen.test.tsx` + Page Object | AC-KAN-94-01 … 05 y cancelar |
| `customers/tests/fetchCustomerProfileData.test.ts` (de KAN-90) | El adaptador lee `statusHistory` y acepta un cliente sin él |

## 5. Decisiones para revisar

| Id | Decisión | Por qué |
| --- | --- | --- |
| D1 | La nota de desbloqueo tiene el mismo tope que el motivo de bloqueo (1 … 1000) | Un solo esquema y una sola función; "corta" no da un número |
| D2 | El diálogo y el ViewModel de KAN-93 se generalizan en vez de copiarse | Los dos casos solo cambian textos y el estado de destino |
| D3 | El historial no muestra quién hizo el cambio | No lo pide el SPEC y obligaría a leer otros documentos (§2) |

## 6. División en PRs

Un solo PR (`KAN-94-desbloquear-cliente` → `develop`), estimado en ~900 líneas con tests. Primero solo este spec. El código llega cuando KAN-93 esté en `develop` (se hace merge de `develop` en esta rama).
