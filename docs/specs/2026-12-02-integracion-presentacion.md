# Integración funcional para presentación del 3 de diciembre

Base origin/develop 6f6fbef0; rama aislada demo/presentacion-20261203. Autorización del usuario: combinar implementaciones reales terminadas, crear commits y push normal de esta rama; sin PR tercero, merges protegidos ni despliegues manuales. Esta especificación precede a las adaptaciones de código de integración.

## Alcance

Conservar historial remoto KAN-113 39390444 y KAN-112 91411b79. Componer información y catálogo sin duplicar consultas/identidad; perfil público une currency y businessHours/timeZone. Renombrar solo el ViewModel privado del catálogo. Conservar pruebas de ambas historias en suites separadas y agregar regresión de composición. Mantener Navbar/Footer/banner y rutas actuales de develop, D1/D2/D3 y ratificación KAN-113, sin aprobar historias hermanas.

Recuperar el delta exclusivo KAN-114 revisado, sin sobrescribir catálogo. Recuperar selectivamente KAN-135 desde la preparación de reservas, comparándola con el original staged y contratos actuales. Integrar solo dependencias reales. Modal de detalle y selección de reserva son historias diferentes; el enlace entre ambos debe conservar serviceId y autenticación existente sin crear endpoints. Disponibilidad y checkout ya existentes no se reimplementan; se prueban hasta donde permitan sus contratos reales. Otras ramas de navegación se auditan sin incorporarlas si arrastran base antigua o historias ajenas.

## Criterios de integración

- Perfil público muestra información/horarios y catálogo simultáneamente; identidad una sola vez y una consulta de perfil por negocio.
- Catálogo conserva nueve servicios por cursor, orden, estados, DTO inválidos y moneda opcional segura.
- Detalle revalida al abrir, maneja eliminado/inactivo/red, foco/Escape/cierre, duración/imagen/precio y ES/EN.
- Selección de reserva única con serviceId, borrador por negocio/usuario, limpieza al cambiar servicio y retorno seguro desde disponibilidad.
- Rutas, Navbar, Footer y guardas de roles mantienen comportamiento actual; no writes productivos ni cambios de Rules/Functions ajenas.
- Chromium verifica el recorrido real, paginación, modal, selección, disponibilidad/retorno, móvil/escritorio y ES/EN. Lo que no se pueda demostrar queda explícitamente parcial o excluido.
- Pasan formato, lint, tipos y suite general antes de commits/publicación; ejecutar además build, Rules, Functions y E2E integrados con servicios aislados secuenciales. Resultados fallidos se conservan sin ampliar límites ni aserciones.

## Datos y operación

Ningún despliegue de índices/Rules/Functions. Confirmar índice services(status ASC,name ASC), comprobar preview si aparece y sus dependencias sin escribir a producción. Si no hay backend staging autorizado, ejecutar el código real con emuladores aislados y fixtures canónicos del repositorio, sin modificar reservas de otros entornos. Documentar exactamente su arranque y limitaciones; los fixtures no sustituyen implementaciones.

## Historial y trazabilidad

Los 12 conflictos iniciales de KAN-112/KAN-113 se registran en la evidencia externa. Se resuelven por composición/unión de campos/locales/exports y conservación de ambas suites, nunca aceptando una rama completa indiscriminadamente. La rama de presentación es una integración explícitamente autorizada, excepción de alcance al PR individual; los PR #129/#130 y sus worktrees no cambian. Los archivos recuperados sin commit conservan procedencia, inventario y hashes del origen.

## Estado y trazabilidad

Documento tecnico de composicion; Status: Draft. No crea una epica, claves PROP ni criterios AC duplicados. Las SPEC canonicas del backlog permanecen en sus carpetas y sus IDs no cambian. El alcance conjunto fue autorizado por el usuario para esta rama; Ready de cada historia requiere aprobacion del equipo en su PR.

| Historia | Criterios canonicos / happy y error | Pruebas de composicion o regresion |
| --- | --- | --- |
| KAN-112 | Informacion, horas validas, ausencias, no encontrado y red; SPEC business-home | BusinessHomePage.test.tsx, BusinessHoursSection.test.tsx, PresentationComposition.test.tsx |
| KAN-113 | Catalogo activo, cursores, moneda opcional, DTO invalidos y red; SPEC business-home | PublicServiceCatalogIntegration.test.tsx, pruebas de API/esquemas, public-service-catalog.spec.ts |
| KAN-114 | Detalle, revalidacion, eliminado/desactivado y error; SPEC business-home | PublicServiceDetailsIntegration.test.tsx, fetchPublicServiceDetail.test.ts, public-service-details.spec.ts |
| KAN-135 | Seleccion unica/preseleccion, negocio ajeno, seleccion invalida y red; SPEC service-selection | ServiceSelectionStep/Access/Route tests, service-selection.spec.ts |
| KAN-96/107/108/110 | Seccion activa, rutas anidadas, Drawer, sesion y retorno | CustomerNavigationMenu/Sections/Home/BookingsCurrent tests |

Actores: visitante lee datos publicos; CUSTOMER/CLIENT autenticado accede al flujo existente mediante RequireRole. No se agregan campos ni permisos productivos. No se resuelven preguntas BLOCKED del backlog.

Fuera de alcance: nueva seleccion avanzada de colaborador (AC-KAN-135-13 parcial), aprobacion de historias hermanas, despliegues, nuevo backend de staging, escrituras productivas y cambios de historias ajenas. Son exclusiones de esta integracion, no decisiones nuevas de Deferred del MVP.

Datos locales adicionales son fixtures de los modelos canonicos para pruebas y no requisitos del producto. ES/EN, tokens claros/oscuros, teclado, foco, moneda opcional, aislamiento por negocio y usuario y paginacion son verificaciones de regresion. La API local reutiliza el handler Vercel existente; los callables conservan su backend original.
