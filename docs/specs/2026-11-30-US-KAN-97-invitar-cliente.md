# Spec técnica — KAN-97: invitar a un cliente a crear su cuenta

| Campo | Valor |
| --- | --- |
| Épica / Historia | KAN-87 / KAN-97 |
| Portal | business (`src/modules/business/features/customers/`) + customer (`src/modules/customer/features/customer-sign-up/`) + `functions/src/customers/` + `functions/src/auth/` + `api/callFunction.ts` + `firestore.rules` |
| Fecha | 2026-11-30 |
| Estado | Borrador para revisión |
| SPEC de la feature | `src/modules/business/features/customers/specs/SPEC.md` (AC-KAN-97-01 … AC-KAN-97-09, AS-10 … AS-13) |
| Depende de | Q11 (decidida el 2026-11-29: Gmail del proyecto con `nodemailer`, ya en `develop` con Sprint_2); KAN-122 (registro del cliente, en `develop`); #122 KAN-91 (la ruta de editar, para el enlace de AC-KAN-97-03) |

---

## 1. Resumen

Hoy un cliente que el negocio registró a mano (KAN-88) no tiene cuenta. Si después la persona se registra sola, su cuenta no queda ligada a ese registro y su primera reserva crea otro `Customer` (KAN-148). Esta historia agrega:

1. **La acción "Invitar"** en el perfil del cliente (KAN-90). Manda un correo con un enlace al registro del cliente bajo el slug del negocio.
2. **Una función del servidor `inviteCustomer`** que crea una invitación de un solo uso, envía el correo con el adaptador de Q11 y actualiza `invitedAt`.
3. **El registro con invitación:** el registro del cliente (KAN-123) lee el token del enlace, muestra el correo invitado y, al crear la cuenta, liga el `Customer` del negocio (`userId`).

Desde ese momento las reservas de la persona usan ese mismo registro, porque `createBooking` ya busca el `Customer` por `userId` (KAN-148). No hace falta cambiar la reserva.

## 2. Fuera de alcance

| Tema | Dónde |
| --- | --- |
| Invitar a un cliente sin correo | Primero se edita (KAN-91) y se agrega el correo (AC-KAN-97-03) |
| Ligar una cuenta que **ya existía** con ese correo | No se hace en esta historia (**D6**) |
| Invitar en lote a varios clientes | Ninguna historia lo pide |
| Recordatorio automático de invitaciones sin usar | Ninguna historia lo pide; además Q9 sigue abierta |
| Cambiar el correo de verificación de Firebase | Sigue igual (Q11: los correos de Firebase Auth se quedan en Firebase) |

## 3. Diseño

### 3.1 La invitación (**D1**)

Nueva colección de primer nivel `customerInvitations/{tokenHash}`, la misma forma que `collaboratorInvitations` (KAN-79):

| Campo | Qué guarda |
| --- | --- |
| `businessId`, `customerId` | A qué registro se liga la cuenta |
| `businessName`, `businessSlug` | Para el correo y para la página de registro, sin leer el negocio otra vez |
| `email` | El correo al que se mandó, en minúsculas |
| `language` | Idioma del correo (§3.3) |
| `createdAt`, `expiresAt` | `expiresAt = createdAt + 7 días` (AS-11) |
| `usedAt`, `usedByUserId` | `null` hasta que alguien se registra con ella |
| `invalidatedAt` | `null`; se llena si se manda una invitación nueva o si falla el envío |

Solo se guarda el **hash SHA-256** del token; el token va únicamente en el correo. Se reutilizan `generateInvitationToken`, `hashInvitationToken`, `readTimestampMillis` y `readSubscriberLanguage` de `collaborators/utils/collaboratorHelpers.ts`, importándolos sin moverlos (**D7**).

**Regla:** `match /customerInvitations/{tokenHash} { allow read, write: if false; }`, igual que la de colaboradores. Solo el servidor la toca.

### 3.2 La función `inviteCustomer` (PR 1)

**Payload** (`InviteCustomer.schema.ts`, Zod): `businessId` y `customerId`, strings no vacíos.

**Pasos:**

| Paso | Qué hace | Error |
| --- | --- | --- |
| 1 | Payload con Zod | `invalid-argument` |
| 2 | Permiso: dueño o colaborador con `manage_customers` (antes del handler, como `createCustomer`) | `unauthenticated` / `permission-denied` |
| 3 | Transacción: el negocio existe y está `active` | `not-found` / `failed-precondition` (`reason: businessReadOnly`) |
| 3b | El negocio tiene `slug`; sin él el enlace `/<slug>/sign-up` apuntaría a otro dominio | `failed-precondition` (sin `reason`: error genérico) |
| 4 | El cliente existe y no está anonimizado | `not-found` |
| 5 | El cliente no tiene cuenta (`userId` vacío) | `failed-precondition` (`reason: alreadyRegistered`) (AC-KAN-97-04) |
| 6 | El cliente no está `blocked` | `failed-precondition` (`reason: customerBlocked`) (AC-KAN-97-08, AS-13) |
| 7 | El cliente tiene correo | `failed-precondition` (`reason: emailRequired`) (AC-KAN-97-03) |
| 8 | Pasaron 24 horas desde `invitedAt` | `resource-exhausted` (`reason: tooSoon`, `details.retryAfterSeconds`) (AC-KAN-97-07, AS-12) |
| 9 | Invalida las invitaciones pendientes de este cliente, crea la nueva y pone `invitedAt: now` | — |
| 10 | Después del commit: envía el correo | §3.4 |

**Respuesta:** `{ customerId, invitedAt }`.

Que el paso 8 esté dentro de la transacción hace que dos clics seguidos manden un solo correo: el segundo lee el `invitedAt` del primero y responde `tooSoon`. Hay prueba de concurrencia.

`invitedAt` y las fechas de la invitación son `Date` (`now`) y no `FieldValue.serverTimestamp()`, por la misma razón que en KAN-88: el despachador carga otra copia de `firebase-admin`.

### 3.3 El correo (AS-10)

- **Idioma:** el negocio no guarda un idioma propio. Se usa el `User.language` del **dueño** del negocio (`ownerUserId`), aunque invite un colaborador; si no hay, `es`. Colaboradores usa el idioma de quien invita. Aquí se usa el del dueño porque el SPEC dice "el idioma del negocio" (**D3**).
- **Enlace:** `<origen>/<businessSlug>/sign-up?invitation=<token>`. El origen sale de `resolveAppBaseUrl`, como en colaboradores, así que nadie puede meter un enlace a otro sitio (AC-KAN-97-09, Q4).
- **Texto:** saludo con el nombre del cliente, "<negocio> te invita a crear tu cuenta en Booking System para reservar y ver tus citas", el enlace, "vence en 7 días y solo sirve una vez" y "si no esperabas este correo, ignóralo". Plantillas `es` y `en` en `functions/src/customers/constants/CustomerInvitationEmail.constants.ts`, con nombres escapados en el HTML (`escapeHtml`).
- **Código:** `functions/src/customers/utils/customerInvitationEmail.ts` arma el mensaje y crea el `SendCustomerInvitationEmail` sobre el `SendMail` de Q11. `fillTemplate` de colaboradores pasa a `functions/src/shared/mail/fillTemplate.ts` y el correo de colaboradores solo cambia su import (**D7**).

### 3.4 Si el correo no sale (AC-KAN-97-06, **D2**)

Q11 dice que el correo se manda después del commit y que un envío fallido nunca deshace la escritura. AC-KAN-97-06 pide que `invitedAt` no cambie si el correo no sale. Las dos se cumplen así:

1. La transacción del paso 9 guarda la invitación y `invitedAt`, y recuerda el `invitedAt` anterior y qué invitaciones pendientes invalidó (D8).
2. Se envía el correo.
3. Si el envío falla, una segunda transacción **compensa**: pone `invalidatedAt` en la invitación nueva y devuelve `invitedAt` al valor anterior, solo si sigue siendo el que puso este intento. También vuelve a activar las invitaciones anteriores que invalidó este intento (las que siguen con su `invalidatedAt`), para que el cliente no se quede sin ningún enlace válido. La función responde `unavailable` (`reason: emailNotSent`), que la interfaz muestra como `common:errors.unknown`.
4. Si no hay credenciales de Gmail (`readGmailCredentials` da `null`, por ejemplo en local sin variables), se trata igual que un envío fallido.

No hay un enlace para compartir a mano, como sí lo tiene colaboradores. AC-KAN-97-06 pide un error, y el token no debe aparecer en el portal del negocio.

### 3.5 Registro con invitación (PR 2)

**Validar el enlace.** Nueva función pública `validateCustomerInvitation({ invitationToken })`, igual que `validateCollaboratorInvitation`:

- Válida si la invitación existe, no está usada, ni invalidada, ni vencida, y el cliente sigue sin cuenta y sin anonimizar.
- Responde `{ businessName, businessSlug, email }`. Si no es válida: `failed-precondition` (`reason: invitationInvalid`), la misma respuesta para todos los casos.

**La página `/<businessSlug>/sign-up?invitation=<token>`** (KAN-123):

| Caso | Qué pasa |
| --- | --- |
| Token válido y del mismo slug | Aviso `customer:signUp.invitation.notice` ("<negocio> te invitó a crear tu cuenta"). El correo viene lleno y es de solo lectura, el resto del formulario es igual |
| Token inválido, vencido o usado | Aviso `customer:signUp.invitation.invalid` y el formulario normal, sin token: la persona igual puede registrarse |
| Token de otro slug | Se trata como inválido (el slug sale de la invitación, nunca de la URL) |
| Sin `?invitation` | Nada cambia |
| Error de red al validar | `common:errors.network` con reintento; el formulario normal sigue disponible |

**Crear la cuenta.** `completeCustomerSignUp` recibe `invitationToken` opcional. Si viene:

1. Antes de crear la cuenta, valida la invitación como arriba. Si no es válida, responde `failed-precondition` (`reason: invitationInvalid`) y no crea nada. La página muestra el aviso de inválido y deja registrarse sin token.
2. El correo de la cuenta es **el de la invitación**: si el `email` del payload es distinto, `invalid-argument`. La interfaz no lo deja cambiar (**D5**).
3. Crea la cuenta como hoy (claim, `users/{uid}`, verificación).
4. Liga en una transacción. Vuelve a leer la invitación y el `Customer`: si siguen válidos, pone `customer.userId = uid` y `updatedAt`, y en la invitación `usedAt` y `usedByUserId`. Si algo cambió en el medio (otro registro usó el enlace, el cliente fue anonimizado, borrado o ya tiene cuenta), no liga y no deshace la cuenta: la cuenta vale sola (**D4**).
5. Si el correo ya tenía cuenta, responde igual que hoy (AS-4) y **no liga** (**D6**).

Después del registro sigue el flujo de KAN-126 y KAN-127: verificar el correo, iniciar sesión y volver a las páginas del negocio (AC-KAN-97-09).

**El perfil** ya muestra si el cliente tiene cuenta (`hasAccount`, KAN-90). Después de ligar, muestra "Tiene cuenta" y la acción "Invitar" desaparece (AC-KAN-97-02).

### 3.6 Interfaz del negocio (PR 1)

| Archivo | Qué hace |
| --- | --- |
| `components/CustomerInviteAction.tsx` + `CustomerInviteDialog.tsx` (nuevos) | Sección al pie de la tarjeta de datos (`CustomerProfileDetails`, junto a "Sin cuenta"): "Última invitación enviada: <fecha>", el botón "Invitar a crear cuenta", la confirmación y los errores. Va en la tarjeta y no en la cabecera del perfil, que ya cambian #115, #117 y #122 |
| `hooks/useCustomerInviteViewModel.ts` (nuevo) | Visibilidad, envío, mensajes y la cuenta regresiva de 24 h |
| `api/inviteCustomer.ts`, `api/useInviteCustomerMutation.ts`, `api/mapInviteCustomerError.ts` | Llamada por `FUNCTION_NAME.INVITE_CUSTOMER`. Al terminar invalida `customerQueryKeys.detail(...)` |
| `api/readCustomerCallableError.ts` + `api/mapCreateCustomerError.ts` | Copia literal de los de #115 y #117, para leer `reason` y la clave del error igual que ellos; al hacer merge quedan idénticos y no chocan |
| `models/customer.model.ts` | `CustomerDetail.invitedAt` (`Nullable<Date>`), **opcional** para que los PRs en revisión que arman `CustomerDetail` en sus pruebas sigan compilando |
| `api/CustomerDocument.schema.ts` + `api/fetchCustomerDetail.ts` (adaptador de KAN-90) | Leen `invitedAt` |

**Comportamiento:**

| Caso | Qué pasa |
| --- | --- |
| Sin cuenta, con correo, `active` (AC-KAN-97-01) | Confirmación → toast `business:customers.invite.sent`; la fecha de la última invitación se actualiza |
| Sin correo (AC-KAN-97-03) | El botón está y, al pulsarlo, no llama al servidor: muestra `business:customers.invite.emailRequiredError`, que dice que hay que editar el cliente. El enlace directo a "Editar cliente" se agrega cuando la ruta de KAN-91 (#122) esté en `develop` |
| Con cuenta (AC-KAN-97-04) | No se muestra la acción. Si el servidor responde `alreadyRegistered`, se muestra `business:customers.invite.alreadyRegisteredError` |
| Solo lectura (AC-KAN-97-05) | Botón desactivado y aviso `business:errors.readOnly`. Si cambia con la página abierta, el servidor responde `businessReadOnly` |
| Correo no enviado (AC-KAN-97-06) | `common:errors.unknown` (`emailNotSent`) o `common:errors.network`; la fecha no cambia |
| Menos de 24 h (AC-KAN-97-07) | Botón desactivado con `business:customers.invite.tooSoonError` y la hora desde la que se puede reenviar. Si igual llega `tooSoon` del servidor, el mismo texto |
| `blocked` (AC-KAN-97-08) | No se muestra la acción. Si se bloquea con la página abierta, el servidor responde `customerBlocked` (`business:customers.invite.blockedError`) |
| Anonimizado (KAN-98) | El servidor responde `not-found`. Ocultar la acción usa `CustomerDetail.isAnonymized`, que trae KAN-91 (#122); se agrega al hacer merge de `develop` |

**Textos** en `business.json` bajo `customers.invite.*`: acción, título y texto de la confirmación, enviar, cancelar, `sent`, `lastSent`, `emailRequiredError`, `editCustomer`, `alreadyRegisteredError`, `tooSoonError`. En `customer.json` bajo `signUp.invitation.*`: `notice`, `invalid`, `emailLocked`.

### 3.7 Despachador y funciones

- `FUNCTION_NAME.INVITE_CUSTOMER` (`inviteCustomer`) y `FUNCTION_NAME.VALIDATE_CUSTOMER_INVITATION` (`validateCustomerInvitation`) en `src/constants/firebase/FunctionName.constants.ts` y en `api/callFunction.ts`.
- `inviteCustomer` entra en `checkCallerAccess` junto a `CREATE_CUSTOMER` (dueño o `manage_customers`). Recibe un `SendCustomerInvitationEmail` armado con `readGmailCredentials`, `createGmailSendMail` y `resolveAppBaseUrl`, como `createInvitationEmailSender` de colaboradores.
- `validateCustomerInvitation` es pública, como la de colaboradores, sin reCAPTCHA: el token es de 32 bytes y no se puede adivinar.
- Las dos se registran también como `onCall` en `functions/src/index.ts` (Q8).

## 4. Tests

| Archivo | PR | Cubre |
| --- | --- | --- |
| `functions/src/customers/tests/inviteCustomer.test.ts` | 1 | Dueño y colaborador con permiso invitan; sin permiso u otro negocio → `permission-denied`; payload inválido; solo lectura; inexistente o anonimizado → `not-found`; con cuenta → `alreadyRegistered`; `blocked` → `customerBlocked`; sin correo → `emailRequired`; menos de 24 h → `tooSoon` con `retryAfterSeconds`; reenvío a las 24 h invalida la invitación anterior; correo fallido o sin credenciales → `emailNotSent`, `invitedAt` vuelve atrás y la invitación queda invalidada; **concurrencia** (dos invitaciones a la vez → un correo); idioma del dueño; enlace con el slug; solo el hash queda guardado |
| `functions/src/customers/tests/customerInvitationEmail.test.ts` | 1 | Asunto, texto y HTML en `es` y `en`; nombres escapados; enlace con `invitation` |
| `src/modules/business/features/customers/tests/CustomerInviteScreen.test.tsx` + `.page.ts` | 1 | AC-KAN-97-01, 03, 04, 05, 06, 07, 08 |
| `tests/rules/customerInvitations.rules.test.ts` (nuevo) | 1 | Nadie lee ni escribe `customerInvitations` desde el navegador. Archivo propio para no chocar con los PRs que cambian `businessCustomers.rules.test.ts` |
| `functions/src/customers/tests/validateCustomerInvitation.test.ts` | 2 | Válida; vencida, usada, invalidada, cliente ya con cuenta o anonimizado → la misma respuesta `invitationInvalid` |
| `functions/src/auth/tests/completeCustomerSignUp.test.ts` | 2 | Con token válido liga `userId` y marca `usedAt`; token inválido no crea la cuenta; correo distinto → `invalid-argument`; correo con cuenta → misma respuesta y sin ligar; el cliente cambia en el medio → cuenta creada y sin ligar; dos registros con el mismo token → solo uno liga |
| `src/modules/customer/features/customer-sign-up/tests/CustomerSignUpPage.test.tsx` | 2 | AC-KAN-97-02 y 09 en la página: aviso, correo bloqueado, token inválido, otro slug, error de red al validar |

## 5. Decisiones para revisar

| Id | Decisión | Por qué |
| --- | --- | --- |
| D1 | Colección propia `customerInvitations` con el hash del token | Mismo patrón que `collaboratorInvitations`: búsqueda directa por hash, el token nunca queda guardado y la regla es "nada desde el navegador" |
| D2 | Si el correo falla, una segunda transacción devuelve `invitedAt` e invalida la invitación | Cumple Q11 (escribir y después enviar) y AC-KAN-97-06 (la fecha no cambia), y la ventana de 24 h queda protegida dentro de la transacción |
| D3 | El idioma del correo es el del dueño del negocio | El negocio no guarda idioma y AS-10 habla del negocio, no de quien invita |
| D4 | Si al final no se puede ligar, la cuenta se queda creada sin ligar | La cuenta es válida sola; deshacerla por un cambio del negocio sería peor para la persona |
| D5 | El correo de la cuenta es el de la invitación | Abrir el enlace prueba que la persona controla ese correo; con otro correo esa prueba no vale |
| D6 | Una cuenta que ya existía con ese correo no se liga | Mantiene la respuesta igual (AS-4) y no liga una cuenta que puede ser de otro rol. Si el equipo lo quiere, puede ser otra historia: ligar al iniciar sesión con el enlace |
| D7 | Los helpers de token, fechas e idioma se importan de `collaboratorHelpers` sin moverlos; solo `fillTemplate` pasa a `functions/src/shared/mail/` porque no estaba exportado | Reutilizar sin tocar el código de colaboradores más que un import |
| D8 | Se puede invitar otra vez después de 24 h aunque la invitación anterior siga vigente; la anterior se invalida | Solo un enlace válido por cliente a la vez |

## 6. División en PRs

Tres PRs de la misma historia, cada uno con su rama desde `develop` (sin apilar). Al medir el código, invitar pasaba de ~2000 líneas, así que se separó en servidor y pantalla:

| PR | Rama | Contenido | Tamaño |
| --- | --- | --- | --- |
| 1 | `KAN-97-invitar-cliente` | Spec y servidor: `inviteCustomer`, el correo, el despachador, la regla y sus pruebas (§3.1 … §3.4, §3.7) | ~1550 líneas |
| 2 | `KAN-97-invitar-cliente-pantalla` | La acción del perfil (§3.6) | ~970 líneas |
| 3 | `KAN-97-registro-con-invitacion` | `validateCustomerInvitation`, el token en `completeCustomerSignUp`, la página de registro (§3.5) | ~1000 líneas |

- Los PRs 1 y 2 traen la misma línea `INVITE_CUSTOMER` en `src/constants/firebase/FunctionName.constants.ts`, así que se mezclan sin conflicto. El 2 solo sirve de verdad cuando el 1 está en `develop`.
- El PR 3 trae su propia copia idéntica de las constantes de la invitación (`CustomerInvitation.constants.ts` y `CUSTOMER_INVITATIONS`), así no depende del 1 para compilar.
- Mientras el 3 no esté mergeado, el enlace del correo abre el registro del negocio, pero todavía no liga la cuenta.
- El enlace directo "Editar cliente" de AC-KAN-97-03 usa la ruta de #122 (KAN-91) y se agrega cuando #122 esté en `develop`.
