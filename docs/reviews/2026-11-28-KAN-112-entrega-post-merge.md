# Reporte de Auditoria - KAN-112: entrega posterior a KAN-107 y KAN-199

## 1. Resumen ejecutivo

- Rama: `KAN-112-delivery-post-merge-20261127` contra develop `59ebc7b4f335227f2fd5c24de1d1654a05728570`.
- Archivos analizados: 38 (14 modificados y 24 nuevos), exclusivamente KAN-112 y su documentacion.
- Veredicto: **BLOQUEADO para commits/publicacion por Functions no aprobada**. La implementacion propia de informacion y horarios supera sus controles; no se declara la campana completa en verde.
- Origen: `KAN-112-final-preparation-20261125`, HEAD `0ecb7e7`, con 36 archivos locales y sin commits propios. Se recupera selectivamente, sin modificar ese candidato ni el worktree visual con merge pendiente.
- PR #54 fusionado en `f748c01`; PR #73 fusionado en `59ebc7b`. Ambos estan en la base real utilizada.

## 2. Verificaciones automatizadas

| Control | Resultado actual |
| --- | --- |
| `git diff --check` | Pasa |
| `npm run format:check` | Pasa; se repite al incorporar este informe |
| `npm run lint` | Pasa, cero errores y advertencias; los siete errores anteriores ya no aparecen |
| Lint focalizado | Pasa |
| `npm run typecheck` | Pasa |
| `npm run build` | Pasa; avisos de Vite no se suprimen ni se modifican sus limites |
| Pruebas focalizadas, dos workers | 96/96, diez archivos |
| Suite general, dos workers | 1129/1129, 160 archivos |
| Firestore/Storage Rules, emuladores propios | 112/112, nueve archivos; los cuatro fallos anteriores ya no aparecen |
| Functions del candidato, un worker | 209/211: timeouts de cinco segundos en AC-KAN-144-06 y AC-KAN-144-07 |
| Functions de develop limpio del mismo HEAD, emulador reiniciado | 211/211; esa pasada no reproduce los fallos |
| Chromium del frontend real | Cuatro escenarios ES/EN por escritorio 1440 y movil 390; claro/oscuro, sin overflow, dispositivo Asia/Tokyo y negocio America/Costa_Rica, ruta codificada/query/hash; ocho capturas |

Se uso Node 22.16.0, las dependencias existentes y los comandos originales con
concurrencia controlada. Los emuladores y suites se ejecutaron en secuencia.
No se aumentaron timeouts, excluyeron tests ni modificaron aserciones para
ocultar fallos. La suite general interrumpida por la pausa anterior no se
presenta como aprobada: los resultados anteriores corresponden a la nueva
pasada completa. La inestabilidad Functions sigue abierta.

## 3. Cumplimiento de skills y criterios

- View/ViewModel, contratos en models, componentes comunes y tokens semanticos conservados. No se reimplementa la historia ni se redisenan sus tarjetas.
- Los componentes BusinessHomePage, BusinessInformationSection, BusinessHoursSection, el formateador y el esquema publico de horarios son identicos al candidato aprobado, descontando saltos de linea.
- AC-KAN-112-01/04: proyeccion opcional del contrato KAN-64; siete dias, dos intervalos, cerrado, IANA explicita y formato local sin conversion a la zona del dispositivo. No se inventan horarios ni zona.
- AC-KAN-112-02/03/05/06/10: estados y reintento de KAN-107 conservados, ocultacion de opcionales y negocios no publicados, aviso central unico. Las diferencias de claves ya existentes se documentan en la especificacion tecnica, sin afirmar coincidencia literal con common:errors.notFound.
- AC-KAN-112-07/08/09: ruta publica existente, prioridad de rutas estaticas y normalizacion del slug con query, hash y subrutas conservados. La regresion cubre el slug literal y el codificado, con una sola consulta.
- Datos compartidos por Outlet desde la query existente; Navbar y Footer conservados. La tarjeta usa el titulo de informacion y no vuelve a mostrar la identidad del encabezado. El branding existente del Footer se mantiene.
- Cache por slug y sustitucion de horarios al cambiar de negocio comprobadas. El adaptador sigue excluyendo campos privados de su modelo; no se altera la politica de lectura de Firestore ya existente.
- Rules, API, Functions, dependencias, Navbar y restricciones KAN-199/KAN-77 sin modificaciones. No hay catalogo, detalle, autenticacion o selector avanzado dentro del diff.

## 4. Hallazgos y correcciones

1. **Propio de la integracion, corregido:** expectativas antiguas de titulo, logo y reintento asumian un Layout sin Navbar. Se ajustan a los elementos reales y se conserva el logo legitimo del Footer; la tarjeta no duplica identidad.
2. **Propio de KAN-112, corregido:** sustituir el slug decodificado en un pathname aun codificado podia navegar repetidamente a la misma URL. Se sustituye solo el primer segmento con una constante de ruta y se preservan query/hash/subrutas. El ensayo previo no concluyo; se detuvo solo su proceso. La regresion posterior pasa sin alterar limites.
3. **Verificacion compartida pendiente:** AC-KAN-144-06 (doble click) y AC-KAN-144-07 (dos clientes, un recurso) agotan cinco segundos. Los 120 archivos de Functions, su configuracion y dispatcher son identicos al develop limpio. El resultado encaja con la inestabilidad previamente investigada, pero esta pasada limpia paso 211/211: no se afirma reproduccion en esa pasada ni reparacion de la incidencia. Corresponde al responsable de KAN-144/infraestructura; no se modifica dentro de KAN-112.
4. **Arnes, corregido:** el primer intento Storage consultaba el proyecto CLI distinto de los fixtures. Se alineo demo-booking-system con puertos y TEMP exclusivos, sin tocar Rules/tests; despues pasaron 112/112. Los resultados iniciales invalidos se conservan separados y no se clasifican como regresion de Rules.
5. **Arnes, corregido:** la configuracion externa de Vite requeria modo ESM. Se corrigio unicamente fuera del worktree; el frontend real paso la comprobacion en Chromium.
6. **Observaciones de revision:** conservar la semantica y diferencias de claves de KAN-107 requiere ratificacion en el code review. El riesgo heredado de creacion de negocios/slugs duplicados permanece fuera de alcance, sin correccion silenciosa.

## 5. SPEC-first y Git

La SPEC funcional ya existia antes de esta recuperacion. Su estado canonico
sigue siendo Draft: la ratificacion de criterios/composicion por el equipo queda
para code review, sin afirmar una aprobacion que no consta. Los documentos
tecnicos de noviembre 15, 22 y 25 se conservan como antecedentes; el checkpoint
de noviembre 27 y su correccion de noviembre 28 actualizan la entrega.

El flujo vigente no exige publicar un PR exclusivo de SPEC antes de preparar
esta recuperacion local. Las cuatro puertas basicas de git-workflow pasan,
pero la condicion explicita de esta tarea impide crear commits mientras la
verificacion Functions ejecutada permanezca fallida. No se crean commits ni se
saltan hooks. Quedan pendientes los commits documental y funcional, la nueva
verificacion completa y la autorizacion del usuario para push/PR.

## 6. Entorno, evidencias y preservacion

Evidencias locales en `C:/tmp/booking-kan112-delivery-evidence-20261127`, fuera del
PR: logs, `final-results.json`, hashes de backend/diseno, patch de alcance y ocho
capturas. La validacion usa codigo del worktree real y una copia de fixtures
locales existentes; no usa booking-customer-demo ni crea otro frontend.
No se ejecuta el globalSetup destructivo ni seeds. No se accede a produccion.
El navegador integrado no estaba disponible; se uso Chromium local headless.
Graphify no esta disponible en PATH; se documenta y se usan busquedas dirigidas.

Las huellas de los 35 worktrees preexistentes conservan HEAD, indice, MERGE_HEAD,
diffs y archivos no ignorados. El merge historico de KAN-112 permanece intacto;
KAN-113/114/135 y el repositorio principal no se modificaron. Los servicios de
validacion propios fueron cerrados. No hay commits, push, PR ni despliegues.
