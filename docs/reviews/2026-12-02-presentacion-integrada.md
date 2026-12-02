# Reporte de auditoria - integracion de presentacion Customer

## Resumen

Rama `demo/presentacion-20261203` contra develop 6f6fbef0. Integracion conjunta expresamente autorizada para el 3 de diciembre; no es un PR individual ni autoriza merges o despliegues. Revision conforme a revisor-agente y git-workflow. Veredicto final para presentacion local: **APROBADO CON OBSERVACIONES** (cuatro puertas obligatorias, build, Rules, E2E y 12 comprobaciones en Chromium en verde; 3 timeouts en Functions integrado documentados frente a baseline 325/325 sin diff de backend).

KAN-112 y KAN-113 conservan padres remotos 91411b79 y 39390444. KAN-114 recuperada del patch exclusivo comprobado; KAN-135 y mejoras propias de Navbar recuperadas con whitelist desde sus preparaciones. El inventario, archivos fuente y hashes estan en la evidencia externa. Los doce conflictos se resuelven uniendo modelo, schema, locales y exports; informacion y catalogo usan ViewModels y suites separados; ambas pruebas originales se conservan.

## Verificaciones registradas

La primera validacion completa paso formato, lint global/focalizado, tipos, build, 286 pruebas focalizadas y 1443 generales en 194 archivos. Despues se corrigieron solo anchos/nowrap de Navbar, por un desbordamiento observado visualmente. La repeticion final (`checks.json`, completada el 2026-12-02 11:00) confirmo en verde: `git diff --check` (0), `format:check` (0), `lint` global (0 errores, 0 warnings), `lint` focalizado (0), `typecheck` (0), `build` (0), pruebas focalizadas **34/34 archivos (286/286)** y suite general **194/194 archivos (1443/1443)**.

Rules: 135/135 PASS, 11 archivos, en puertos propios. Functions build PASS. Functions integrado: **322/325 FAIL** (28 archivos; tres fallos por timeout de 5000 ms). No se sustituyen estos resultados por el baseline verde.

| Test de Functions | Ubicacion | Resultado integrado |
| --- | --- | --- |
| AC-KAN-22-10, mismo intento de PlanCheckout concurrente | functions/src/billing/tests/payPlanCheckout.test.ts:276 | Timeout |
| Dos bloqueos de cliente concurrentes, KAN-93 | functions/src/customers/tests/changeCustomerStatus.test.ts:245 | Timeout |
| Dos clientes cambiando al mismo telefono | functions/src/customers/tests/updateCustomer.test.ts:325 | Timeout |

El archivo de develop exacto se extrajo para comparar Functions, sin crear otro frontend ni modificar worktrees. Mismos Node, dependencias, limites, proyecto demo y puertos; Rules primero y Functions despues, maxWorkers=1. Baseline: Rules 135/135 y Functions 325/325 PASS. Arbol functions compartido: 81a23bf8d921ca250ff3b779358ff5b959c3cb0a. Tambien es vacio el diff de functions, API, Rules y fallback cliente respecto de develop. No hay regresion de codigo de Functions demostrada; la causa exacta de la diferencia temporal no quedo determinada. Los tres fallos no se reprodujeron en esta corrida de baseline y no se afirman corregidos. Los propietarios de KAN-22/KAN-93 y actualizacion de clientes deben investigar concurrencia, reintentos y aislamiento aparte. No se cambian aserciones, limites ni backend para conseguir verde.

E2E: 8/8 PASS en Chromium con los tres servicios del seed canonico; incluye catalogo publico, negocio pendiente, detalle, teclado/Escape, movil, seleccion, URL invalida, disponibilidad real y checkout. La prueba recuperada esperaba solo el callable /getAvailability: el primer intento obtuvo 7/8 y timeout esperando ese transporte. Se adapto el matcher al handler existente /api/callFunction, exigiendo functionName=getAvailability y status 200; se conservan todas las aserciones de rutas, seleccion y horarios. Se conserva el log original; no se aumenta el timeout ni se simulan respuestas.

Despues se agregaron 23 servicios de los mismos modelos canonicos, solo en el emulador aislado, para comprobar 26 resultados en paginas 9/9/8. Doce comprobaciones reales adicionales pasan despues de corregir Navbar: informacion/horario partido/cerrado/zona, identidad/Footer, paginacion completa y retorno, modal/foco, redirect de visitante con serviceId, paginacion de seleccion conservada, seleccion autenticada y disponibilidad, retorno/cambio de servicio, Drawer movil, ES/EN y oscuro, logout, y respuesta real del handler. Anchos de documento comprobados: 390/390, 768/768, 1024/1024, 1440/1440. Capturas inspeccionadas visualmente.

La sesion autenticada de navegador se inicializa con un token real de Auth Emulator. Este control no valida interactivamente el formulario de login/reCAPTCHA. El redirect y logout reales si se ejercitan. No se confirma una reserva nueva ni se prueban correos o pagos externos.

## Skills y seguridad

MVVM y componentes comunes conservados. Informacion usa Outlet y el catalogo/detalle deshabilitan consultas redundantes de perfil; prueba de composicion exige una sola llamada. Revalidacion de detalle/seleccion en servidor; rutas anidadas y guardas de roles originales conservadas. Borrador aislado por negocio/usuario; cambiar servicio elimina dependencias. Precio sin moneda valida no se inventa. ES/EN, tokens de tema, foco y dialogos accesibles conservados. Se usan tipos y constante publica para serviceId.

No se incorporan versiones antiguas de Rules, claims, API ni autenticacion desde los merges historicos. Develop conserva un fallback cliente heredado, sin cambios: no se usa como evidencia del recorrido. Las respuestas observadas de disponibilidad proceden de handlers reales sobre el emulador. La configuracion local exige proyecto demo y hosts localhost exactos antes de inicializar Admin SDK; no usa cuentas de servicio ni secretos productivos.

## Observaciones y limites

- Functions integrado no esta verde; baseline verde no reemplaza ese resultado. Su investigacion queda separada y documentada. La entrega de esta rama de presentacion se evalua con las cuatro puertas obligatorias y el alcance local probado, segun la instruccion del usuario; no implica recomendacion de merge o despliegue productivo.
- AC-KAN-135-13 sigue parcial: no se implementa la eleccion avanzada de colaborador. Se conserva disponibilidad/checkout de develop. KAN-134 es epica y no se implementa otra pantalla; KAN-111/155 y trabajo ajeno excluidos.
- Las SPEC canonicas conservan Draft y sus ratificaciones limitadas. Ready y aprobacion de historias requieren al equipo; esta integracion no las concede.
- El indice services(status ASC, name ASC) esta declarado una vez. Funciona la consulta local, pero el emulador no certifica su despliegue remoto; requiere administrador. No hay despliegues manuales.
- El diff supera la guia de 2000 lineas por reunir cuatro historias, pruebas y procedencia. Esta rama conjunta fue solicitada para presentacion y no crea un tercer PR; los PR #129/#130 siguen independientes.
- El build muestra advertencias de modulos CommonJS/ESM heredadas y de importacion estatica/dinamica del feature de seleccion. No se ocultan ni se debilitan reglas; lint exige cero warnings.

Arranque, cuenta exclusiva de emulador, recorrido y persistencia: docs/PRESENTACION-20261203.md. Evidencia: C:/tmp/booking-presentacion-evidence-20261203. Proteccion de worktrees y estado remoto se verifican nuevamente antes de finalizar.

Persistencia: Firebase CLI produjo EPERM al renombrar exports completos. Se recupero el snapshot sin borrar datos, con metadata y hashes de siete archivos verificados; el anterior se preservo como backup. Recover-PresentationExport.ps1 se probo contra el fallo real y solo acepta una carpeta temporal del worktree actual. No se reinicio el entorno interactivo ni se declara comprobada una importacion posterior.
