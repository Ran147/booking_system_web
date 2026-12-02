# KAN-113 ? Entrega del cat?logo p?blico

Estado: **Ratificada / lista para revisi?n en PR**, 2026-12-01.
Base vigente: `6f6fbef0c33f084b7bc726f70d42d85420e636e9`.
Se conservan los commits originales y las integraciones locales hasta `909e9b30`; no se recupera c?digo de demos. Los checkpoints anteriores permanecen en Git y en los reportes fechados.

## Ratificaci?n humana

El responsable de la entrega aprob? expresamente el 2026-12-01:

1. Nueve servicios por p?gina con cursores reales, orden determinista, anterior/siguiente, descarte individual de DTO inv?lidos sin romper el cursor, sin duplicados y con aislamiento entre negocios (AC-KAN-113-04, AS-3).
2. Moneda real opcional: precio con la moneda configurada, o estado seguro de moneda no disponible, sin asumir USD/CRC ni inventar precios (AC-KAN-113-01, AS-1 solamente para KAN-113).

La SPEC can?nica es `src/modules/customer/features/business-home/specs/SPEC.md`. Su ?pica KAN-111 conserva Draft y las historias hermanas no se aprueban aqu?. Seg?n backlog-to-spec, el estado formal Ready requiere aprobaci?n del equipo en el PR; no quedan decisiones funcionales propias de KAN-113 pendientes para solicitar esa revisi?n.

## Contratos y alcance

Consulta real por negocio, active, orderBy name, nueve documentos examinados y
uno de anticipacion. El cursor pertenece al ultimo documento examinado aunque
su DTO se descarte; una pagina totalmente descartada conserva siguiente/anterior.
El conteo agregado incluye documentos activos invalidos y no se escanea toda la
coleccion para rellenar la pagina. Moneda opcional solo del perfil, interpretada
por Intl, sin default USD/CRC. Un precio obligatorio invalido descarta el DTO.
Se mantienen los estilos, estados, responsive, ES/EN y el contrato de teclado.

Se conservan Navbar, Footer, Layout, estados y reintento de KAN-107. El catalogo
usa la misma cache por slug y desactiva solo su refetchOnMount; otros consumidores
conservan su comportamiento anterior. No se modifica autenticacion, Rules,
backend ni permisos KAN-199/KAN-77. Las rutas KAN-123 y sus traducciones se
mantienen; solo se recuperan hojas businessHome.catalog de los JSON actuales.

## Composicion futura con KAN-112

No se copia informacion ni horarios. Despues de fusionar KAN-112, componer
BusinessInformationSection y PublicServiceCatalogSection con headingLevel h2
en BusinessHomePage. Ambos candidatos usan el nombre privado useBusinessHomeViewModel
y su modelo: al actualizar KAN-113 sobre esa base, renombrar solo el hook/modelo
del catalogo, conservar los de informacion y consumir el perfil del Outlet.
No reemplazar una historia por la otra. No se toca la preparacion de KAN-112.

## Contrato de KAN-114

PublicServiceCatalogSection conserva onServiceClick(serviceId), headingLevel y
el DTO PublicService. Con callback existe un boton extendido con hover/focus,
Enter y Space; sin propietario real de detalle la tarjeta es informativa y no
ofrece un control muerto. No se incluye el modal. El parche exclusivo KAN-114
pasa la comprobacion de codigo, pero sus dos JSON de locales requieren conciliar
contexto con las traducciones actuales. Su futuro PR debe incorporar solo el
delta de detalle y preservar el mapper safeParse y los cursores actuales.

## Indices y publicacion

Se preservan los quince indices y fieldOverrides de esta base y se agrega una sola
entrada COLLECTION services(status ASC, name ASC). No se despliega. El responsable
debe publicar el indice al entorno autorizado y esperar READY antes de usar la
consulta alli; el emulador no acredita indices desplegados. El riesgo heredado
de creacion de negocios/slugs sigue fuera de alcance.

## Verificaci?n y publicaci?n autorizada

AC-KAN-113-01 a 05 se trazan al cat?logo, ViewModel, adaptador de DTO, pruebas de tarjetas/moneda/cursores y E2E. Evidencia completa sobre `909e9b30`: formato, lint global/focalizado, tipos, build y diff-check PASS; 105/105 focalizadas, 1295/1295 generales, 135/135 Rules, 325/325 Functions observadas, 2/2 E2E y Chromium 9/9/8 (26 servicios ?nicos).

La ratificaci?n y los JSDoc/export de tipos adicionales no cambian el JavaScript ejecutable; se verificar? esa equivalencia y se repetir?n una vez las cuatro puertas obligatorias antes del commit. Los resultados adicionales conservan su procedencia, sin presentarlos como ejecuciones nuevas.

El timeout hist?rico compartido de Functions no est? declarado corregido: AC-KAN-59-07 pas? en 3990 ms y fall? en 5785 ms con l?mite de 5000 ms y advertencias Transaction lock timeout; hubo 250/251 y fallos KAN-144 en checkpoints previos. La autorizaci?n del l?der, transmitida por el usuario el 2026-11-30, permite continuar con el fallo conocido documentado; no modifica pol?ticas, aserciones ni timeouts. El ?ltimo 325/325 no demuestra una correcci?n definitiva.

Autorizaci?n de publicaci?n: usuario, 2026-12-01, push normal de esta rama y un PR hacia develop, solicitando revisi?n humana y respetando dos PR propios abiertos como m?ximo. Sin merge, despliegues, cambios productivos, nuevas historias ni modificaciones a otros worktrees. El ?ndice debe coordinarse con el equipo y alcanzar READY antes del uso en el entorno correspondiente.
