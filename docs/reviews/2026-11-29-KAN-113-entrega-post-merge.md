# Reporte de Auditoria - KAN-113: catalogo publico

## 1. Resumen ejecutivo

- Rama: `KAN-113-delivery-post-merge-20261129`, base de integracion `b09939f7208dd10722e090b4a5bc37d5346db7fb`.
- Veredicto: **BLOQUEADO**.
- Archivos exclusivos analizados: 41 (39 recuperados y dos documentos actuales).
- Recuperacion selectiva de los 39 archivos exclusivos del 25/11, mas la especificacion de entrega y este reporte. Sin historias ajenas ni otra demo.
- Pagina, tarjetas, catalogo, consultas, mapper, ViewModel y moneda conservan el codigo/diseno aprobado (compatibility-proof.json).
- KAN-199 y KAN-107 integradas; rutas y traducciones KAN-123, KAN-124 y banner de verificacion KAN-126 preservados. La rama se creo sobre fa69a5b y se integro el avance concurrente b09939f antes de repetir controles.

## 2. Verificaciones automatizadas

| Comando | Estado | Evidencia |
| --- | --- | --- |
| `git diff --check` | PASS | 0.12 s |
| `Prettier archivos propios` | PASS | 0.7 s |
| `npm run format:check` | PASS | 11.47 s |
| `npm run lint` | PASS | 98.03 s |
| `ESLint focalizado` | PASS | 9.69 s |
| `npm run typecheck` | PASS | 21.38 s |
| `npm run build` | PASS | 36.72 s |
| `Vitest focalizado (maxWorkers=2)` | PASS | Test Files  11 passed (11); Tests  105 passed (105) |
| `Vitest general (maxWorkers=2)` | PASS | Test Files  168 passed (168); Tests  1202 passed (1202) |
| `Firestore/Storage Rules (maxWorkers=1)` | PASS | Test Files  10 passed (10); Tests  121 passed (121) |
| `Functions (maxWorkers=1)` | FAIL | Test Files  1 failed / 21 passed (22); Tests  1 failed / 250 passed (251) |
| Functions develop b09939f limpio | FAIL | 250/251, AC-KAN-144-07 por timeout |
| E2E originales KAN-113 | PASS | 2/2, 11.8 s |
| Chromium: cursores/mobile/moneda | PASS | Ver browser-results.json y capturas |

Functions candidato: Test Files  1 failed / 21 passed (22); Tests  1 failed / 250 passed (251). Fallo AC-KAN-59-07 en functions/src/services/tests/deleteService.test.ts:400: Promise.allSettled de dos eliminaciones concurrentes supera 5000 ms, sin fallo observado de las aserciones de exclusividad. Base b09939f exacta, comparacion unica y emulador nuevo: Test Files  1 failed / 21 passed (22); Tests  1 failed / 250 passed (251). En esa base fallo AC-KAN-144-07 (functions/src/bookings/tests/createBookingRevalidation.test.ts:245); AC-KAN-59-07 paso en 3427 ms. KAN-144-06/07 pasaron en el candidato (3562/3321 ms). Se reprodujo un control Functions fallido en develop limpio, pero NO el mismo caso AC-KAN-59-07. No afirmar regresion del catalogo ni fallo determinista de KAN-59. Los 138 archivos functions/src y configuracion son identicos a la base. Contencion/reintentos de transacciones es una hipotesis, no una causa raiz demostrada para este timeout: revisar functions/src/services/deleteService.ts:47 con el responsable KAN-59, y el fallo conocido con KAN-144. Candidato ejecuto Functions despues de Rules; base ejecuto solo Functions sobre emulador nuevo, limitacion para atribuir tiempos. No se modificaron limites/aserciones ni se repitieron suites buscando verde. No completar el merge local con controles obligatorios fallidos.

Evidencia: `C:/tmp/booking-kan113-delivery-evidence-20261129-b09939f`.
Node 22.16.0; dos trabajadores frontend y uno seguridad; suites/emuladores secuenciales, puertos y TEMP exclusivos. Proyecto demo-booking-system, sin credenciales productivas ni despliegues. Chromium importa una copia de fixtures locales existentes; no se ejecutan seeds ni se escribe en emuladores anteriores.
El navegador integrado no pudo conectarse; se uso Chromium headless con Playwright. Los dos E2E pertenecen al worktree real. El complemento externo comprueba cursores/mobile/moneda, sin reimplementar UI.

## 3. Skills y criterios

- component-architecture: View/ViewModel y modelos tipados; Card, Button, Pagination y ViewStateSwitch comunes.
- code-style-standards: flechas, nombres descriptivos y contratos; lint global/focalizado y tipos verificados.
- component-standards: sin controles ad hoc. Sin callback real, tarjeta informativa; con onServiceClick, boton extendido, aria-haspopup, Enter/Space, hover/focus visible.
- constants-standards: PAGE_SIZE=9 y opciones de scroll/reduced-motion centralizadas e inmutables.
- dynamic-theming-standards e i18n-standards: tokens semanticos, ES/EN e Intl; capturas escritorio/movil/oscuro. Sin default monetario.
- api-query-standards y auth-and-roles: queries businesses/{id}/services, ACTIVE, orderBy name, limite 10 y cursor; keys incluyen tenant/cursor/tamano; no se muestra placeholder de otro tenant.
- state-management: cache TanStack por slug; solo catalogo desactiva refetchOnMount duplicado, sin cambiar el default de otros consumidores.
- unit-testing-standards: Page Objects, carga/error/reintento/vacio, ES/EN, moneda, aislamiento, cursores y DTO invalidos.
- git-workflow: sin push, PR, merges, hooks desactivados ni controles omitidos. Commit condicionado a todos los resultados exigidos.

AC-KAN-113-01/02: activos y campos publicos validados. Precio obligatorio invalido descarta solo ese DTO; moneda ausente/invalida muestra no disponible, sin inventar USD/CRC.
AC-KAN-113-03/05: error/reintento y vacio conservados.
AC-KAN-113-04: cursores reales, nueve documentos examinados mas anticipacion, anterior/siguiente; 26 servicios sin duplicaciones. El ultimo documento examinado conserva cursor aunque sea invalido; pagina totalmente descartada puede avanzar/volver. El agregado cuenta activos incluidos invalidos; no se escanea la coleccion para rellenar nueve validos.

## 4. Alcance, seguridad e integracion

- Firestore/Storage Rules, backend Vercel, 138 archivos de Functions y configuracion identicos a la base. Permisos KAN-199/KAN-77 y campos administrativos sin cambios.
- Navbar, Footer, Layout, estados, reintento y rutas actuales conservados; solo index route cambia placeholder por catalogo.
- Locales: solo hojas businessHome.catalog recuperadas sobre JSON actuales; traducciones ajenas preservadas.
- Se conservan diez indices y fieldOverrides; se agrega una unica entrada COLLECTION services(status ASC, name ASC), sin reformatear indices ajenos. Coordinar despliegue y esperar READY en entorno autorizado; emulador no demuestra indice publicado.
- KAN-112 no se copia: tras su merge, componer BusinessInformationSection y PublicServiceCatalogSection (h2); renombrar solo hook/modelo privado del catalogo que colisiona con informacion y consumir perfil del Outlet. No sobrescribir una historia ni duplicar queries.
- KAN-114 fuera del diff: onServiceClick(serviceId), headingLevel y DTO conservados. Su parche exclusivo pasa git apply --check excluyendo dos locales; contextos ES/EN necesitan conciliacion. Preparar PR de detalle tras merge de catalogo.
- KAN-135, disponibilidad, reservas y riesgo heredado de negocios/slugs fuera de alcance.

## 5. SPEC-first y pendientes

La SPEC canonica src/modules/customer/features/business-home/specs/SPEC.md precede a esta implementacion y sigue Draft. Los checkpoints se conservan fechados. docs/specs/2026-11-29-KAN-113-entrega-post-merge.md documenta adaptacion/contratos reales; no se afirma ratificacion humana.
Nueve elementos y anterior/siguiente corresponden al diseno validado, en vez de la suposicion antigua load more/default-page-size. Confirmar estas decisiones y moneda opcional en code review.
Graphify no disponible: se usaron busquedas dirigidas, contratos y pruebas.
Sin defectos funcionales propios adicionales comprobados que justifiquen alterar el diseno. Indice remoto, revision humana y cualquier FAIL siguen pendientes antes de publicar/integrar. Este reporte no autoriza despliegues ni merges.

## 6. Estado local y preservacion

Los commits 7ae6468 (documentacion) y f50abd5 (funcionalidad) se crearon despues de pasar todos los controles sobre fa69a5b: 1179 generales, 118 Rules, 232 Functions y 2 E2E. El avance concurrente b09939f se integro sin conflictos pero NO se completo su merge, porque la nueva validacion de Functions fallo. HEAD sigue f50abd5; MERGE_HEAD apunta a b09939f. Es un merge nuevo exclusivamente de este candidato, no un merge historico ajeno. Se conservan los cambios y no se realizan mas commits, push ni PR. La comparacion por hashes de los 37 worktrees preexistentes no encontro cambios; los caches ignorados de dependencias compartidas quedan fuera de esa afirmacion.

## Avance remoto posterior no integrado

La comprobacion final encontro origin/develop en 30cfe957531cb9b8598fba63f8f9a07d5463a06e (KAN-90, KAN-125 y KAN-127), posterior a la base probada b09939f7208dd10722e090b4a5bc37d5346db7fb. No se integra otro avance ni se completa el merge propio mientras Functions falle. Esta evidencia NO valida el ultimo HEAD remoto. KAN-90 agrega dos indices bookings y currency opcional a BusinessGate (mismo campo del negocio, sin default); deben preservarse al sincronizar. Conciliar tambien locales y nuevas restricciones Rules del ultimo develop, sin sobrescribirlos con la preparacion. El candidato no esta listo para PR contra ese ultimo HEAD.

La comprobacion final de preservacion confirma HEAD, indice, MERGE_HEAD y contenido de archivos identicos en los 37 worktrees. Las diferencias iniciales de hash de diff en tres worktrees fueron falsos positivos: tras fetch, Git amplio sus abreviaturas de siete a ocho caracteres; se reprodujeron exactamente ambos hashes con --abbrev=7/8. Evidencia: diff-abbreviation-proof.json. No se alteraron los cambios staged de KAN-135.
