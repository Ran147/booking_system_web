# Reporte de auditoria - KAN-113: entrega independiente

## Resumen ejecutivo

- Rama KAN-113-final-preparation-20261125 contra develop 0ecb7e74b0ec37753555272e6f2ec0bb179ea87d.
- Veredicto: BLOQUEADO para commit y publicacion por controles globales heredados. Los controles focalizados propios pasan.
- Recuperacion selectiva de 0b169ec, 465861d, 439238f y preparacion visual aprobada. No se copia el merge pendiente ni commits de KAN-112/114/135.
- PR #54 y #73 permanecen OPEN / CHANGES_REQUESTED y sin modificaciones.

## Verificaciones

| Control | Resultado |
| --- | --- |
| Format | Pasa |
| Lint focalizado | Pasa |
| Typecheck | Pasa |
| Build | Pasa, con advertencias heredadas de chunks |
| Pruebas focalizadas | 79 pasan, nueve archivos |
| Suite general, cuatro workers | 997 pasan, 149 archivos; repeticion final despues del ajuste de mensaje tambien aprobada |
| Firestore/Storage Rules | 91 pasan y cuatro fallan; mismo resultado en develop limpio de igual HEAD |
| Lint global | Siete errores import-x/order, mismos archivos y reglas en develop limpio |
| E2E originales | Dos pasan, sin globalSetup ni seeds |
| Chromium focalizado | 26 servicios en paginas 9/9/8, sin duplicados, regreso de cursores, movil y moneda ausente |
| Diff-check | Pasa |

## Criterios y arquitectura

- AC-KAN-113-01/05: consulta businesses/{businessId}/services con estado active y orderBy name, proyeccion Zod de campos publicos. No existen endpoints ni datos hardcodeados nuevos.
- AC-KAN-113-02/03: carga, error de red, reintento y vacio conservados; se reutiliza el perfil publico cacheado, sin refetch al montar el catalogo. La informacion general de KAN-112 sigue fuera de esta rama y se compondra posteriormente.
- AC-KAN-113-04: limite 10 para nueve documentos visibles y uno de anticipacion; cursor sobre el ultimo documento examinado, no sobre el ultimo DTO valido. Sin escaneo completo ni paginacion cliente de coleccion completa.
- Se descartan DTO invalidos individualmente. Incluso una pagina completamente descartada conserva siguiente/anterior y muestra un mensaje especifico de pagina, sin afirmar que el negocio entero carece de servicios. El conteo agregado refleja documentos activos, incluidos los invalidos descartados; no representa un conteo validado del lado cliente.
- Moneda opcional solo desde BusinessPublicProfile.currency; sin default USD/CRC. Valor ausente, invalido o no interpretable muestra Precio no disponible. Un servicio cuyo precio obligatorio no valida se descarta, evitando mostrar valores inventados. El DTO externo PublicService conserva su precio numerico para compatibilidad de KAN-114.
- View/ViewModel separados, modelos documentados, componentes comunes, tokens semanticos y ES/EN. Se preservan las clases visuales originales de tarjetas y grid; nueve por pagina es una constante exclusiva del catalogo y no modifica PAGINATION ni el selector.
- Tenant forma parte de query keys y ruta de coleccion. Placeholder de otra consulta no se muestra, se reinician cursores al cambiar negocio y se bloquea paginacion mientras se consulta.

## Correcciones propias

1. El mapper original lanzaba una excepcion ante un DTO invalido y hacia fallar toda la pagina. Ahora usa safeParse y el fetch descarta ese documento. Pruebas nuevas cubren ultimo documento invalido como cursor, pagina entera descartada y avance/regreso sin perder navegacion. Las pruebas existentes siguen validando que un servicio inactivo nunca se muestra.
2. La proyeccion de moneda preserva la ausencia del campo en perfiles antiguos y tolera un valor opcional mal formado sin ocultar una identidad valida; el resolver recibe null explicitamente cuando falta. Se mantiene la ausencia de defaults.
3. Se corrigio el comentario Demo-only de la constante recuperada: es una politica real del catalogo aprobada por el usuario. No se altero su valor nueve.

## Dependencia de KAN-114 y otras historias

PublicServiceCatalogSection expone onServiceClick(serviceId) y headingLevel. PublicServiceCard conserva su boton extendido, hover, foco, Enter y Space cuando existe un propietario real de detalle. Sin callback las tarjetas permanecen informativas: no hay controles muertos ni modal simulado. Las pruebas cubren ambas configuraciones.

KAN-114 conecta su PublicServiceCatalogWithDetails y su ViewModel propietario mediante ese callback; su adaptador de detalle es independiente del mapper interno de pagina. No se importan consultas, traducciones ni componentes de detalle aqui, por lo que no hay ciclo de dependencias. Primero integrar KAN-113; luego recuperar solo el delta de detalle sobre esta base, preservando el nuevo descarte y paginacion del catalogo.

KAN-112 y KAN-113 comparten BusinessHomePage: al integrarlas se debe componer BusinessInformationSection y PublicServiceCatalogSection (headingLevel h2) en ese punto, sin sustituir una historia por otra. No se modifica la preparacion final de KAN-112. Navbar y selector avanzado tampoco son dependencias de publicacion funcional del catalogo.

## Indice y despliegue pendiente

Unico indice semantico agregado: collectionGroup services, queryScope COLLECTION, status ASC y name ASC. Los indices previos y fieldOverrides conservan sus valores. Prettier puede expandir objetos existentes sin cambio semantico. No se desplego nada. El equipo debe desplegar este indice al entorno autorizado y esperar su estado READY antes de probar consultas en dicho entorno. El emulador no acredita disponibilidad del indice desplegado.

## Bloqueos heredados reproducidos

- Lint: functions/src/billing/tests/validateSignUpLink.test.ts (1), src/components/common/password-input/PasswordInput.tsx (2), src/modules/business/features/business-profile/components/BusinessProfileForm.tsx (3), src/modules/business/features/services/tests/ServiceDiscountsPage.test.tsx (1). Regla import-x/order. Evidencias lint-global.log y develop-lint.log.
- Rules: tests/rules/businesses.rules.test.ts (KAN-33: servicio con negocio pendiente, KAN-40: suscripcion); tests/rules/planCheckouts.rules.test.ts (KAN-25: acceso/toma de slug); tests/rules/users.rules.test.ts (US-33: creacion cliente de perfil). Se esperaba denegar y se permitio. Mismos cuatro casos en candidate-rules.log y develop-rules.log. No se modifican reglas, pruebas ni write paths.
- git-workflow seccion 3 exige pasar format:check, lint, typecheck y test:run con cero errores antes de commit. No se fuerza commit, no se omiten hooks ni cambia la politica. Corregir imports en su alcance propio y repetir controles. Resolver Rules antes de declarar entrega totalmente verde y esperar espacio dentro del limite de dos PR.

## Alcance y preservacion

La rama parte directamente de develop y no contiene nuevos commits. Cambios locales sin staging. Documentacion historica recuperada identifica su base de entonces; la especificacion de 2026-11-25 y este informe son el estado actual.

Se usan exclusivamente datos de prueba preexistentes de Firestore local (48083), solo lecturas. No hay datos nuevos ni seeds en el repositorio, escrituras productivas, cambios de credenciales ni despliegues. Las comprobaciones de navegador usan Chromium local; la conexion integrada habia fallado. Evidencias externas en C:/tmp/booking-kan113-final-evidence-20261125. No se construye otra demo.

La comparacion de los 33 worktrees preexistentes no detecta cambios en HEAD, indice, MERGE_HEAD, diffs ni archivos. El merge original sigue pendiente.

## Estado original

```json
{
  "head": "439238fdc38cb6ce1d0d86d6d28e42433c587d70",
  "branch": "KAN-113-visual-preparation-20261122",
  "mergeHead": "02019d44fc101280766e49f7a3218fbe9d48661b",
  "staged": 355,
  "unstaged": 15,
  "untracked": 16
}
```

## Inventario exclusivo respecto a develop

- `docs/reviews/2026-11-25-KAN-113-entrega-independiente.md`
- `docs/specs/2026-11-16-KAN-113-catalogo-publico.md`
- `docs/specs/2026-11-22-KAN-113-visual-transfer.md`
- `docs/specs/2026-11-25-KAN-113-entrega-independiente.md`
- `e2e/public-service-catalog.spec.ts`
- `firestore.indexes.json`
- `src/app/router/tests/appRoutes.test.tsx`
- `src/domain/business/Business.interface.ts`
- `src/domain/business/BusinessPublicProfileDocument.schema.ts`
- `src/i18n/locales/en/customer.json`
- `src/i18n/locales/es/customer.json`
- `src/modules/customer/customer.routes.tsx`
- `src/modules/customer/features/business-home/BusinessHomePage.tsx`
- `src/modules/customer/features/business-home/api/PublicServiceDocument.schema.ts`
- `src/modules/customer/features/business-home/api/fetchPublicServicePage.ts`
- `src/modules/customer/features/business-home/api/index.ts`
- `src/modules/customer/features/business-home/api/publicServiceQueryKeys.ts`
- `src/modules/customer/features/business-home/api/usePublicServicePageQuery.ts`
- `src/modules/customer/features/business-home/components/PublicServiceCard.tsx`
- `src/modules/customer/features/business-home/components/PublicServiceCatalog.tsx`
- `src/modules/customer/features/business-home/components/PublicServiceCatalogSection.tsx`
- `src/modules/customer/features/business-home/constants/PublicServiceCatalog.constants.ts`
- `src/modules/customer/features/business-home/constants/index.ts`
- `src/modules/customer/features/business-home/hooks/useBusinessHomeViewModel.ts`
- `src/modules/customer/features/business-home/index.ts`
- `src/modules/customer/features/business-home/models/BusinessHomeViewModel.interface.ts`
- `src/modules/customer/features/business-home/models/PublicService.interface.ts`
- `src/modules/customer/features/business-home/models/PublicServiceCard.model.ts`
- `src/modules/customer/features/business-home/models/PublicServiceCatalog.model.ts`
- `src/modules/customer/features/business-home/models/PublicServiceCatalogSection.model.ts`
- `src/modules/customer/features/business-home/models/index.ts`
- `src/modules/customer/features/business-home/tests/BusinessHomePage.page.ts`
- `src/modules/customer/features/business-home/tests/BusinessHomePage.test.tsx`
- `src/modules/customer/features/business-home/tests/PublicServiceCard.page.ts`
- `src/modules/customer/features/business-home/tests/PublicServiceCard.test.tsx`
- `src/modules/customer/features/business-home/tests/fetchPublicServicePage.test.ts`
- `src/modules/customer/features/business-home/tests/resolveCatalogCurrency.test.ts`
- `src/modules/customer/features/business-home/utils/resolveCatalogCurrency.ts`
- `src/modules/customer/layout/api/useBusinessPublicProfileBySlugQuery.ts`
