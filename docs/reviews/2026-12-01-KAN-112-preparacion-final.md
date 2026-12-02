# Reporte de Auditoría — KAN-112: información y horarios públicos

## 1. Resumen ejecutivo

Rama `KAN-112-delivery-final-20261201` contra `develop` en `6f6fbef0c33f084b7bc726f70d42d85420e636e9`.
Dictamen técnico: **BLOQUEADO para publicación** (sin defectos propios demostrados en el frontend). Publicación pendiente de resolver o autorizar expresamente el nuevo fallo KAN-88 y de ratificación humana D1/D2/D3 y autorización posterior del usuario. Ninguna aprobación de SPEC se inventa; no se modifica ningún criterio de aceptación.

Se recuperaron 38 archivos originales (14 modificados y 24 no versionados) desde el candidato `59ebc7b4`. Se añade la SPEC de preparación y este reporte, y se completan JSDoc propios. El original conserva índice, cambios y HEAD; no se importan merges ni catálogo de KAN-113.

## 2. Verificaciones automatizadas

| Control | Resultado |
| --- | --- |
| diff | exit 0; 0.23 s |
| format-own | exit 0; 1.27 s |
| format | exit 0; 20.56 s |
| lint | exit 0; 94.46 s |
| lint-focused | exit 0; 8.77 s |
| types | exit 0; 22.72 s |
| build | exit 0; 38.45 s |
| focused | exit 0; 46.38 s |
| general | exit 0; 591.21 s |
| Focalizadas | Tests  106 passed (106) |
| Generales | Tests  1296 passed (1296) |
| rules | exit 0; Tests  135 passed (135); 31.63 s |
| functions | exit 1; 324/325 (FAIL, AC-KAN-88-06); 116.75 s |
| E2E/Chromium focalizados | 4/4 escenarios ES/EN × 1440/390; claro/oscuro, zona de dispositivo Asia/Tokyo y negocio America/Costa_Rica, columnas/apilado y normalización codificada conservando query/hash |

Node 22.16.0, dos workers para la suite de frontend por recursos disponibles (no se supera el máximo recomendado de cuatro), un worker en Rules/Functions y servicios secuenciales. Functions se compiló antes de iniciar emuladores, conforme a las lecciones del repositorio. Las pruebas E2E son los escenarios Playwright reutilizados desde evidencia anterior, ejecutados sobre Vite del worktree nuevo; no se afirma haber ejecutado toda la suite global npm run test:e2e. Configuración y puertos de emuladores externos al repositorio; fixtures aislados copiados del conjunto de pruebas anterior, sin modificar esos datos ni producción. No se utiliza un frontend de demostración.

Logs, tiempos, configuración y capturas: `C:/tmp/booking-kan112-final-evidence-20261201`.

## 3. Cumplimiento de skills

- Arquitectura: información y horarios presentacionales, ViewModel con lógica, contratos de props/contexto y JSDoc; componentes menores de 80–100 líneas.
- Estilo/componentes: funciones flecha y tipos explícitos, controles comunes, sin botones, inputs o modales paralelos.
- Constantes/tema: constantes semánticas congeladas, límite dos igual a KAN-64; clases semánticas, mismo diseño aprobado claro/oscuro.
- Consultas/roles: query pública existente por slug normalizado, una lectura compartida por Outlet; sin consultas de Business que escriben zona durante lectura. Adaptador Zod excluye campos privados, valida horarios opcionales y zonas; no hay writes ni cambios de autorización.
- i18n: ES/EN completos y todas las hojas del develop actual conservadas. HH:mm es hora local del negocio; UTC solo ancla de formateo Intl. Sin inferencias de zona ni horarios inventados.
- Pruebas: estados, reintento, días cerrados/partidos, configuración ausente/inválida, intercambio de negocios, ES/EN, rutas estáticas, slug codificado y una sola consulta.
- Git: nueva rama desde origin/develop, delta propio exclusivo, sin merge, rebase, hooks alterados, timeouts/aserciones modificados ni --no-verify. Graphify no disponible: búsquedas y comparaciones dirigidas.

## 4. Criterios y decisiones pendientes

| Criterio | Evidencia/observación |
| --- | --- |
| AC-KAN-112-01/04 | Nombre/logo en Navbar una sola vez; descripción e información/horarios lado a lado, HH:mm del negocio y zona explícita; prueba dispositivo Tokyo. D2 pendiente de ratificación de composición. |
| AC-KAN-112-02/10 | No encontrado/pending/rejected usan la clave heredada layout.businessNotFound. D1: discrepancia literal frente a common:errors.notFound, no se oculta. |
| AC-KAN-112-03 | Loading, error y reintento del Layout conservados y probados. |
| AC-KAN-112-05 | Logo/descripcion ausentes se ocultan sin placeholders vacíos. |
| AC-KAN-112-06 | Un aviso central de negocio inactivo/suspendido, sin nueva acción de reserva; usa layout.business.unavailable frente a la clave de SPEC: D1 pendiente. |
| AC-KAN-112-07/08/09 | Rutas públicas existentes, case normalization codificada sin loop, subruta/query/hash y prioridad estática; aislamiento entre negocios probado. |

D3: ratificar explícitamente la degradación conservadora de configuración incompleta/inválida: horario no disponible y perfil visible, bloque horario inválido completo descartado; días omitidos de un bloque válido son cerrados. No se decide rescatar días ni inventar una zona. Ver alternativas y consecuencias en `docs/specs/2026-12-01-KAN-112-preparacion-final.md`. La SPEC canónica sigue Draft. backlog-to-spec exige aprobación del equipo en el PR para Ready; permite preparación con SPEC previa y no impone un PR documental separado. Los commits locales no implican ratificación ni permiso para publicar.

## 5. Seguridad, Functions y regresiones

Los 180 archivos functions/src, Rules de Firestore/Storage, api/callFunction y configuración/lock de Functions son idénticos al develop actual. KAN-199 y restricciones recientes se conservan sin ampliar permisos. Se preservan Navbar/Footer de KAN-107, registro Customer y banner de verificación de correo recibido en develop; no se modifica su autenticación.

El commit oficial 4c1ee369 recibido de develop define 20000 ms para dos casos concurrentes de KAN-144, con las mismas aserciones. No es un aumento realizado por KAN-112. El resultado actual de Functions figura en la tabla; los anteriores 209/211 (KAN-144-06/07) permanecen históricos y no se presentan como una ejecución actual. Si la ejecución actual pasa no demuestra corrección definitiva de toda intermitencia, incluido el riesgo compartido AC-KAN-59-07. La excepción del líder transmitida el 2026-11-30 se conserva como antecedente; no es necesario utilizarla para declarar verde una ejecución que realmente pasó, ni cubre fallos nuevos o propios.

## 6. Alcance y composición con PR #129

Archivos compartidos identificados (sin incorporar catálogo):

- `src/app/router/tests/appRoutes.test.tsx`
- `src/domain/business/Business.interface.ts`
- `src/domain/business/BusinessPublicProfileDocument.schema.ts`
- `src/i18n/locales/en/customer.json`
- `src/i18n/locales/es/customer.json`
- `src/modules/customer/customer.routes.tsx`
- `src/modules/customer/features/business-home/BusinessHomePage.tsx`
- `src/modules/customer/features/business-home/hooks/useBusinessHomeViewModel.ts`
- `src/modules/customer/features/business-home/index.ts`
- `src/modules/customer/features/business-home/models/BusinessHomeViewModel.interface.ts`
- `src/modules/customer/features/business-home/models/index.ts`
- `src/modules/customer/features/business-home/specs/SPEC.md`
- `src/modules/customer/features/business-home/tests/BusinessHomePage.page.ts`
- `src/modules/customer/features/business-home/tests/BusinessHomePage.test.tsx`

El PR que se actualice después de fusionar el primero deberá componer BusinessInformationSection + PublicServiceCatalogSection (h2), conciliar el hook/modelo privados con el mismo nombre, exports y pruebas de página, unir campos businessHours/timeZone y currency opcional, y preservar ambas hojas de traducción y ratificaciones de SPEC por historia. El catálogo podrá reutilizar el Outlet; no se elimina información al montar catálogo ni se copia su implementación en KAN-112. Son riesgos de integración futuros, no implementaciones añadidas aquí.

## 7. Cierre

No se identifican defectos funcionales propios del frontend tras las verificaciones; Functions conserva un fallo adicional sin excepción autorizada para KAN-88. Observaciones documentales D1/D2/D3 pendientes impiden declarar lista la publicación sin la ratificación solicitada. No push, PR, merge, despliegue o producción. Confirmación de preservación y commits locales en el estado final externo y en el informe entregado al usuario.

## 8. Nuevo fallo pendiente de Functions: KAN-88

Candidato: **324/325, FAIL**, AC-KAN-88-06 en functions/src/customers/tests/createCustomer.test.ts:294, dos creaciones con el mismo telefono. Tiempo observado 5025 ms frente al limite original 5000 ms. KAN-144-06 y el caso de un recurso KAN-144-07 pasaron en 3211/2888 ms; todo el archivo KAN-144 paso. No se cambia ningun timeout ni asercion.

Baseline limpio 6f6fbef0: **325/325 PASS**. Tres ejecuciones focalizadas predeterminadas por filtro AC-KAN-88-06 (incluyen cinco casos cada una, con la concurrencia entre ellos) tambien pasaron; los demas catorce casos quedaron fuera de ese filtro, no fueron excluidos de la suite completa. El fallo nuevo no se reprodujo en estas cuatro ejecuciones del baseline. No se afirma reproduccion fuera de KAN-112 ni causa raiz confirmada.

Los 180 archivos de Functions, configuracion, backend y dependencias son identicos. El caso solo depende del backend; no hay evidencia de una regresion causada por la UI, pero una ejecucion favorable del baseline no borra el fallo. Hipotesis pendiente: variabilidad del emulador/contencion de transacciones. Requiere investigacion del propietario KAN-88 (historial: mitsuogui) o decision explicita del lider; la excepcion anterior de KAN-59/KAN-144 NO se extiende automaticamente a KAN-88.

El wrapper de emuladores termino con exit 0, pero el subproceso Functions registro exit 1; la fuente de verdad es security-results.json y functions.log. Se conserva FAIL, no se usa el wrapper como aprobacion global. Logs de baseline, tres focalizadas y tiempos: KAN-88-diagnostic.json y baseline-results.json en la carpeta de evidencia. No se repiten mas suites para buscar verde.

Las cuatro puertas git-workflow, Rules, build y cuatro E2E propios pasaron. git-workflow no incluye Functions entre sus cuatro puertas; los commits locales de preparacion estan permitidos con SPEC previa, sin ratificarla ni publicar. El nuevo fallo adicional y D1/D2/D3 impiden declarar la entrega publicable.
