# Spec técnica — KAN-92: notas internas privadas sobre un cliente

| Campo | Valor |
| --- | --- |
| Épica / Historia | KAN-87 / KAN-92 |
| Portal | business (`src/modules/business/features/customers/`) + `firestore.rules` |
| Fecha | 2026-11-29 |
| Estado | Borrador para revisión |
| SPEC de la feature | `src/modules/business/features/customers/specs/SPEC.md` (AC-KAN-92-01 … AC-KAN-92-05, AS-5, AS-7) |
| Depende de | #114 (KAN-90: la página del perfil), ya en `develop`. Ninguna pregunta abierta la bloquea |

---

## 1. Resumen

El dueño necesita apuntar cosas de un cliente que solo ve su equipo ("prefiere tijera", "llega tarde"). Este PR agrega:

1. **Una sección "Notas internas"** en el perfil del cliente, con un campo para escribir y la lista de notas, de la más nueva a la más vieja, con fecha y hora en la zona del negocio (AC-KAN-92-01).
2. **La subcolección** `businesses/{businessId}/customers/{customerId}/notes/{noteId}`, como propone el SPEC.
3. **Reglas** que solo dejan leer y crear notas al dueño y al colaborador con `manage_customers` de ese negocio. Nadie puede editar ni borrar una nota (AS-5), y el cliente nunca las ve (AC-KAN-92-02).

## 2. Fuera de alcance

| Tema | Dónde |
| --- | --- |
| Editar o borrar una nota | No está en el backlog (AS-5) |
| Borrar las notas al borrar el cliente | KAN-95 (las borra la función del servidor) |
| Borrar las notas al anonimizar | KAN-98 |

## 3. Diseño

### 3.1 Datos

`businesses/{businessId}/customers/{customerId}/notes/{noteId}`:

| Campo | Tipo | Regla |
| --- | --- | --- |
| `text` | string | 1 … 1000 caracteres, ya recortado (AS-7) |
| `createdAt` | timestamp | `serverTimestamp()`; la regla exige `== request.time` |
| `createdBy` | string | `uid` de quien escribe; la regla exige `== request.auth.uid` (**D3**) |

El orden `createdAt desc` usa el índice de un solo campo que Firestore crea solo: no hace falta índice compuesto.

### 3.2 Escritura desde el navegador con reglas (**D1**)

A diferencia de bloquear (KAN-93), aquí no hay nada que solo el servidor pueda comprobar: es crear un documento nuevo, sin leer otros. Las reglas validan todo, y es el mismo patrón que servicios y perfil del negocio (`addDoc` / `updateDoc` desde `api/`).

Regla nueva, junto a `customerPhones` como `match /customers/{customerId}/notes/{noteId}` (así no se cruza con el cambio de `update` de KAN-93):

```
match /customers/{customerId}/notes/{noteId} {
  allow read: if ownsBusiness(businessId)
    || collaboratorCan(businessId, 'manage_customers');
  allow create: if (ownsBusiness(businessId)
      || collaboratorCan(businessId, 'manage_customers'))
    && businessIsWritable(businessId)
    && exists(/databases/$(database)/documents/businesses/$(businessId)/customers/$(customerId))
    && request.resource.data.keys().hasOnly(['createdAt', 'createdBy', 'text'])
    && request.resource.data.text is string
    && request.resource.data.text.trim().size() >= 1
    && request.resource.data.text.size() <= 1000
    && request.resource.data.createdAt == request.time
    && request.resource.data.createdBy == request.auth.uid;
  allow update, delete: if false;
}
```

- El cliente (rol `customer`/`client`) no entra en ningún `allow`, y otro negocio tampoco (AC-KAN-92-02).
- Negocio `inactive` o `suspended` → `permission-denied` en la escritura (AC-KAN-92-04). El cliente web lo muestra como `business:errors.readOnly`, porque ya sabe que el negocio está en solo lectura (`useIsCustomerBusinessReadOnly`, de KAN-88).
- El colaborador con `manage_customers` también puede escribir notas: el SPEC le da lo mismo que al dueño (Q1).

### 3.3 Interfaz

| Archivo | Qué hace |
| --- | --- |
| `components/CustomerNotes.tsx` | Tarjeta "Notas internas": formulario arriba, lista abajo, estados de carga, error y vacío |
| `components/CustomerNoteForm.tsx` | `TextareaField` con contador (n/1000) y botón "Guardar nota" (`isLoading`). Deshabilitado si el negocio está en solo lectura |
| `components/CustomerNoteList.tsx` | Cada nota con su fecha y hora (`formatDateTime` en la zona del negocio) y el texto, respetando saltos de línea |
| `hooks/useCustomerNotesViewModel.ts` | React Hook Form + Zod (`CustomerNote.schema.ts`), la consulta, la paginación y el guardado |
| `api/fetchCustomerNotesPage.ts`, `api/useCustomerNotesQuery.ts` | Una página de notas, `orderBy createdAt desc`, cursor, `PAGINATION.DEFAULT_PAGE_SIZE` |
| `api/addCustomerNote.ts`, `api/useAddCustomerNoteMutation.ts` | `addDoc` con `serverTimestamp()`. Al terminar invalida `customerQueryKeys.notes(businessId, customerId)` |
| `api/CustomerNoteDocument.schema.ts` | Adaptador Zod de la nota |
| `customerQueryKeys` | Clave `notes` bajo `detail(businessId, customerId)` |

**Comportamiento:**

| Caso | Qué pasa |
| --- | --- |
| Guardar (AC-KAN-92-01) | El campo se vacía, toast `business:customers.notes.saved`, la nota aparece primera |
| Vacío o solo espacios (AC-KAN-92-03) | No se guarda; `validation:required` |
| Más de 1000 caracteres (AC-KAN-92-03) | No se guarda; `validation:tooLong` |
| Solo lectura (AC-KAN-92-04) | El botón está deshabilitado con el aviso de solo lectura. Si el negocio cambia de estado con la página abierta, la regla rechaza y se muestra `business:errors.readOnly` |
| Red (AC-KAN-92-05) | La nota no aparece, el texto se queda en el campo y se muestra `common:errors.network` (**D2**) |
| Sin notas | `business:customers.notes.empty` |
| Falla al cargar la lista | `ErrorState` con reintentar, sin tapar el resto del perfil |

**Textos** en `business.json` bajo `customers.notes.*`: título, aclaración "solo tu equipo las ve", etiqueta, guardar, guardada, vacío.

## 4. Tests

| Archivo | Cubre |
| --- | --- |
| `customers/tests/CustomerNotesScreen.test.tsx` + `CustomerNotesScreen.page.ts` | AC-KAN-92-01, 03, 04, 05, vacío y error de carga (con `api/` simulada). Archivo propio para no chocar con las pruebas del perfil que toca KAN-93 |
| `customers/tests/customerNotesData.test.ts` | Orden, cursor, total, datos que escribe `addCustomerNote`, esquema (vacío y > 1000, que el campo no deja escribir) |
| `tests/rules/businessCustomerNotes.rules.test.ts` | AC-KAN-92-02 y §3.2: dueño y colaborador con permiso leen y crean; sin permiso, cliente u otro negocio no; texto vacío, largo, campos de más, `createdAt` o `createdBy` falsos → rechazo; negocio inactivo → rechazo; nadie edita ni borra |

## 5. Decisiones para revisar

| Id | Decisión | Por qué |
| --- | --- | --- |
| D1 | Escribir desde el navegador con reglas, sin función del servidor | Crear una nota no depende de otros documentos; las reglas validan todo y es el patrón de servicios y perfil del negocio |
| D2 | Error de red: se prueba simulando el rechazo de `addDoc` con `unavailable`, como en servicios | Sin persistencia local, el SDK reintenta mientras la conexión cae un momento; si la escritura se rechaza, el texto se conserva |
| D3 | `createdBy` en cada nota | Saber quién escribió cada nota; no cambia ningún criterio y la regla lo vuelve confiable |
| D4 | Lista paginada en el servidor, total con `getCountFromServer` | Un cliente frecuente puede tener muchas notas; igual que el historial de reservas (KAN-90). En el plan gratuito (Spark) cada página cuesta 20 lecturas más 1 por el conteo, y guardar una nota es 1 escritura más las lecturas de la regla (negocio, colaborador si aplica y cliente) |

## 6. División en PRs

Un solo PR (`KAN-92-notas-cliente` → `develop`), estimado en ~1200 líneas con tests. Primero solo este spec; el código cuando #114 esté en `develop`.
