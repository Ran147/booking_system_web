# Reporte de Auditoría — KAN-112: publicación ratificada

## 1. Resumen ejecutivo

Rama `KAN-112-delivery-final-20261201` hacia develop `6f6fbef0c33f084b7bc726f70d42d85420e636e9`. Se conservan a5ad3628 y 4c5dc214. El único cambio posterior es documentación; código ejecutable, pruebas, dependencias, Rules y backend permanecen idénticos al candidato validado.

**Dictamen para solicitar code review: APROBADO CON OBSERVACIONES, condicionado a completar satisfactoriamente las cuatro puertas finales y a no aparecer defectos propios.** Los resultados exactos finales se anexan al PR y se guardan en `C:/tmp/booking-kan112-publication-evidence-20261201`. Esta condición no autoriza merge ni despliegue ni sustituye la aprobación humana del equipo.

## 2. Ratificación humana y SPEC

D1, D2 y D3 están **APPROVED**, fecha **2026-12-01**, por instrucción expresa del usuario responsable de la entrega. D1 conserva las claves del Layout (AC-02/03/06/10); D2 deja nombre/logo en Navbar y un aviso central (AC-01/05/06); D3 mantiene identidad y muestra horario no disponible sin inferencias si faltan horarios/zona válidos (AC-01/04). Componentes, justificación y pruebas están trazados en la SPEC técnica y en la canónica. Solo se actualizan esos criterios de KAN-112; la épica y sus historias hermanas conservan Draft. Ready formal del equipo queda pendiente en el PR conforme a backlog-to-spec §2.9.

El reporte de preparación anterior conserva su veredicto histórico de bloqueo. La nueva instrucción ratifica las decisiones y permite publicar condicionalmente según las políticas reales; no se borra ese antecedente ni se inventa una excepción del líder.

## 3. Puertas obligatorias y evidencia adicional

| Control | Procedencia y tratamiento |
| --- | --- |
| npm run format:check | Nueva ejecución sobre la documentación final antes del commit |
| npm run lint | Nueva ejecución global, exige cero errores y advertencias |
| npm run typecheck | Nueva ejecución sin modificar configuración |
| npm run test:run -- --maxWorkers=2 | Nueva suite completa; concurrencia controlada sin modificar límites |
| Diff-check | Verificación del delta final antes de publicar |
| Build / lint focalizado | PASS en el candidato 4c5dc214, mismo código ejecutable |
| Focalizadas / suite general anterior | 106/106 y 1296/1296 en 4c5dc214; no se presentan como ejecuciones nuevas |
| Firestore/Storage Rules | 135/135 anteriores; mismas Rules/configuración y 180 fuentes de Functions idénticas a develop |
| Chromium/E2E focalizados | 4/4 anteriores sobre el frontend real, ES/EN × escritorio/móvil, claro/oscuro y dispositivo Asia/Tokyo; no se afirma ejecución global npm run test:e2e |
| Functions anterior | **FAIL 324/325**, AC-KAN-88-06, 5025 ms contra 5000; no ocultar ni convertir en PASS |
| Functions actual | Una única nueva ejecución completa aislada; resultado real adjunto al PR, no prueba de corrección definitiva |

Los resultados anteriores están en `C:/tmp/booking-kan112-final-evidence-20261201`. Solo se reutilizan controles adicionales sin cambios ejecutables. Las cuatro puertas se repiten porque cambió documentación, conforme a la petición del usuario. No se repiten suites para conseguir verde. Graphify no disponible; se usan comparaciones dirigidas.

### KAN-88 y alcance de las políticas

Git-workflow §3 y revisor-agente exigen cuatro puertas. AGENTS §6 incluye Rules/E2E, con evidencia pertinente válida anterior; no lista Functions como puerta obligatoria de este cambio exclusivo de frontend. Tampoco se modifica functions/. Esto permite solicitar revisión con observaciones explícitas de un control adicional sin afirmar que todo pasó; no es una excepción específica del líder ni una alteración de la política. Si hay fallos obligatorios o defectos propios, la condición de publicación no se satisface.

La ejecución histórica falló en functions/src/customers/tests/createCustomer.test.ts:294 (dos altas concurrentes con el mismo teléfono). Develop limpio obtuvo 325/325; el caso pasó en 3598 ms en la suite y 3458/2978/3375 ms en tres focalizadas. No se reprodujo allí el timeout ni se confirmó su causa raíz. No se equipara a KAN-59/KAN-144 ni se amplía la autorización previa del líder. Se preservan logs y resultados fallidos, sin cambiar tests, aserciones, exclusiones o timeouts. KAN-144-06/07 pasaron en el candidato anterior con la corrección oficial 4c1ee369; no es un cambio propio de esta rama.

## 4. Revisión contra skills y criterios

- Arquitectura: View/ViewModel separados, JSDoc y tipos explícitos, Outlet para reutilizar el único perfil cargado por Layout.
- Componentes/estilo: primitivas comunes y funciones flecha, sin controles paralelos ni nueva UI ajena.
- Datos/seguridad: validación de proyección pública, campos privados descartados; cache por slug/negocio; no writes ni cambios de Rules, roles, claims o backend KAN-199/KAN-77.
- Horarios: lunes–domingo, hasta dos rangos ordenados, cerrados, IANA explícita, HH:mm del negocio; UTC es ancla de formato y nunca zona inferida.
- i18n/tema: ES/EN, tokens semánticos, mismo diseño lateral/apilado y claro/oscuro aprobado.
- Accesibilidad: encabezados y listas semánticos, controles comunes, estados y reintento; no se repite identidad/aviso. Slug codificado conserva subruta, query y fragmento sin loop.
- Integración KAN-107: Navbar/Footer y banner de verificación actuales preservados; no se incorpora otra implementación de Navbar o autenticación.
- Git: delta exclusivo KAN-112 y documentos; sin implementaciones de KAN-113/114/135/88/144/199, sin secretos ni archivos temporales, sin hooks alterados ni --no-verify.

## 5. Archivos compartidos con PR #129

No se integran ramas ni se da por aprobada una composición sin probarla. Se revisaron los catorce archivos de abajo sobre la base común. Hay siete altas en ambos lados (add/add), seis archivos existentes con diferencias y una ruta idéntica en ambas historias.

| Archivo | Riesgo y resolución futura |
| --- | --- |
| `src/app/router/tests/appRoutes.test.tsx` | Conciliar Page Objects, aserciones y fixtures de ambas historias; mantener pruebas de información y catálogo en la composición final. |
| `src/domain/business/Business.interface.ts` | Unir campos opcionales businessHours/timeZone y currency; preservar validación, catch seguro, JSDoc y campos públicos previos. |
| `src/domain/business/BusinessPublicProfileDocument.schema.ts` | Unir campos opcionales businessHours/timeZone y currency; preservar validación, catch seguro, JSDoc y campos públicos previos. |
| `src/i18n/locales/en/customer.json` | Unir hojas businessHome.business/hours y businessHome.catalog, preservando todas las hojas de develop. |
| `src/i18n/locales/es/customer.json` | Unir hojas businessHome.business/hours y businessHome.catalog, preservando todas las hojas de develop. |
| `src/modules/customer/customer.routes.tsx` | Cambio idéntico de montaje: conservar BusinessHomePage en la ruta existente, sin duplicar rutas. |
| `src/modules/customer/features/business-home/BusinessHomePage.tsx` | Add/add: componer BusinessInformationSection y PublicServiceCatalogSection con h2; conservar un h1 de información. |
| `src/modules/customer/features/business-home/hooks/useBusinessHomeViewModel.ts` | Add/add semántico: renombrar el ViewModel/modelo privado del catálogo; mantener ambos contratos y consumir perfil del Outlet. |
| `src/modules/customer/features/business-home/index.ts` | Add/add: unión de exports con nombres inequívocos; no reemplazar una sección por otra. |
| `src/modules/customer/features/business-home/models/BusinessHomeViewModel.interface.ts` | Add/add semántico: renombrar el ViewModel/modelo privado del catálogo; mantener ambos contratos y consumir perfil del Outlet. |
| `src/modules/customer/features/business-home/models/index.ts` | Add/add: unión de exports con nombres inequívocos; no reemplazar una sección por otra. |
| `src/modules/customer/features/business-home/specs/SPEC.md` | Unir criterios/ratificaciones por historia y mantener estado de épica; no perder D1–D3 ni aprobación scoped de KAN-113. |
| `src/modules/customer/features/business-home/tests/BusinessHomePage.page.ts` | Conciliar Page Objects, aserciones y fixtures de ambas historias; mantener pruebas de información y catálogo en la composición final. |
| `src/modules/customer/features/business-home/tests/BusinessHomePage.test.tsx` | Conciliar Page Objects, aserciones y fixtures de ambas historias; mantener pruebas de información y catálogo en la composición final. |

El PR que se actualice después del primer merge debe aplicar esa composición y repetir pruebas propias, generales y de navegador. KAN-112 funciona sobre develop por sí sola y no incluye catálogo. KAN-114 y KAN-135 permanecen intactas. No se publica ni modifica PR #129.

## 6. Observaciones para el revisor

Las decisiones funcionales propias están ratificadas; la revisión humana formal del PR permanece pendiente. Functions conserva su fallo histórico y cualquier resultado nuevo se informa por separado. La interpretación de puertas anterior no permite ignorar controles obligatorios, encubrir fallos o declarar una suite fallida aprobada. No se afirma integración final de KAN-112/KAN-113, ni se recomienda merge automático.
