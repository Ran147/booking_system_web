# KAN-112 — Preparación final de información y horarios públicos

Estado: **D1/D2/D3 ratificadas; lista para revisión en PR tras controles**, 2026-12-01.
Base: `6f6fbef0c33f084b7bc726f70d42d85420e636e9`.
Origen preservado: `C:/tmp/booking-kan112-delivery-post-merge-20261127`, HEAD `59ebc7b4`, 14 modificaciones y 24 archivos no versionados, sin staged ni commits propios.
Destino: rama `KAN-112-delivery-final-20261201`, worktree del mismo nombre en `C:/tmp`.

## Alcance y recuperación

Se recuperan selectivamente los 38 archivos existentes. Los cambios de archivos versionados se aplican como delta por archivo; los JSON concilian exclusivamente sus hojas propias sobre los actuales. Se conservan registro Customer, banner de verificación de correo, Navbar, Footer, rutas y traducciones de develop. No se importan merges históricos ni catálogo, detalle, selector o disponibilidad de otras historias. Los documentos de noviembre son checkpoints históricos, no describen el estado actual de PR ajenos.

El diseño aprobado permanece: información y horarios lado a lado en escritorio, apilados en móvil, mismas clases y componentes. Nombre y logo los presenta una sola vez el Navbar de KAN-107; información utiliza su título de sección. Perfil y horarios se leen una vez por la query pública del Layout, se validan y comparten por Outlet. No se utiliza el hook del portal business que puede escribir timeZone durante una lectura.

## Contratos y criterios

AC-KAN-112-01/04: KAN-64 ya almacena businessHours con días monday…sunday y hasta dos intervalos HH:mm ordenados no solapados; vacíos/omitidos son cerrados. La proyección pública es opcional y valida formato, orden y límite. Un horario inválido completo se vuelve null, sin ocultar identidad válida. Sin horario o zona válida, se muestra horario no disponible. La zona es la IANA configurada; HH:mm se conserva como hora local del negocio. UTC es únicamente un ancla para formatear, nunca zona supuesta del negocio.

AC-KAN-112-02/03/05/06/10: estados, reintento, campos opcionales y no exposición de negocios pending/rejected conservados. D1 ratifica las claves equivalentes del Layout; los criterios afectados de la SPEC canónica ya reflejan esas claves, sin cambiar el comportamiento compartido.

AC-KAN-112-07/08/09: normalización del primer segmento codificado sin navegación repetida, conservando subrutas, query y fragmento; prioridad de rutas estáticas y cache aislada por slug. No se cambian Rules, Storage, Auth, backend ni Functions.

Cobertura: `business-home/tests/BusinessHomePage.test.tsx`, `BusinessHoursSection.test.tsx`, `formatPublicBusinessHours.test.ts`, `domain/business/tests/PublicBusinessHoursDocument.schema.test.ts`, pruebas del Layout/router y comprobaciones Chromium/E2E aisladas sobre el frontend real.

## Ratificación humana de KAN-112

El usuario responsable de la entrega aprobó expresamente D1, D2 y D3 el **2026-12-01**. Se actualizan solo los criterios afectados de KAN-112 en la SPEC canónica; la épica conserva Draft y ninguna historia hermana queda aprobada.

| Decisión | Estado | Fecha / responsable | Justificación y criterios | Componentes / pruebas |
| --- | --- | --- | --- | --- |
| D1 — mensajes | APPROVED | 2026-12-01 / usuario responsable de la entrega | Conservar customer:layout.businessNotFound y customer:layout.business.unavailable, sin duplicar mensajes. Error de red sigue common:errors.network. AC-02/03/06/10. | CustomerLayout; BusinessHomePage y pruebas del Layout |
| D2 — composición | APPROVED | 2026-12-01 / usuario responsable de la entrega | Nombre/logo en Navbar, aviso central único y diseño aprobado conservado. AC-01/05/06. | BusinessInformationSection y Outlet; BusinessHomePage, Chromium ES/EN escritorio/móvil |
| D3 — configuración incompleta | APPROVED | 2026-12-01 / usuario responsable de la entrega | Identidad disponible permanece visible; horario no disponible sin inventar horas ni zona. Se conserva el validador existente, sin rescatar parcialmente datos inválidos. AC-01/04. | PublicBusinessHoursDocument.schema, ViewModel y BusinessHoursSection; pruebas de esquema, horas y formato |

No se identificaron otras decisiones funcionales pendientes propias de KAN-112. Ready formal del equipo sigue pendiente en el PR según backlog-to-spec.

No hay decisión BLOCKED de open-questions implementada por esta historia; Q9 trata recordatorios y queda fuera. La normalización codificada y el diseño fueron solicitados expresamente para conservarlos; no constituyen nuevas funcionalidades pendientes de inventar. La aprobación de KAN-113 no ratifica KAN-112. backlog-to-spec reserva la aprobación formal Ready al equipo en el PR y no exige aprobar toda la épica para preparar commits locales con SPEC previa; la publicación de esta rama hacia develop quedó autorizada condicionalmente por el usuario el 2026-12-01, sin merge ni despliegue.

## Compatibilidad futura con PR #129

No incorporar el catálogo. Ambas historias crean BusinessHomePage, useBusinessHomeViewModel y su interfaz/index. Tras el merge de la primera, la segunda debe componer BusinessInformationSection y PublicServiceCatalogSection (h2), renombrar el ViewModel privado del catálogo y su modelo, preservar exports y conciliar hojas de traducción. El catálogo podrá consumir el perfil del Outlet en vez de volver a suscribirse por slug; no retirar el refetchOnMount existente de su rama de forma accidental. El perfil deberá unir businessHours/timeZone con currency opcional; ninguno elimina los campos del otro. La SPEC canónica debe unir checkpoints y ratificaciones con alcance por historia. Resolver esos puntos en el PR que se actualice después; no mezclar sus commits ahora.

## Calidad y seguridad

Ejecutar una pasada de formato, lint global/focalizado, tipos, build, focalizadas y suite general controlada; después Rules y Functions en emuladores aislados y navegador/E2E del worktree real. No usar producción ni alterar emuladores anteriores. La fuente de Functions y Rules debe coincidir exactamente con develop. Registrar resultados reales, incluyendo KAN-144-06/07 y cualquier timeout KAN-59. Las correcciones oficiales de KAN-144 en develop se reciben sin editar sus límites ni aserciones. La excepción del líder transmitida el 2026-11-30 solo cubre fallos compartidos conocidos demostrados y documentados, no errores propios ni fallos nuevos.

Tras actualizar documentación se repiten las cuatro puertas obligatorias y se conserva su evidencia. El usuario autoriza push normal de esta rama y un PR a develop con revisión de MachineJALS y Ale-Abarca si se satisfacen los requisitos. No merge, despliegue, producción, cambios de main/Sprint_2 ni modificación de worktrees históricos.

## Checkpoint histórico de Functions antes de la ratificación

Las cuatro puertas obligatorias pasaron (1296/1296 generales), al igual que build, 106/106 focalizadas, 135/135 Rules y cuatro escenarios Chromium. Functions obtuvo **324/325, FAIL**: AC-KAN-88-06, creaciones concurrentes con el mismo telefono, 5025 ms frente a 5000 ms, functions/src/customers/tests/createCustomer.test.ts:294. KAN-144-06/07 pasaron sin cambios propios de sus limites. Develop limpio obtuvo 325/325 y tres focalizadas predefinidas pasaron (3598/3458/2978/3375 ms para el caso, contando la suite completa). No se reprodujo el nuevo timeout fuera del candidato ni se confirma su causa raiz. El backend es identico, pero no se extiende automaticamente la excepcion de KAN-59/KAN-144 a KAN-88. Se requiere investigacion del propietario de KAN-88 o una decision explicita del lider antes de declarar publicable la entrega. Detalles y evidencia en el auto-review de esta fecha. Ese checkpoint no autorizaba publicación ni ratificaba la SPEC. La instrucción posterior ratifica D1–D3 y autoriza publicación condicional, sin inventar una excepción específica del líder para KAN-88.

## Controles de publicación y procedencia

Git-workflow §3 exige formato, lint sin errores/advertencias, typecheck y test:run; revisor-agente repite esas cuatro puertas. AGENTS §6 agrega Rules y E2E, cuya evidencia completa pertinente anterior permanece válida porque no se cambia código ejecutable. Functions no figura como puerta obligatoria para esta entrega de frontend y no se modifica functions/. Se ejecutará una sola nueva suite completa de Functions; su resultado exacto quedará en la descripción del PR, junto al fallo histórico, sin reemplazarlo ni declararlo corregido. Esto distingue controles y observaciones, no crea una excepción ni cambia políticas. Si aparece un defecto propio o una verificación obligatoria falla, no se publica.

Los reportes anteriores conservan su veredicto histórico. El auto-review de publicación interpreta el nuevo permiso condicional y las políticas reales: la antigua decisión conservadora de bloquear Functions no era un requisito expreso de git-workflow. Un nuevo fallo de Functions debe evaluarse individualmente y explicarse; no se atribuye al líder aprobación de AC-KAN-88-06. No se da por aprobada la integración final con KAN-113.
