# KAN-113 - Entrega del catalogo publico sobre develop actual

Base: fa69a5b85e84f13f6f095263d1f1af548625456e. Los candidatos anteriores y sus
merges pendientes permanecen intactos. Se recupera la implementacion aprobada
KAN-113-final-preparation-20261125, sin crear otra implementacion ni otra demo.
La SPEC canonica ya contiene AC-KAN-113-01 a 05 y sigue Draft para code review.
Los documentos anteriores se conservan como checkpoints historicos.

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

Se preservan los diez indices y fieldOverrides de esta base y se agrega una sola
entrada COLLECTION services(status ASC, name ASC). No se despliega. El responsable
debe publicar el indice al entorno autorizado y esperar READY antes de usar la
consulta alli; el emulador no acredita indices desplegados. El riesgo heredado
de creacion de negocios/slugs sigue fuera de alcance.

## SPEC-first y controles

Ejecutar formato, lint global/focalizado, tipos, build, pruebas focales, suite
general controlada, Rules, Functions y E2E. Functions del candidato debe ser
identico a la base; cualquier fallo se registra y compara con develop exacto
cuando corresponda, sin modificar KAN-144 ni reintentar indefinidamente.
La SPEC precede a esta recuperacion y su ratificacion queda para code review;
el flujo actual no exige un PR documental separado. Solo crear commits locales
documental/funcional si pasan todos los controles exigidos. No push, PR,
despliegues, semillas destructivas ni operaciones productivas.
